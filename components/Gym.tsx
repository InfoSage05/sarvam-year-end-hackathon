"use client";
import { WORKOUTS } from "@/data/exercises";
import { applyActions } from "@/lib/actions/apply";
import { db } from "@/lib/db";
import { addDays } from "@/lib/date";
import { niceDate } from "@/lib/client/format";
import { burned, moveMissed } from "@/lib/engine/gym";
import type { AppData } from "./App";
import type { GymSession } from "@/lib/types";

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

  return (
    <div className="space-y-3">
      {missed && (
        <section className="card border border-orange-500">
          <p>Did you train on {day(missed.date)} ({NAME[missed.type]})?</p>
          <div className="mt-2 flex gap-2">
            <button className="btn flex-1" onClick={() => db.sessions.put({ ...missed, status: "done", minutes: 45 })}>{t.yes}</button>
            <button className="btn2 flex-1" onClick={() => db.sessions.bulkPut(moveMissed(sessions, missed.id, today))}>{t.noMove}</button>
          </div>
        </section>
      )}
      {shown ? (
        <section className="card space-y-2">
          <h2 className="font-semibold">{day(shown.date)}: {NAME[shown.type]} {shown.status === "done" && "✓"}</h2>
          <ul className="text-sm">{WORKOUTS[settings.place][shown.type].map((e) => <li key={e.name} className="flex justify-between border-t py-1"><span>{e.name}</span><span className="muted">{e.sets} × {e.reps}</span></li>)}</ul>
          <p className="muted">Stop if you feel pain. Stop and get medical help for chest pain or unusual breathlessness.</p>
          {shown.status === "planned" && shown.date === today && (
            <div className="flex gap-2">
              {shown.startedAt
                ? <button className="btn flex-1" onClick={() => act("finish_session", shown)}>{t.finish}</button>
                : <button className="btn flex-1" onClick={() => act("start_session", shown)}>{t.start}</button>}
              <button className="btn2" onClick={() => act("skip_session", shown)}>{t.notToday}</button>
            </div>
          )}
          {shown.status === "done" && profile && !profile.condition && (() => { const b = burned(shown.type, profile.weightKg, shown.minutes ?? 0, settings.place); return <p className="text-sm">{shown.minutes} min · {t.approx} {b.lo}–{b.hi} kcal</p>; })()}
        </section>
      ) : <p className="card">No session is planned.</p>}
      <section className="card text-sm">
        {sorted.filter((s) => s.date >= addDays(today, -7)).slice(0, 8).map((s) => <p key={s.id} className="flex justify-between py-1"><span>{day(s.date)} · {NAME[s.type]}</span><span className="muted">{STATUS[s.status]}</span></p>)}
      </section>
    </div>
  );
}
