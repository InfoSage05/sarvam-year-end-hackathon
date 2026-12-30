"use client";
import { useEffect, useState } from "react";
import {
  BODY_PART_EXERCISES,
  BODY_PART_LABELS,
  DEFAULT_WEEKLY_GYM_SCHEDULE,
  getDayGymPlan,
  getWeeklyGymSchedule,
  planTotalMinutes,
} from "@/data/exercises";
import { applyActions } from "@/lib/actions/apply";
import { niceDate } from "@/lib/client/format";
import { addDays, weekday } from "@/lib/date";
import { db, setKv } from "@/lib/db";
import { burned, moveMissed } from "@/lib/engine/gym";
import type { BodyPart, GymCrossCheck, GymSession, ScheduledExercise } from "@/lib/types";
import type { AppData } from "./App";
import { CyberScrambleText } from "./CyberTransition";
import { ExerciseVisual, getFormCue } from "./ExerciseVisual";
import { GymCrossCheckModal } from "./GymCrossCheckModal";
import { IconBolt, IconCheck, IconDumbbell, IconFlame } from "./Icons";
import { WebCoach } from "./WebCoach";

const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const BODY_PARTS: BodyPart[] = ["chest", "back", "legs", "shoulders", "arms", "core", "cardio"];

const act = (type: "start_session" | "finish_session" | "skip_session", s: GymSession) =>
  applyActions([{ type, day: null, slot: null, dishId: null, qty: null, mode: null, amount: null, label: null, time: null, sessionType: s.type }]);

