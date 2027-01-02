"use client";
import { useState } from "react";
import { DISH, TABLE } from "@/data";
import { CyberScrambleText } from "@/components/CyberTransition";
import { GoalsPanel } from "@/components/GoalsPanel";
import { InkBrushDivider } from "@/components/InkPrimitives";
import { IslandRoadmap } from "@/components/IslandRoadmap";
import { WrappedReportModal, type WrappedMode } from "@/components/WrappedReportModal";
import { say } from "@/lib/client/api";
import { daySummary, weekHabit } from "@/lib/client/state";
import { addDays } from "@/lib/date";
import { setKv } from "@/lib/db";
import { sanitizeGoals } from "@/lib/engine/goals";
import { mid } from "@/lib/engine/nutrition";
import { computeProgression } from "@/lib/engine/progression";
import type { AppData } from "./App";
import { IconTrophy, IconVolume } from "./Icons";

const PART = { protein: "Protein", energy: "Energy", produce: "Fibre, dal & fruit", movement: "Movement", money: "Money" };

export default function Week({ data }: { data: AppData }) {
  const { t, today, settings, profile } = data;
  const [wrappedMode, setWrappedMode] = useState<WrappedMode | null>(null);
  const h = weekHabit(today, data);
  const s = daySummary(today, data);
  const burn = profile?.condition ? 0 : s.burn;
  const goals = sanitizeGoals(data.goals, settings);
  const prog = computeProgression({
    today,
    meals: data.meals,
    sessions: data.sessions,
    expenses: data.expenses,
    profile,
    settings,
    dishes: DISH,
    table: TABLE,
  });
  const gymDoneWeek = data.sessions.filter((x) => x.status === "done" && x.date > addDays(today, -7) && x.date <= today).length;
  const bmi = profile && profile.heightCm > 0 ? +(profile.weightKg / Math.pow(profile.heightCm / 100, 2)).toFixed(1) : null;

  const scorePct = h.score ?? 0;
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (scorePct / 100) * circumference;

  return (
    <div className="mm-system-enter space-y-4">
      {wrappedMode && (
        <WrappedReportModal data={data} initialMode={wrappedMode} onClose={() => setWrappedMode(null)} />
      )}

      {/* Spotify Wrapped Style Weekly & Monthly Report Hero */}
      <section className="mm-border-beam">
        <div
          className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
          style={{
            background:
              "radial-gradient(circle at 12% 20%, rgba(255,30,45,0.28), transparent 48%), linear-gradient(145deg, #090305 0%, #111116 58%, #070709 100%)",
          }}
        >
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF1E2D]">
              STORY RECAPS // SPOTIFY-STYLE WRAPPED
            </p>
            <h2 className="cyber-title mt-0.5 flex items-center gap-2 text-xl text-white sm:text-2xl">
              <IconTrophy size={20} className="mm-icon-bob text-[#FF1E2D]" />
              <CyberScrambleText text="YOUR FITNESS WRAPPED" />
            </h2>
            <p className="mt-1 text-xs text-[#A2A2B2]">
              Swipe through your protein, gym sessions, spending, and athlete archetype in smooth story cards.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setWrappedMode("weekly")} className="btn-crimson min-h-10 px-4 text-xs">
              Weekly Wrapped
            </button>
            <button type="button" onClick={() => setWrappedMode("monthly")} className="btn-outline-crimson min-h-10 px-4 text-xs">
              Monthly Wrapped
            </button>
          </div>
        </div>
      </section>

      {/* Game-Style Island Progression Roadmap */}
      <IslandRoadmap
        stats={{
          hasProfile: !!profile,
          bmi,
          proteinLogged: Math.round(mid(s.eaten.protein)),
          proteinTarget: Math.round(s.targets?.protein ?? 100),
          kcalLogged: Math.round(mid(s.eaten.kcal)),
          gymDoneWeek,
          gymTargetWeek: settings.gymDays,
          spentToday: Math.round(s.money.spentToday),
          safeToday: Math.round(s.money.safeToday),
          rankTier: prog.rank.tier,
          totalXp: prog.totalXp,
          rhythmDays: prog.currentRhythm,
        }}
      />

      {/* Weekly & Monthly Goals Command Panel */}
      <GoalsPanel
        today={today}
        goals={goals}
        meals={data.meals}
        sessions={data.sessions}
        expenses={data.expenses}
        profile={profile}
        onSaveGoals={async (next) => {
          await setKv("goals", sanitizeGoals(next, settings));
        }}
      />

      {/* Night / Day Summary Card with Bulbul TTS */}
      <section className="ink-panel space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#FF1E2D]">TELEMETRY // TODAY</p>
            <h2 className="font-hud text-xl font-black uppercase tracking-wider text-[#F8F8FA]">{t.summary}</h2>
          </div>
          <button
            className="btn-outline-crimson min-h-10 px-3.5 text-xs"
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
          <div className="rounded border border-[#24242F] bg-[#070709] p-3">
            <p className="font-hud text-[10px] uppercase tracking-wider text-[#767687]">{t.calories}</p>
            <p className="mt-0.5 font-mono text-base font-bold text-[#F8F8FA]">
              {t.approx} {Math.round(mid(s.eaten.kcal))}
            </p>
            {!profile?.condition && <p className="text-[11px] text-[#A2A2B2]">burned ~{burn}</p>}
          </div>
          <div className="rounded border border-[#24242F] bg-[#070709] p-3">
            <p className="font-hud text-[10px] uppercase tracking-wider text-[#767687]">{t.protein}</p>
            <p className="mt-0.5 font-mono text-base font-bold text-[#FF1E2D]">
              {t.approx} {Math.round(mid(s.eaten.protein))} g
            </p>
            {s.targets && <p className="text-[11px] text-[#A2A2B2]">target {s.targets.protein} g</p>}
          </div>
          <div className="rounded border border-[#24242F] bg-[#070709] p-3">
            <p className="font-hud text-[10px] uppercase tracking-wider text-[#767687]">GYM</p>
            <p className="mt-0.5 font-mono text-base font-bold text-[#F8F8FA]">{s.minutes} min</p>
            <p className="text-[11px] text-[#A2A2B2]">today</p>
          </div>
          <div className="rounded border border-[#24242F] bg-[#070709] p-3">
            <p className="font-hud text-[10px] uppercase tracking-wider text-[#767687]">{t.spent}</p>
            <p className="mt-0.5 font-mono text-base font-bold text-[#FF1E2D]">₹{s.money.spentToday}</p>
            <p className="text-[11px] text-[#A2A2B2]">today</p>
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
                  <circle cx="60" cy="60" r={radius} fill="#070709" stroke="#24242F" strokeWidth="9" />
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
                      <stop offset="0%" stopColor="#B9101C" />
                      <stop offset="65%" stopColor="#FF1E2D" />
                      <stop offset="100%" stopColor="#F8F8FA" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-3xl font-black text-[#F8F8FA]">{h.score === null ? "—" : h.score}</span>
                  <span className="font-hud text-[10px] uppercase tracking-wider text-[#A2A2B2]">of 100</span>
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#FF1E2D]">WEEKLY SCORE</p>
                <h2 className="cyber-title text-3xl text-[#F8F8FA]">
                  <CyberScrambleText text="HABIT SCORE" />
                </h2>
                <InkBrushDivider className="mt-1.5 h-2 w-40" />
                <p className="mt-2 text-xs text-[#A2A2B2]">
                  Rates the week, never the person. Uses full logged days (treat days excluded from food parts).
                </p>
              </div>
            </div>

            {h.score === null ? (
              <p className="rounded border border-[#FF1E2D]/40 bg-[#070709] p-3.5 text-sm text-[#F8F8FA]">
                Need {Math.max(1, 4 - h.fullDays)} more full days to unlock this week&apos;s Habit Score. A full day has breakfast, lunch, and dinner logged or marked skipped.
              </p>
            ) : (
              <div className="space-y-3">
                {h.parts.map((p) => {
                  const pct = p.max > 0 ? Math.round((p.points / p.max) * 100) : 0;
                  return (
                    <div key={p.id} className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="font-medium text-[#F8F8FA]">{PART[p.id]}</span>
                        <span className="font-mono text-xs text-[#FF1E2D]">
                          {p.points} / {p.max}
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-sm bg-[#070709]">
                        <div className="mm-xp-bar-fill h-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}

                {h.change && (
                  <div className="rounded border-l-4 border-[#FF1E2D] bg-[#070709] p-3.5">
                    <p className="font-hud text-[11px] font-bold uppercase tracking-wider text-[#FF1E2D]">
                      One Small Upgrade for Next Week
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#F8F8FA]">{h.change}</p>
                  </div>
                )}
              </div>
            )}

            <p className="text-[11px] text-[#767687]">The weights are our choice. This is not a medical score.</p>
          </div>
        </section>
      )}
    </div>
  );
}
