"use client";
import { useEffect, useMemo, useState } from "react";
import { DISH, TABLE } from "@/data";
import { addDays } from "@/lib/date";
import { burned } from "@/lib/engine/gym";
import { mid, sumItems } from "@/lib/engine/nutrition";
import { computeProgression } from "@/lib/engine/progression";
import type { AppData } from "./App";
import { IconBolt, IconCheck, IconClose, IconDumbbell, IconFlame, IconTrophy } from "./Icons";
import { WebCoach } from "./WebCoach";

export type WrappedMode = "weekly" | "monthly";

interface WrappedStats {
  periodLabel: string;
  daysCount: number;
  activeDays: number;
  mealsLogged: number;
  totalProtein: number;
  avgProtein: number;
  totalKcal: number;
  avgKcal: number;
  bestProteinDay: { date: string; protein: number } | null;
  topDish: { name: string; count: number } | null;
  gymDone: number;
  gymTarget: number;
  totalGymMins: number;
  totalBurned: number;
  totalSpent: number;
  avgSpent: number;
  budgetTarget: number;
  budgetSaved: number;
  archetype: { title: string; subtitle: string; vibe: string };
}

function buildWrappedStats(data: AppData, mode: WrappedMode): WrappedStats {
  const daysCount = mode === "weekly" ? 7 : 30;
  const startDate = addDays(data.today, -(daysCount - 1));
  const inWindow = (date: string) => date >= startDate && date <= data.today;

  const meals = data.meals.filter((m) => !m.skipped && inWindow(m.date));
  const sessions = data.sessions.filter((s) => s.status === "done" && inWindow(s.date));
  const expenses = data.expenses.filter((e) => inWindow(e.date));

  const daySet = new Set<string>();
  const proteinByDay = new Map<string, number>();
  const dishCounts = new Map<string, number>();
  let totalProtein = 0;
  let totalKcal = 0;

  for (const m of meals) {
    daySet.add(m.date);
    const sums = sumItems(m.items, DISH, TABLE);
    const p = mid(sums.protein);
    const k = mid(sums.kcal);
    totalProtein += p;
    totalKcal += k;
    proteinByDay.set(m.date, (proteinByDay.get(m.date) ?? 0) + p);
    for (const item of m.items) {
      dishCounts.set(item.dishId, (dishCounts.get(item.dishId) ?? 0) + item.qty);
    }
  }

  for (const s of sessions) daySet.add(s.date);
  for (const e of expenses) daySet.add(e.date);

  let bestProteinDay: { date: string; protein: number } | null = null;
  for (const [date, protein] of proteinByDay.entries()) {
    if (!bestProteinDay || protein > bestProteinDay.protein) {
      bestProteinDay = { date, protein: Math.round(protein) };
    }
  }

  let topDish: { name: string; count: number } | null = null;
  for (const [dishId, count] of dishCounts.entries()) {
    if (!topDish || count > topDish.count) {
      const d = DISH.get(dishId);
      topDish = { name: (data.settings.lang === "hi" ? d?.nameHi : d?.name) ?? dishId, count };
    }
  }

  const totalGymMins = sessions.reduce((sum, s) => sum + (s.minutes ?? 45), 0);
  const weight = data.profile?.weightKg ?? 65;
  const totalBurned = sessions.reduce((sum, s) => sum + Math.round(mid(burned(s.type, weight, s.minutes ?? 45, data.settings.place))), 0);
  const totalSpent = Math.round(expenses.reduce((sum, e) => sum + e.amount, 0));
  const budgetTarget = mode === "weekly" ? Math.round((data.settings.monthlyMoney / 30) * 7) : Math.round(data.settings.monthlyMoney);
  const gymTarget = mode === "weekly" ? data.settings.gymDays : Math.round((data.settings.gymDays / 7) * 30);

  const trackedDays = Math.max(1, proteinByDay.size || 1);
  const avgProtein = Math.round(totalProtein / trackedDays);
  const avgKcal = Math.round(totalKcal / trackedDays);
  const avgSpent = Math.round(totalSpent / daysCount);
  const budgetSaved = Math.max(0, budgetTarget - totalSpent);

  const gymRatio = gymTarget > 0 ? sessions.length / gymTarget : 0;
  let archetype = {
    title: "The Rising Arc",
    subtitle: "Consistent starts beat perfect streaks.",
    vibe: "You showed up and logged real progress.",
  };
  if (gymRatio >= 0.85 && avgProtein >= 65) {
    archetype = {
      title: "The Iron Monarch",
      subtitle: "High protein. High consistency. Pure discipline.",
      vibe: "You dominated both the mess hall and the gym floor.",
    };
  } else if (gymRatio >= 0.8) {
    archetype = {
      title: "The Gym Regular",
      subtitle: "Rain or exams, you still hit your sets.",
      vibe: "Your iron habit is locked in for the long haul.",
    };
  } else if (avgProtein >= 65) {
    archetype = {
      title: "The Macro Sniper",
      subtitle: "Every gram of hostel protein counted.",
      vibe: "You squeezed serious fuel out of everyday meals.",
    };
  } else if (totalSpent > 0 && totalSpent <= budgetTarget) {
    archetype = {
      title: "The Budget Tactician",
      subtitle: "Strong macros without draining your wallet.",
      vibe: "Smart hostel spending kept your month safe.",
    };
  }

  return {
    periodLabel: mode === "weekly" ? "Weekly Wrapped" : "Monthly Wrapped",
    daysCount,
    activeDays: daySet.size,
    mealsLogged: meals.length,
    totalProtein: Math.round(totalProtein),
    avgProtein,
    totalKcal: Math.round(totalKcal),
    avgKcal,
    bestProteinDay,
    topDish,
    gymDone: sessions.length,
    gymTarget,
    totalGymMins,
    totalBurned,
    totalSpent,
    avgSpent,
    budgetTarget,
    budgetSaved,
    archetype,
  };
}

