"use client";
import { useEffect, useState } from "react";
import { WORKOUTS } from "@/data/exercises";
import { applyActions } from "@/lib/actions/apply";
import { db } from "@/lib/db";
import { addDays } from "@/lib/date";
import { niceDate } from "@/lib/client/format";
import { burned, moveMissed } from "@/lib/engine/gym";
import type { AppData } from "./App";
import type { GymSession } from "@/lib/types";
import { IconCheck, IconDumbbell, IconFlame } from "./Icons";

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

  const [elapsedMin, setElapsedMin] = useState(0);
  useEffect(() => {
    if (!shown?.startedAt || shown.status !== "planned") return setElapsedMin(0);
    const update = () => setElapsedMin(Math.max(1, Math.round((Date.now() - shown.startedAt!) / 60000)));
    update();
    const id = setInterval(update, 15_000);
    return () => clearInterval(id);
  }, [shown?.startedAt, shown?.status]);

  const doneThisWeek = sorted.filter((s) => s.status === "done" && s.date > addDays(today, -7) && s.date <= today).length;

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

      {/* Active / Next Session Hero Card */}
      {shown ? (
        <section className="mm-border-beam">
          <div className="hud-scanlines space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--mm-magenta)]">
                  {settings.place.toUpperCase()} SESSION // {day(shown.date).toUpperCase()}
                </p>
                <h2 className="mt-0.5 flex items-center gap-2 font-hud text-2xl font-bold uppercase tracking-wide text-white">
                  <IconDumbbell size={22} className="text-[var(--mm-lime)]" />
                  {NAME[shown.type]}
                  {shown.status === "done" && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--mm-lime)]/50 bg-[var(--mm-lime)]/15 px-2 py-0.5 font-mono text-xs text-[var(--mm-lime)]">
                      <IconCheck size={13} /> DONE
                    </span>
                  )}
                </h2>
              </div>

              <div className="rounded-xl border border-[var(--mm-border-strong)] bg-[var(--mm-bg-void)] px-3 py-1.5 text-right">
                <p className="font-mono text-sm font-bold text-[var(--mm-lime)]">{doneThisWeek}/{settings.gymDays}</p>
                <p className="font-hud text-[10px] uppercase tracking-wider text-[var(--mm-text-muted)]">This Week</p>
              </div>
            </div>

            {shown.startedAt && shown.status === "planned" && (
              <div className="flex items-center justify-between rounded-xl border border-[var(--mm-lime)]/40 bg-[var(--mm-lime)]/10 px-3.5 py-2.5">
                <span className="flex items-center gap-2 font-hud text-xs font-bold uppercase tracking-wider text-[var(--mm-lime)]">
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[var(--mm-lime)]" />
                  Session Active
                </span>
                <span className="font-mono text-sm font-bold text-white">{elapsedMin} min</span>
              </div>
            )}

            <ul className="divide-y divide-[var(--mm-border-subtle)] rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 px-3.5">
              {WORKOUTS[settings.place][shown.type].map((e) => (
                <li key={e.name} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="font-medium text-white">{e.name}</span>
                  <span className="shrink-0 rounded-md border border-[var(--mm-border-strong)] bg-[var(--mm-bg-surface)] px-2.5 py-0.5 font-mono text-xs text-[var(--mm-cyan)]">
                    {e.sets} × {e.reps}
                  </span>
                </li>
              ))}
            </ul>

            {shown.status === "planned" && shown.date === today && (
              <div className="flex gap-2.5">
                {shown.startedAt ? (
                  <button className="btn-lime flex-1" onClick={() => act("finish_session", shown)}>
                    <IconCheck size={17} /> {t.finish}
                  </button>
                ) : (
                  <button className="btn-lime flex-1" onClick={() => act("start_session", shown)}>
                    <IconFlame size={17} /> {t.start}
                  </button>
                )}
                <button className="btn-ghost" onClick={() => act("skip_session", shown)}>
                  {t.notToday}
                </button>
              </div>
            )}

            {shown.status === "done" && profile && !profile.condition && (() => {
              const b = burned(shown.type, profile.weightKg, shown.minutes ?? 0, settings.place);
              return (
                <p className="rounded-xl border border-[var(--mm-cyan)]/35 bg-[var(--mm-cyan)]/10 px-3.5 py-2.5 font-mono text-xs text-[var(--mm-cyan)]">
                  {shown.minutes} min · {t.approx} {b.lo}–{b.hi} kcal burned (estimated)
                </p>
              );
            })()}

            <p className="text-xs text-[var(--mm-text-muted)]">
              Stop if you feel pain. Stop and seek medical help for chest pain or unusual breathlessness.
            </p>
          </div>
        </section>
      ) : (
        <section className="hud-card text-center">
          <p className="text-sm text-[var(--mm-text-secondary)]">No session is planned yet. Check Settings to set your training days.</p>
        </section>
      )}

      {/* Weekly Schedule Log */}
      <section className="hud-card space-y-2.5">
        <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-white">Upcoming & Recent Sessions</h3>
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
    </div>
  );
}
