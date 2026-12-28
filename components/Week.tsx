"use client";
import { say } from "@/lib/client/api";
import { daySummary, weekHabit } from "@/lib/client/state";
import { mid } from "@/lib/engine/nutrition";
import type { AppData } from "./App";

const PART = { protein: "Protein", energy: "Energy", produce: "Fibre and fruit", movement: "Movement", money: "Money" };

export default function Week({ data }: { data: AppData }) {
  const { t, today, settings, profile } = data;
  const h = weekHabit(today, data);
  const s = daySummary(today, data);
  const burn = profile?.condition ? 0 : s.burn;
  return (
    <div className="space-y-3">
      <section className="card space-y-1">
        <h2 className="font-semibold">{t.summary}</h2>
        <p>{t.calories}: {t.approx} {Math.round(mid(s.eaten.kcal))}{!profile?.condition && ` · burned ${t.approx} ${burn}`}</p>
        <p>{t.protein}: {t.approx} {Math.round(mid(s.eaten.protein))} g{s.targets && ` / ${s.targets.protein} g`}</p>
        <p>Gym: {s.minutes} min · {t.spent}: ₹{s.money.spentToday}</p>
        <button className="btn" onClick={() => say({ id: "summary", kcal: mid(s.eaten.kcal), burned: burn, protein: mid(s.eaten.protein), target: s.targets?.protein ?? 0, minutes: s.minutes, spent: s.money.spentToday }, settings.lang, data.sample)}>🔊 {t.hear}</button>
      </section>
      {!profile?.condition && (
        <section className="card space-y-2">
          <h2 className="font-semibold">Habit score</h2>
          {h.score === null ? <p>I need {Math.max(1, 4 - h.fullDays)} more full days. A full day has breakfast, lunch and dinner logged or marked skipped.</p> : (
            <>
              <p className="text-4xl font-bold">{h.score}<span className="muted"> / 100</span></p>
              {h.parts.map((p) => (
                <div key={p.id} className="text-sm"><div className="flex justify-between"><span>{PART[p.id]}</span><span>{p.points}/{p.max}</span></div><div className="h-2 rounded bg-stone-200 dark:bg-stone-700"><div className="h-2 rounded bg-orange-600" style={{ width: `${(p.points / p.max) * 100}%` }} /></div></div>
              ))}
              {h.change && <p className="text-sm">One change: {h.change}</p>}
            </>
          )}
          <p className="muted">The weights are our choice. This is not a medical score.</p>
        </section>
      )}
    </div>
  );
}