const SLIDE_BG = [
  "radial-gradient(circle at 20% 15%, rgba(255,30,45,0.42), transparent 46%), radial-gradient(circle at 85% 85%, rgba(185,16,28,0.34), transparent 50%), linear-gradient(160deg, #070709 0%, #160407 52%, #040406 100%)",
  "radial-gradient(circle at 80% 20%, rgba(255,30,45,0.38), transparent 48%), linear-gradient(145deg, #090305 0%, #1A0509 48%, #070709 100%)",
  "radial-gradient(circle at 22% 80%, rgba(255,30,45,0.44), transparent 48%), linear-gradient(165deg, #070709 0%, #13060A 52%, #040406 100%)",
  "radial-gradient(circle at 75% 75%, rgba(248,248,250,0.14), transparent 42%), radial-gradient(circle at 20% 15%, rgba(185,16,28,0.45), transparent 52%), #070709",
  "radial-gradient(circle at 50% 30%, rgba(255,30,45,0.5), transparent 46%), linear-gradient(180deg, #1B0408 0%, #070709 75%)",
  "radial-gradient(circle at 15% 15%, rgba(255,30,45,0.42), transparent 45%), radial-gradient(circle at 88% 85%, rgba(248,248,250,0.12), transparent 40%), #050507",
];