export default function Gym({ data }: { data: AppData }) {
  const { t, today, sessions, settings, profile } = data;
  const NAME = { upper: t.upper, legs: t.legs, full: t.full, arms: t.arms };
  const STATUS = { planned: t.planned, done: t.done, skipped: t.skippedSession };
  const day = (d: string) => niceDate(d, settings.lang);
  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  const missed = sorted.find((s) => s.status === "planned" && s.date < today && s.date >= addDays(today, -7));
  const current = sorted.find((s) => s.date === today && s.status !== "skipped");
  const next = sorted.find((s) => s.date > today && s.status === "planned");
  const shown = current ?? next;

  const todayDow = weekday(today);
  const [selectedDay, setSelectedDay] = useState<number>(todayDow);
  const [selectedPart, setSelectedPart] = useState<BodyPart>("chest");
  const [previewExId, setPreviewExId] = useState<string>("");
  const [editing, setEditing] = useState(false);
  const [crossCheckOpen, setCrossCheckOpen] = useState(false);

  const schedule = getWeeklyGymSchedule(data.gymSchedule);
  const dayPlan = getDayGymPlan(schedule, selectedDay);
  const todayPlan = getDayGymPlan(schedule, todayDow);
  const todayCheck = data.gymCrossChecks?.[today];
  const checkedToday = new Set(todayCheck?.checkedIds ?? []);

  const [elapsedMin, setElapsedMin] = useState(0);
  useEffect(() => {
    if (!shown?.startedAt || shown.status !== "planned") return setElapsedMin(0);
    const update = () => setElapsedMin(Math.max(1, Math.round((Date.now() - shown.startedAt!) / 60000)));
    update();
    const id = setInterval(update, 15_000);
    return () => clearInterval(id);
  }, [shown?.startedAt, shown?.status]);

  const doneThisWeek = sorted.filter((s) => s.status === "done" && s.date > addDays(today, -7) && s.date <= today).length;

  async function saveDayPlan(nextDayPlan: typeof dayPlan) {
    const nextSchedule = {
      customized: true,
      updatedAt: Date.now(),
      days: { ...schedule.days, [selectedDay]: nextDayPlan },
    };
    await setKv("gymSchedule", nextSchedule);
  }

  async function addExerciseToDay(ex: ScheduledExercise) {
    if (dayPlan.exercises.some((x) => x.id === ex.id)) return;
    const focus = dayPlan.focus.includes(ex.bodyPart) ? dayPlan.focus : [...dayPlan.focus, ex.bodyPart];
    await saveDayPlan({
      ...dayPlan,
      isRest: false,
      focus,
      exercises: [...dayPlan.exercises, ex],
    });
  }

  async function removeExerciseFromDay(id: string) {
    await saveDayPlan({
      ...dayPlan,
      exercises: dayPlan.exercises.filter((x) => x.id !== id),
    });
  }

  async function updateExerciseField(id: string, patch: Partial<ScheduledExercise>) {
    await saveDayPlan({
      ...dayPlan,
      exercises: dayPlan.exercises.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    });
  }

  async function resetSchedule() {
    await setKv("gymSchedule", DEFAULT_WEEKLY_GYM_SCHEDULE);
    setEditing(false);
  }

  async function saveCrossCheck(check: GymCrossCheck) {
    const nextMap = { ...(data.gymCrossChecks ?? {}), [today]: check };
    await setKv("gymCrossChecks", nextMap);
    const totalMins = todayPlan.exercises
      .filter((e) => check.checkedIds.includes(e.id))
      .reduce((sum, e) => sum + e.minutes, 0);
    if (check.status === "done" || check.status === "partial") {
      if (current) {
        await db.sessions.put({
          ...current,
          status: "done",
          minutes: Math.max(15, totalMins),
          setsDone: check.checkedIds.length,
        });
      } else {
        await db.sessions.put({
          id: `${today}-gym`,
          date: today,
          type: "full",
          status: "done",
          minutes: Math.max(15, totalMins),
          setsDone: check.checkedIds.length,
        });
      }
    } else if (check.status === "skipped" && current) {
      await db.sessions.put({ ...current, status: "skipped" });
    }
  }

  async function toggleTodayExercise(exId: string) {
    if (selectedDay !== todayDow) return;
    const nextIds = checkedToday.has(exId)
      ? [...checkedToday].filter((id) => id !== exId)
      : [...checkedToday, exId];
    const status: GymCrossCheck["status"] =
      nextIds.length >= todayPlan.exercises.length && todayPlan.exercises.length > 0
        ? "done"
        : nextIds.length > 0
          ? "partial"
          : "skipped";
    await saveCrossCheck({
      date: today,
      checkedIds: nextIds,
      status,
      completedAt: Date.now(),
    });
  }

  return (
    <div className="mm-system-enter space-y-4">
      {/* Zero-shame missed session reschedule card */}
      {missed && (
        <section className="hud-card border-[var(--mm-violet)]/50 bg-[var(--mm-violet)]/10">
          <p className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--mm-violet)]">
            Schedule Check-In
          </p>
          <p className="mt-1 text-sm text-white">
            Did you train on <span className="font-semibold">{day(missed.date)}</span> ({NAME[missed.type]})?
          </p>
          <div className="mt-3 flex gap-2">
            <button
              className="btn-lime flex-1 text-xs"
              onClick={() => db.sessions.put({ ...missed, status: "done", minutes: 45 })}
            >
              <IconCheck size={16} /> {t.yes}
            </button>
            <button
              className="btn-ghost flex-1 text-xs"
              onClick={() => db.sessions.bulkPut(moveMissed(sessions, missed.id, today))}
            >
              {t.noMove}
            </button>
          </div>
        </section>
      )}

      {/* AUTOMATIC WEEKLY GYM PLANNER + BODY-PART SUGGESTIONS */}
      <section className="mm-border-beam">
        <div className="hud-scanlines space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#FF1E2D]">
                {schedule.customized ? "CUSTOM GYM SCHEDULE" : "AUTO DAILY GYM PLAN (RUNS EVERY WEEK)"}
              </p>
              <h2 className="cyber-title mt-0.5 flex items-center gap-2 text-2xl text-white">
                <IconDumbbell size={22} className="mm-icon-bob text-[#FF1E2D]" />
                <CyberScrambleText text={dayPlan.label} />
              </h2>
              <p className="mt-1 font-mono text-xs text-[#A2A2B2]">
                {DAYS_SHORT[selectedDay]} · {dayPlan.exercises.length} exercises · ~{planTotalMinutes(dayPlan)} min target
              </p>
            </div>
            <div className="flex items-center gap-2">
              <WebCoach variant="flex" size={58} className="hidden sm:flex" />
              <div className="rounded-xl border border-[#353545] bg-[#070709] px-3 py-1.5 text-right">
                <p className="font-mono text-sm font-bold text-[#FF1E2D]">{doneThisWeek}/{settings.gymDays}</p>
                <p className="font-hud text-[10px] uppercase tracking-wider text-[#A2A2B2]">This Week</p>
              </div>
            </div>
          </div>

          {/* 7-Day Selector Strip */}
          <div className="grid grid-cols-7 gap-1.5">
            {DAYS_SHORT.map((dLabel, idx) => {
              const active = selectedDay === idx;
              const isToday = idx === todayDow;
              return (
                <button
                  key={dLabel}
                  type="button"
                  onClick={() => setSelectedDay(idx)}
                  className={`mm-tap flex flex-col items-center rounded border py-2 font-mono text-[11px] font-bold transition ${
                    active
                      ? "border-[#FF1E2D] bg-[#FF1E2D] text-[#070709]"
                      : isToday
                        ? "border-[#FF1E2D]/60 bg-[#FF1E2D]/15 text-[#F8F8FA]"
                        : "border-[#24242F] bg-[#070709] text-[#A2A2B2] hover:border-[#353545]"
                  }`}
                >
                  <span>{dLabel}</span>
                  {isToday && <span className="mt-0.5 text-[8px] uppercase">NOW</span>}
                </button>
              );
            })}
          </div>

          {/* Active Session Timer */}
          {shown?.startedAt && shown.status === "planned" && selectedDay === todayDow && (
            <div className="flex items-center justify-between rounded-xl border border-[#FF1E2D]/50 bg-[#FF1E2D]/10 px-3.5 py-2.5">
              <span className="flex items-center gap-2 font-hud text-xs font-bold uppercase tracking-wider text-[#FF1E2D]">
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#FF1E2D]" />
                Session Active
              </span>
              <span className="font-mono text-sm font-bold text-white">{elapsedMin} min</span>
            </div>
          )}

          {/* Live Animated Form Spotlight for Selected Exercise */}
          {dayPlan.exercises.length > 0 && (() => {
            const focusEx = dayPlan.exercises.find((x) => x.id === previewExId) ?? dayPlan.exercises[0]!;
            return (
              <div className="flex flex-wrap items-center gap-3.5 rounded-xl border border-[#FF1E2D]/50 bg-[#070709] p-3">
                <ExerciseVisual name={focusEx.name} bodyPart={focusEx.bodyPart} size={86} />
                <div className="min-w-[180px] flex-1">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF1E2D]">
                    ANIMATED FORM DEMO · {BODY_PART_LABELS[focusEx.bodyPart]}
                  </p>
                  <p className="font-hud text-base font-bold text-white">
                    {focusEx.name} ({focusEx.sets} × {focusEx.reps})
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#A2A2B2]">
                    {getFormCue(focusEx.name, focusEx.bodyPart)}
                  </p>
                </div>
              </div>
            );
          })()}

          {/* Exercise List for Selected Day with Animated Thumbnails */}
          <ul className="divide-y divide-[#24242F] rounded-xl border border-[#24242F] bg-[#070709]/85 px-3.5">
            {dayPlan.exercises.map((ex) => {
              const done = selectedDay === todayDow && checkedToday.has(ex.id);
              return (
                <li key={ex.id} className="flex flex-wrap items-center justify-between gap-2.5 py-2.5 text-sm">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleTodayExercise(ex.id)}
                      aria-label={`Mark ${ex.name} complete`}
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border ${
                        done ? "border-[#FF1E2D] bg-[#FF1E2D] text-[#070709]" : "border-[#353545] hover:border-[#FF1E2D]"
                      }`}
                    >
                      {done && <IconCheck size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewExId(ex.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      title="Tap to preview animated exercise form"
                    >
                      <ExerciseVisual name={ex.name} bodyPart={ex.bodyPart} size={48} />
                      <div className="min-w-0">
                        <p className={`truncate font-semibold ${done ? "text-[#A2A2B2] line-through" : "text-[#F8F8FA]"}`}>
                          {ex.name}
                        </p>
                        <p className="font-mono text-[10px] uppercase text-[#FF1E2D]">
                          {BODY_PART_LABELS[ex.bodyPart]} · {ex.minutes} min · Tap for Demo
                        </p>
                      </div>
                    </button>
                  </div>

                  {editing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={8}
                        value={ex.sets}
                        onChange={(e) => updateExerciseField(ex.id, { sets: Math.max(1, Number(e.target.value)) })}
                        className="w-12 rounded border border-[#353545] bg-[#111116] px-1.5 py-1 text-center font-mono text-xs text-white"
                        aria-label="Sets"
                      />
                      <span className="font-mono text-xs text-[#A2A2B2]">×</span>
                      <input
                        value={ex.reps}
                        onChange={(e) => updateExerciseField(ex.id, { reps: e.target.value })}
                        className="w-16 rounded border border-[#353545] bg-[#111116] px-1.5 py-1 text-center font-mono text-xs text-white"
                        aria-label="Reps"
                      />
                      <input
                        type="number"
                        min={2}
                        max={60}
                        value={ex.minutes}
                        onChange={(e) => updateExerciseField(ex.id, { minutes: Math.max(2, Number(e.target.value)) })}
                        className="w-12 rounded border border-[#353545] bg-[#111116] px-1.5 py-1 text-center font-mono text-xs text-[#FF1E2D]"
                        aria-label="Minutes"
                      />
                      <button
                        type="button"
                        onClick={() => removeExerciseFromDay(ex.id)}
                        className="rounded border border-[#FF1E2D]/50 px-2 py-1 font-mono text-[10px] text-[#FF1E2D]"
                      >
                        Del
                      </button>
                    </div>
                  ) : (
                    <span className="shrink-0 rounded border border-[#353545] bg-[#111116] px-2.5 py-0.5 font-mono text-xs text-[#F8F8FA]">
                      {ex.sets} × {ex.reps} · {ex.minutes}m
                    </span>
                  )}
                </li>
              );
            })}
            {dayPlan.exercises.length === 0 && (
              <li className="py-4 text-center text-xs text-[#A2A2B2]">
                Rest day. Pick any body-part exercise below to add movements.
              </li>
            )}
          </ul>

          {/* Action Row: Start/Finish + End-of-Day Cross-Check + Edit Schedule */}
          <div className="flex flex-wrap gap-2">
            {shown && shown.status === "planned" && shown.date === today && (
              shown.startedAt ? (
                <button className="btn-crimson flex-1 text-xs" onClick={() => act("finish_session", shown)}>
                  <IconCheck size={16} /> {t.finish}
                </button>
              ) : (
                <button className="btn-crimson flex-1 text-xs" onClick={() => act("start_session", shown)}>
                  <IconFlame size={16} className="mm-flame-pulse" /> {t.start}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => setCrossCheckOpen(true)}
              className="btn-outline-crimson flex-1 text-xs"
            >
              <IconCheck size={15} /> End-of-Day Cross-Check ({checkedToday.size}/{todayPlan.exercises.length})
            </button>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="btn-ghost text-xs"
            >
              {editing ? "Done Editing" : "Edit Schedule"}
            </button>
            {schedule.customized && (
              <button type="button" onClick={resetSchedule} className="btn-ghost text-xs text-[#FF1E2D]">
                Reset Auto
              </button>
            )}
          </div>

          {shown?.status === "done" && profile && !profile.condition && (() => {
            const b = burned(shown.type, profile.weightKg, shown.minutes ?? 0, settings.place);
            return (
              <p className="rounded-xl border border-[#FF1E2D]/35 bg-[#FF1E2D]/10 px-3.5 py-2.5 font-mono text-xs text-[#F8F8FA]">
                {shown.minutes} min · {t.approx} {b.lo}–{b.hi} kcal burned (estimated)
              </p>
            );
          })()}

          <p className="text-xs text-[#767687]">
            Stop if you feel pain. Stop and seek medical help for chest pain or unusual breathlessness.
          </p>
        </div>
      </section>

      {/* BODY-PART EXERCISE LIBRARY & SUGGESTIONS */}
      <section className="ink-panel space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF1E2D]">
              TARGET BODY-PART SUGGESTIONS
            </p>
            <h3 className="cyber-title flex items-center gap-1.5 text-lg text-[#F8F8FA]">
              <IconBolt size={16} className="mm-icon-zap text-[#FF1E2D]" />
              Add Exercises For {DAYS_SHORT[selectedDay]}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {BODY_PARTS.map((bp) => (
            <button
              key={bp}
              type="button"
              onClick={() => setSelectedPart(bp)}
              className={`mm-tap rounded-full border px-3 py-1 font-hud text-xs font-bold uppercase tracking-wider ${
                selectedPart === bp
                  ? "border-[#FF1E2D] bg-[#FF1E2D] text-[#070709]"
                  : "border-[#353545] bg-[#070709] text-[#A2A2B2] hover:border-[#FF1E2D] hover:text-[#F8F8FA]"
              }`}
            >
              {BODY_PART_LABELS[bp]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {BODY_PART_EXERCISES[selectedPart].map((ex) => {
            const added = dayPlan.exercises.some((x) => x.id === ex.id);
            return (
              <div
                key={ex.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#24242F] bg-[#070709] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#F8F8FA]">{ex.name}</p>
                  <p className="font-mono text-[10px] text-[#A2A2B2]">
                    {ex.sets} × {ex.reps} · {ex.minutes} min
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (added ? removeExerciseFromDay(ex.id) : addExerciseToDay(ex))}
                  className={`mm-tap shrink-0 rounded border px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
                    added
                      ? "border-[#FF1E2D] bg-[#FF1E2D]/15 text-[#FF1E2D]"
                      : "border-[#353545] bg-[#111116] text-[#F8F8FA] hover:border-[#FF1E2D]"
                  }`}
                >
                  {added ? "Added ✓" : "+ Add"}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly Schedule Log */}
      <section className="hud-card space-y-2.5">
        <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-white">Upcoming &amp; Recent Sessions</h3>
        <div className="divide-y divide-[var(--mm-border-subtle)] text-sm">
          {sorted.filter((s) => s.date >= addDays(today, -7)).slice(0, 8).map((s) => (
            <div key={s.id} className="flex items-center justify-between py-2.5">
              <span className="text-white">
                <span className="font-mono text-xs text-[var(--mm-text-muted)]">{day(s.date)}</span>
                <span className="mx-2 text-[var(--mm-border-strong)]">·</span>
                <span className="font-medium">{NAME[s.type]}</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                  s.status === "done"
                    ? "bg-[var(--mm-lime)]/15 text-[var(--mm-lime)]"
                    : s.status === "skipped"
                      ? "bg-[var(--mm-violet)]/15 text-[var(--mm-violet)]"
                      : "bg-[var(--mm-cyan)]/15 text-[var(--mm-cyan)]"
                }`}
              >
                {STATUS[s.status]}
              </span>
            </div>
          ))}
        </div>
      </section>

      {crossCheckOpen && (
        <GymCrossCheckModal
          today={today}
          plan={todayPlan}
          existing={todayCheck}
          onSave={saveCrossCheck}
          onClose={() => setCrossCheckOpen(false)}
        />
      )}
    </div>
  );
}
