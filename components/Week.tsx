"use client";
import { say } from "@/lib/client/api";
import { daySummary, weekHabit } from "@/lib/client/state";
import { mid } from "@/lib/engine/nutrition";
import type { AppData } from "./App";
import { IconVolume } from "./Icons";

const PART = { protein: "Protein", energy: "Energy", produce: "Fibre, dal & fruit", movement: "Movement", money: "Money" };

export default function Week({ data }: { data: AppData }) {
  const { t, today, settings, profile } = data;
  const h = weekHabit(today, data);
  const s = daySummary(today, data);
  const burn = profile?.condition ? 0 : s.burn;

  const scorePct = h.score ?? 0;
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (scorePct / 100) * circumference;

  return (
    <div className="mm-system-enter space-y-4">
      {/* Night / Day Summary Card with Bulbul TTS */}
      <section className="hud-card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--mm-cyan)]">TELEMETRY // TODAY</p>
            <h2 className="font-hud text-xl font-bold uppercase tracking-wide text-white">{t.summary}</h2>
          </div>
          <button
            className="btn-outline-lime min-h-11 px-3.5 text-xs"
            onClick={() =>
              say(
                {
                  id: "summary",
                  kcal: mid(s.eaten.kcal),
                  burned: burn,
                  protein: mid(s.eaten.protein),
                  target: s.targets?.protein ?? 0,
                  minutes: s.minutes,
                  spent: s.money.spentToday,
                },
                settings.lang,
                data.sample,
              )
            }
          >
            <IconVolume size={16} /> {t.hear}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 p-3">
            <p className="font-hud text-[10px] uppercase tracking-wider text-[var(--mm-text-muted)]">{t.calories}</p>
            <p className="mt-0.5 font-mono text-base font-bold text-[var(--mm-cyan)]">{t.approx} {Math.round(mid(s.eaten.kcal))}</p>
            {!profile?.condition && <p className="text-[11px] text-[var(--mm-text-secondary)]">burned ~{burn}</p>}
          </div>
          <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 p-3">
            <p className="font-hud text-[10px] uppercase tracking-wider text-[var(--mm-text-muted)]">{t.protein}</p>
            <p className="mt-0.5 font-mono text-base font-bold text-[var(--mm-lime)]">{t.approx} {Math.round(mid(s.eaten.protein))} g</p>
            {s.targets && <p className="text-[11px] text-[var(--mm-text-secondary)]">target {s.targets.protein} g</p>}
          </div>
          <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 p-3">
            <p className="font-hud text-[10px] uppercase tracking-wider text-[var(--mm-text-muted)]">GYM</p>
            <p className="mt-0.5 font-mono text-base font-bold text-[var(--mm-magenta)]">{s.minutes} min</p>
            <p className="text-[11px] text-[var(--mm-text-secondary)]">today</p>
          </div>
          <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 p-3">
            <p className="font-hud text-[10px] uppercase tracking-wider text-[var(--mm-text-muted)]">{t.spent}</p>
            <p className="mt-0.5 font-mono text-base font-bold text-[var(--mm-amber)]">₹{s.money.spentToday}</p>
            <p className="text-[11px] text-[var(--mm-text-secondary)]">today</p>
          </div>
        </div>
      </section>

      {/* Hero Weekly Habit Score Card */}
      {!profile?.condition && (
        <section className="mm-border-beam">
          <div className="hud-scanlines space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
                <svg width="128" height="128" viewBox="0 0 120 120" className="-rotate-90">
                  <circle cx="60" cy="60" r={radius} fill="#0B0E14" stroke="#232A38" strokeWidth="9" />
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke="url(#habitGrad)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    style={{ transition: "stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                  />
                  <defs>
                    <linearGradient id="habitGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#E838A5" />
                      <stop offset="100%" stopColor="#B8F229" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-3xl font-bold text-white">{h.score === null ? "—" : h.score}</span>
                  <span className="font-hud text-[10px] uppercase tracking-wider text-[var(--mm-text-secondary)]">of 100</span>
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--mm-magenta)]">WEEKLY SCORE</p>
                <h2 className="font-hud text-2xl font-bold uppercase tracking-wide text-white">Habit Score</h2>
                <p className="mt-1 text-xs text-[var(--mm-text-secondary)]">
                  Rates the week, never the person. Uses full logged days (treat days excluded from food parts).
                </p>
              </div>
            </div>

            {h.score === null ? (
              <p className="rounded-xl border border-[var(--mm-violet)]/35 bg-[var(--mm-violet)]/10 p-3.5 text-sm text-white">
                Need {Math.max(1, 4 - h.fullDays)} more full days to unlock this week&apos;s Habit Score. A full day has breakfast, lunch, and dinner logged or marked skipped.
              </p>
            ) : (
              <div className="space-y-3">
                {h.parts.map((p) => {
                  const pct = p.max > 0 ? Math.round((p.points / p.max) * 100) : 0;
                  return (
                    <div key={p.id} className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="font-medium text-white">{PART[p.id]}</span>
                        <span className="font-mono text-xs text-[var(--mm-lime)]">{p.points} / {p.max}</span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[var(--mm-bg-void)]">
                        <div className="mm-xp-bar-fill h-full rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}

                {h.change && (
                  <div className="rounded-xl border border-[var(--mm-amber)]/40 bg-[var(--mm-amber)]/10 p-3.5">
                    <p className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--mm-amber)]">
                      One Small Upgrade for Next Week
                    </p>
                    <p className="mt-1 text-sm font-medium text-white">{h.change}</p>
                  </div>
                )}
              </div>
            )}

            <p className="text-[11px] text-[var(--mm-text-muted)]">
              The weights are our choice. This is not a medical score.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