export function WrappedReportModal({
  data,
  initialMode = "weekly",
  onClose,
}: {
  data: AppData;
  initialMode?: WrappedMode;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<WrappedMode>(initialMode);
  const [slide, setSlide] = useState(0);
  const [copied, setCopied] = useState(false);

  const TOTAL_SLIDES = 6;
  const stats = useMemo(() => buildWrappedStats(data, mode), [data, mode]);
  const prog = useMemo(
    () =>
      computeProgression({
        today: data.today,
        meals: data.meals,
        sessions: data.sessions,
        expenses: data.expenses,
        profile: data.profile,
        settings: data.settings,
        dishes: DISH,
        table: TABLE,
      }),
    [data],
  );

  const userName = data.profile?.displayName || "Hostel Athlete";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1));
      if (e.key === "ArrowLeft") setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const switchMode = (next: WrappedMode) => {
    setMode(next);
    setSlide(0);
  };

  async function copySummary() {
    const text = [
      `MessMacro ${stats.periodLabel} — ${userName} (${prog.rank.tier}-Rank)`,
      `Archetype: ${stats.archetype.title}`,
      `Protein: ${stats.totalProtein}g total (~${stats.avgProtein}g/day) | ${stats.mealsLogged} meals`,
      `Gym: ${stats.gymDone}/${stats.gymTarget} sessions | ${stats.totalGymMins} min | ~${stats.totalBurned} kcal burned`,
      `Spend: ₹${stats.totalSpent} total (avg ₹${stats.avgSpent}/day)`,
      `XP: ${prog.totalXp} | Rhythm: ${prog.currentRhythm} days`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`MessMacro ${stats.periodLabel}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-2.5 backdrop-blur-md sm:p-6 mm-system-enter"
      onClick={onClose}
    >
      <div
        className="relative flex h-[min(680px,92dvh)] w-full max-w-[440px] flex-col overflow-hidden rounded-3xl border-2 border-[#FF1E2D]/70 shadow-[0_0_60px_rgba(255,30,45,0.28),0_24px_50px_rgba(0,0,0,0.85)]"
        style={{ background: SLIDE_BG[slide], transition: "background 420ms ease" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Story Progress Bars */}
        <div className="z-20 px-4 pt-3.5">
          <div className="flex gap-1.5">
            {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setSlide(idx)}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/20"
              >
                <span
                  className="block h-full rounded-full bg-[#FF1E2D] transition-all duration-300"
                  style={{ width: idx <= slide ? "100%" : "0%" }}
                />
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            {/* Weekly / Monthly Switcher */}
            <div className="inline-flex rounded-full border border-white/20 bg-black/50 p-0.5 backdrop-blur-sm">
              {(["weekly", "monthly"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
                    mode === m ? "bg-[#FF1E2D] text-[#070709]" : "text-[#D4D4DF] hover:text-white"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close wrapped report"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white hover:border-[#FF1E2D]"
            >
              <IconClose size={15} />
            </button>
          </div>
        </div>

        {/* Slide Body */}
        <div key={`${mode}-${slide}`} className="mm-system-enter relative z-10 flex flex-1 flex-col justify-center px-6 py-4">
          {slide === 0 && (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex justify-center">
                <WebCoach variant="flex" size={96} className="mm-icon-float drop-shadow-[0_0_24px_rgba(255,30,45,0.65)]" />
              </div>
              <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#FF1E2D]">
                MESSMACRO · {mode === "weekly" ? "LAST 7 DAYS" : "LAST 30 DAYS"}
              </p>
              <h2 className="font-cyber text-4xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-5xl">
                {stats.periodLabel.toUpperCase()}
              </h2>
              <p className="text-sm leading-relaxed text-[#D4D4DF]">
                Ready to see how <span className="font-bold text-white">{userName}</span> fueled, trained, and saved this {mode === "weekly" ? "week" : "month"}?
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FF1E2D]/50 bg-black/55 px-4 py-1.5 font-mono text-xs font-bold text-[#F8F8FA]">
                <IconBolt size={14} className="text-[#FF1E2D]" />
                {stats.activeDays} active days · {prog.rank.tier}-Rank
              </div>
            </div>
          )}

          {slide === 1 && (
            <div className="space-y-5">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FF1E2D]">
                01 // FUEL &amp; PROTEIN
              </p>
              <div>
                <p className="font-cyber text-6xl font-extrabold leading-none text-white sm:text-7xl">
                  {stats.totalProtein}<span className="text-3xl text-[#FF1E2D]">g</span>
                </p>
                <p className="mt-2 font-hud text-base font-bold uppercase text-[#F8F8FA]">
                  total protein logged across {stats.mealsLogged} meals
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-white/15 bg-black/45 p-3.5">
                  <p className="font-mono text-xl font-bold text-[#FF1E2D]">~{stats.avgProtein}g</p>
                  <p className="font-hud text-[10px] uppercase tracking-wider text-[#A2A2B2]">avg protein / day</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-black/45 p-3.5">
                  <p className="font-mono text-xl font-bold text-white">~{stats.avgKcal}</p>
                  <p className="font-hud text-[10px] uppercase tracking-wider text-[#A2A2B2]">avg kcal / day</p>
                </div>
              </div>
              {stats.topDish && (
                <div className="rounded-2xl border border-[#FF1E2D]/45 bg-[#FF1E2D]/12 p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF1E2D]">YOUR #1 STAPLE DISH</p>
                  <p className="mt-0.5 font-hud text-lg font-bold text-white">
                    {stats.topDish.name} <span className="font-mono text-sm text-[#D4D4DF]">× {stats.topDish.count}</span>
                  </p>
                </div>
              )}
              {stats.bestProteinDay && (
                <p className="font-mono text-[11px] text-[#D4D4DF]">
                  Peak day: <span className="font-bold text-white">{stats.bestProteinDay.date}</span> (~{stats.bestProteinDay.protein}g protein)
                </p>
              )}
            </div>
          )}

          {slide === 2 && (
            <div className="space-y-5">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FF1E2D]">
                02 // GYM &amp; IRON
              </p>
              <div className="flex items-end gap-3">
                <p className="font-cyber text-6xl font-extrabold leading-none text-white sm:text-7xl">
                  {stats.gymDone}
                </p>
                <div className="pb-1">
                  <p className="font-mono text-sm font-bold text-[#FF1E2D]">OF {stats.gymTarget} TARGET</p>
                  <p className="font-hud text-xs uppercase text-[#D4D4DF]">sessions crushed</p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B9101C] via-[#FF1E2D] to-[#F8F8FA] transition-all duration-700"
                    style={{ width: `${Math.min(100, Math.round((stats.gymDone / Math.max(1, stats.gymTarget)) * 100))}%` }}
                  />
                </div>
                <p className="font-mono text-[11px] text-[#A2A2B2]">
                  {Math.min(100, Math.round((stats.gymDone / Math.max(1, stats.gymTarget)) * 100))}% of your {mode} training goal
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-white/15 bg-black/45 p-3.5">
                  <IconDumbbell size={16} className="text-[#FF1E2D]" />
                  <p className="mt-1 font-mono text-xl font-bold text-white">{stats.totalGymMins} min</p>
                  <p className="font-hud text-[10px] uppercase tracking-wider text-[#A2A2B2]">time under tension</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-black/45 p-3.5">
                  <IconFlame size={16} className="text-[#FF1E2D]" />
                  <p className="mt-1 font-mono text-xl font-bold text-white">~{stats.totalBurned}</p>
                  <p className="font-hud text-[10px] uppercase tracking-wider text-[#A2A2B2]">kcal burned</p>
                </div>
              </div>
            </div>
          )}

          {slide === 3 && (
            <div className="space-y-5">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FF1E2D]">
                03 // RUPEE WATCH
              </p>
              <div>
                <p className="font-cyber text-5xl font-extrabold leading-none text-white sm:text-6xl">
                  ₹{stats.totalSpent}
                </p>
                <p className="mt-2 font-hud text-base font-bold uppercase text-[#D4D4DF]">
                  spent in the last {stats.daysCount} days
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-white/15 bg-black/45 p-3.5">
                  <p className="font-mono text-xl font-bold text-white">₹{stats.avgSpent}</p>
                  <p className="font-hud text-[10px] uppercase tracking-wider text-[#A2A2B2]">avg spend / day</p>
                </div>
                <div className="rounded-2xl border border-[#FF1E2D]/45 bg-[#FF1E2D]/12 p-3.5">
                  <p className="font-mono text-xl font-bold text-[#FF1E2D]">₹{stats.budgetSaved}</p>
                  <p className="font-hud text-[10px] uppercase tracking-wider text-[#D4D4DF]">under target cap</p>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[#A2A2B2]">
                Target budget for this {mode === "weekly" ? "week" : "month"}: <span className="font-mono font-bold text-white">₹{stats.budgetTarget}</span>. Smart hostel eats keep both your gains and wallet strong.
              </p>
            </div>
          )}

          {slide === 4 && (
            <div className="space-y-5 text-center">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FF1E2D]">
                04 // YOUR ATHLETE ARCHETYPE
              </p>
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#FF1E2D] bg-[#FF1E2D]/15 shadow-[0_0_40px_rgba(255,30,45,0.5)]">
                <IconTrophy size={44} className="mm-icon-bob text-[#FF1E2D]" />
              </div>
              <h3 className="font-cyber text-3xl font-extrabold uppercase leading-tight text-white sm:text-4xl">
                {stats.archetype.title}
              </h3>
              <p className="font-hud text-sm font-bold text-[#FF1E2D]">{stats.archetype.subtitle}</p>
              <p className="mx-auto max-w-xs text-xs leading-relaxed text-[#D4D4DF]">{stats.archetype.vibe}</p>
            </div>
          )}

          {slide === 5 && (
            <div className="space-y-4">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FF1E2D]">
                MESSMACRO {mode.toUpperCase()} WRAPPED
              </p>
              <div className="rounded-2xl border-2 border-[#FF1E2D]/60 bg-black/55 p-4 backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <p className="font-cyber text-xl font-extrabold uppercase text-white">{userName}</p>
                    <p className="font-mono text-[10px] uppercase text-[#FF1E2D]">{stats.archetype.title}</p>
                  </div>
                  <span className="rounded-full border border-[#FF1E2D] bg-[#FF1E2D]/20 px-2.5 py-1 font-mono text-xs font-bold text-white">
                    {prog.rank.tier}-RANK
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 font-mono">
                  <div>
                    <p className="text-[10px] uppercase text-[#A2A2B2]">Protein</p>
                    <p className="text-lg font-bold text-white">{stats.totalProtein}g</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#A2A2B2]">Workouts</p>
                    <p className="text-lg font-bold text-[#FF1E2D]">{stats.gymDone}/{stats.gymTarget}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#A2A2B2]">Spent</p>
                    <p className="text-lg font-bold text-white">₹{stats.totalSpent}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#A2A2B2]">Total XP</p>
                    <p className="text-lg font-bold text-[#FF1E2D]">{prog.totalXp}</p>
                  </div>
                </div>
              </div>
              <button type="button" onClick={copySummary} className="btn-crimson w-full text-xs">
                {copied ? <><IconCheck size={15} /> Copied Share Summary!</> : "Copy Wrapped Summary"}
              </button>
              <button type="button" onClick={() => setSlide(0)} className="btn-ghost w-full text-xs">
                Replay {mode === "weekly" ? "Weekly" : "Monthly"} Story
              </button>
            </div>
          )}
        </div>

        {/* Bottom Prev / Next Navigation Controls */}
        <div className="z-20 flex items-center justify-between border-t border-white/10 bg-black/45 px-5 py-3 backdrop-blur-sm">
          <button
            type="button"
            disabled={slide === 0}
            onClick={() => setSlide((s) => Math.max(0, s - 1))}
            className="rounded-full border border-white/20 px-4 py-1.5 font-mono text-xs font-bold text-white disabled:opacity-30"
          >
            ← Prev
          </button>
          <span className="font-mono text-[11px] text-[#A2A2B2]">
            {slide + 1} / {TOTAL_SLIDES}
          </span>
          <button
            type="button"
            onClick={() => (slide === TOTAL_SLIDES - 1 ? onClose() : setSlide((s) => s + 1))}
            className="rounded-full bg-[#FF1E2D] px-4 py-1.5 font-mono text-xs font-bold text-[#070709]"
          >
            {slide === TOTAL_SLIDES - 1 ? "Done ✓" : "Next →"}
          </button>
        </div>
      </div>
    </div>
  );
}
