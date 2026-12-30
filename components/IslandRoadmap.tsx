"use client";
import { useState } from "react";
import { WebCoach } from "./WebCoach";

export interface IslandStats {
  hasProfile: boolean;
  bmi: number | null;
  proteinLogged: number;
  proteinTarget: number;
  kcalLogged: number;
  gymDoneWeek: number;
  gymTargetWeek: number;
  spentToday: number;
  safeToday: number;
  rankTier: string;
  totalXp: number;
  rhythmDays: number;
}

interface IslandNode {
  id: string;
  num: number;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  pct: number;
  metric: string;
  detail: string;
}

export function IslandRoadmap({ stats }: { stats: IslandStats }) {
  const proteinPct = stats.proteinTarget > 0 ? Math.min(100, Math.round((stats.proteinLogged / stats.proteinTarget) * 100)) : 0;
  const gymPct = stats.gymTargetWeek > 0 ? Math.min(100, Math.round((stats.gymDoneWeek / stats.gymTargetWeek) * 100)) : 0;
  const budgetPct = stats.safeToday > 0 ? Math.max(0, Math.min(100, Math.round(((stats.safeToday - Math.max(0, stats.spentToday - stats.safeToday)) / stats.safeToday) * 100))) : 80;
  const xpPct = Math.min(100, Math.round((stats.totalXp % 500) / 5));

  const islands: IslandNode[] = [
    {
      id: "baseline",
      num: 1,
      title: "Base Camp",
      subtitle: "Body & Targets",
      x: 12,
      y: 72,
      pct: stats.hasProfile ? 100 : 35,
      metric: stats.bmi ? `BMI ${stats.bmi}` : "Setup",
      detail: stats.hasProfile
        ? `Body baseline calibrated (${stats.bmi ? `BMI ${stats.bmi}` : "active"}) with daily target ${stats.proteinTarget}g protein.`
        : "Complete your body profile to lock in exact daily protein and calorie ranges.",
    },
    {
      id: "intake",
      num: 2,
      title: "Fuel Harbor",
      subtitle: "Body Intake",
      x: 32,
      y: 34,
      pct: proteinPct,
      metric: `${stats.proteinLogged}/${stats.proteinTarget}g`,
      detail: `Logged ~${stats.proteinLogged}g protein and ~${stats.kcalLogged} kcal today toward your ${stats.proteinTarget}g target.`,
    },
    {
      id: "iron",
      num: 3,
      title: "Iron Ridge",
      subtitle: "Gym Split",
      x: 54,
      y: 70,
      pct: gymPct,
      metric: `${stats.gymDoneWeek}/${stats.gymTargetWeek} days`,
      detail: `Completed ${stats.gymDoneWeek} of ${stats.gymTargetWeek} planned workouts this week. Keep crossing off daily exercises!`,
    },
    {
      id: "fortress",
      num: 4,
      title: "Rupee Fort",
      subtitle: "Hostel Budget",
      x: 74,
      y: 32,
      pct: budgetPct,
      metric: `₹${stats.spentToday}/₹${stats.safeToday}`,
      detail: `Spent ₹${stats.spentToday} today against your safe daily budget of ₹${stats.safeToday}.`,
    },
    {
      id: "summit",
      num: 5,
      title: `${stats.rankTier}-Rank Summit`,
      subtitle: "Level-Up Goal",
      x: 90,
      y: 56,
      pct: xpPct,
      metric: `${stats.totalXp} XP`,
      detail: `Current Rank: ${stats.rankTier}-Tier · ${stats.totalXp} XP · ${stats.rhythmDays}-day rhythm streak. Every meal & workout moves you closer to S-Rank.`,
    },
  ];

  // Determine active island the player stands on
  const activeIdx =
    !stats.hasProfile
      ? 0
      : proteinPct < 75
        ? 1
        : gymPct < 75
          ? 2
          : stats.spentToday > stats.safeToday
            ? 3
            : 4;

  const [selectedId, setSelectedId] = useState<string>(islands[activeIdx]!.id);
  const selected = islands.find((i) => i.id === selectedId) ?? islands[activeIdx]!;

  return (
    <section className="mm-border-beam">
      <div className="hud-scanlines space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#FF1E2D]">
              LEVEL-UP WORLD MAP // BODY &amp; GYM JOURNEY
            </p>
            <h2 className="cyber-title text-xl text-white sm:text-2xl">
              ISLAND PROGRESSION ROADMAP
            </h2>
          </div>
          <span className="rounded-full border border-[#FF1E2D]/50 bg-[#FF1E2D]/15 px-3 py-1 font-mono text-xs font-bold text-[#FF1E2D]">
            {stats.rankTier}-RANK · {stats.totalXp} XP
          </span>
        </div>

        {/* Interactive Game World SVG Island Map */}
        <div className="relative h-60 w-full overflow-hidden rounded-xl border-2 border-[#353545] bg-[#040406] sm:h-68">
          {/* Animated ocean grid & crimson waves */}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
            <defs>
              <radialGradient id="oceanGlow" cx="50%" cy="50%" r="70%">
                <stop offset="0%" stopColor="#1B0A0D" />
                <stop offset="100%" stopColor="#040406" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill="url(#oceanGlow)" />
            {/* Subtle water contour lines */}
            <path d="M0 24 Q25 18 50 24 T100 24" stroke="#FF1E2D" strokeOpacity="0.1" strokeWidth="0.4" fill="none" />
            <path d="M0 52 Q25 46 50 52 T100 52" stroke="#F8F8FA" strokeOpacity="0.06" strokeWidth="0.4" fill="none" />
            <path d="M0 82 Q25 76 50 82 T100 82" stroke="#FF1E2D" strokeOpacity="0.12" strokeWidth="0.4" fill="none" />

            {/* Winding game path connecting all 5 islands */}
            <path
              d="M12 72 C 20 68, 24 38, 32 34 C 42 30, 44 68, 54 70 C 64 72, 65 36, 74 32 C 82 28, 84 52, 90 56"
              stroke="#24242F"
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M12 72 C 20 68, 24 38, 32 34 C 42 30, 44 68, 54 70 C 64 72, 65 36, 74 32 C 82 28, 84 52, 90 56"
              stroke="#FF1E2D"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              fill="none"
              strokeLinecap="round"
              className="mm-island-path"
            />
          </svg>

          {/* Floating Island Nodes */}
          {islands.map((isl, idx) => {
            const isCurrent = idx === activeIdx;
            const isSelected = isl.id === selected.id;
            const isCleared = isl.pct >= 80;
            return (
              <button
                key={isl.id}
                type="button"
                onClick={() => setSelectedId(isl.id)}
                style={{ left: `${isl.x}%`, top: `${isl.y}%`, animationDelay: `${idx * 0.45}s` }}
                className="mm-island-float group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
              >
                {/* Active Spidey Traveler Avatar on Current Island */}
                {isCurrent && (
                  <div className="pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2">
                    <WebCoach variant="badge" size={34} className="mm-icon-bob drop-shadow-[0_0_10px_rgba(255,30,45,0.85)]" />
                  </div>
                )}

                {/* Island Platform */}
                <div
                  className={`relative flex flex-col items-center rounded-2xl border-2 px-2.5 py-1.5 transition ${
                    isSelected
                      ? "scale-110 border-[#FF1E2D] bg-[#18070A] shadow-[0_0_20px_rgba(255,30,45,0.55)]"
                      : isCleared
                        ? "border-[#F8F8FA]/80 bg-[#111116] shadow-[0_6px_0_#1D1D26]"
                        : "border-[#353545] bg-[#0C0C10] hover:border-[#FF1E2D]/70"
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full font-mono text-[9px] font-black ${
                        isCurrent || isCleared ? "bg-[#FF1E2D] text-[#070709]" : "bg-[#24242F] text-[#A2A2B2]"
                      }`}
                    >
                      {isl.num}
                    </span>
                    <span className="whitespace-nowrap font-hud text-[10px] font-bold uppercase text-white sm:text-[11px]">
                      {isl.title}
                    </span>
                  </div>
                  <span className="mt-0.5 font-mono text-[9px] font-bold text-[#FF1E2D]">{isl.metric}</span>
                  {/* Mini island progress bar */}
                  <div className="mt-1 h-1 w-14 overflow-hidden rounded-full bg-[#24242F]">
                    <div className="h-full rounded-full bg-[#FF1E2D]" style={{ width: `${isl.pct}%` }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Island Telemetry Card */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FF1E2D]/40 bg-[#070709] p-3.5">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF1E2D]">
              ISLAND {selected.num} OF 5 · {selected.subtitle} · {selected.pct}% COMPLETE
            </p>
            <p className="mt-0.5 font-hud text-sm font-bold text-white">{selected.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#A2A2B2]">{selected.detail}</p>
          </div>
          <div className="shrink-0 rounded-lg border border-[#353545] bg-[#111116] px-3 py-2 text-center">
            <p className="font-mono text-sm font-bold text-[#FF1E2D]">{selected.metric}</p>
            <p className="font-hud text-[9px] uppercase text-[#A2A2B2]">Live Track</p>
          </div>
        </div>
      </div>
    </section>
  );
}
