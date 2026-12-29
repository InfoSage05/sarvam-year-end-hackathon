import type { Dish, Expense, GymSession, Ingredient, MealLog, Profile, Settings } from "@/lib/types";
import { addDays } from "@/lib/date";
import { mid, sumItems, targets } from "./nutrition";
import { money } from "./money";

export type RankTier = "E" | "D" | "C" | "B" | "A" | "S";

export interface RankInfo {
  tier: RankTier;
  title: string;
  minXp: number;
  nextXp: number | null;
  xpInTier: number;
  xpNeeded: number;
  progressPct: number;
}

export interface RatingStat {
  id: "protein" | "calories" | "consistency" | "discipline";
  label: string;
  score: number;
  detail: string;
  isHighest: boolean;
}

export interface DailyQuest {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
  xp: number;
  done: boolean;
  actionView: "today" | "gym" | "money";
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
  accent: "lime" | "cyan" | "amber" | "magenta" | "violet";
}

export interface Progression {
  totalXp: number;
  rank: RankInfo;
  activeDays: number;
  currentRhythm: number;
  bestStreak: number;
  shieldsUsedThisWeek: number;
  shieldsRemaining: number;
  shieldActiveYesterday: boolean;
  totalMeals: number;
  totalSessions: number;
  ratings: RatingStat[];
  dailyQuests: DailyQuest[];
  achievements: Achievement[];
}

const RANKS: { tier: RankTier; title: string; minXp: number }[] = [
  { tier: "E", title: "Recruit", minXp: 0 },
  { tier: "D", title: "Mess Regular", minXp: 300 },
  { tier: "C", title: "Macro Striker", minXp: 750 },
  { tier: "B", title: "Hostel Athlete", minXp: 1500 },
  { tier: "A", title: "Campus Vanguard", minXp: 3000 },
  { tier: "S", title: "Iron Sovereign", minXp: 5000 },
];

export function rankForXp(xp: number): RankInfo {
  const safeXp = Math.max(0, Math.round(xp));
  let idx = 0;
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (safeXp >= RANKS[i]!.minXp) {
      idx = i;
      break;
    }
  }
  const cur = RANKS[idx]!;
  const next = RANKS[idx + 1] ?? null;
  const xpInTier = safeXp - cur.minXp;
  const xpNeeded = next ? next.minXp - cur.minXp : 0;
  const progressPct = next ? Math.min(100, Math.round((xpInTier / xpNeeded) * 100)) : 100;
  return {
    tier: cur.tier,
    title: cur.title,
    minXp: cur.minXp,
    nextXp: next ? next.minXp : null,
    xpInTier,
    xpNeeded,
    progressPct,
  };
}

/**
 * Pure deterministic progression engine (no invented nutrition numbers, no shame).
 * Uses Grace Shields (2 per 7-day window) so a busy exam or travel day preserves rhythm.
 */
export function computeProgression(input: {
  today: string;
  meals: MealLog[];
  sessions: GymSession[];
  expenses: Expense[];
  profile?: Profile;
  settings: Settings;
  dishes: Map<string, Dish>;
  table: Map<string, Ingredient>;
}): Progression {
  const { today, meals, sessions, expenses, profile, settings, dishes, table } = input;
  const t = profile ? targets(profile) : null;

  // Group real logged meals (non-skipped with items) and completed sessions by date.
  const mealsByDate = new Map<string, MealLog[]>();
  for (const m of meals) {
    if (!m.skipped && m.items.length > 0) {
      const arr = mealsByDate.get(m.date) ?? [];
      arr.push(m);
      mealsByDate.set(m.date, arr);
    }
  }
  const doneSessions = sessions.filter((s) => s.status === "done");
  const sessionDates = new Set(doneSessions.map((s) => s.date));

  const activeDateSet = new Set<string>([...mealsByDate.keys(), ...sessionDates]);
  const sortedActiveDates = [...activeDateSet].sort();
  const activeDays = sortedActiveDates.length;

  // Compute best consecutive streak (all-time, never resets).
  let bestStreak = 0;
  let run = 0;
  let prev = "";
  for (const d of sortedActiveDates) {
    if (prev && addDays(prev, 1) === d) run += 1;
    else run = 1;
    if (run > bestStreak) bestStreak = run;
    prev = d;
  }

  // Compute current rhythm with non-shaming Grace Shields (max 2 gap days in recent 7-day window).
  let currentRhythm = 0;
  let shieldsUsedThisWeek = 0;
  let shieldActiveYesterday = false;
  let cursor = today;
  // If user hasn't logged today yet, start checking from yesterday without breaking rhythm.
  if (!activeDateSet.has(today)) {
    cursor = addDays(today, -1);
  }
  for (let step = 0; step < 365; step++) {
    if (activeDateSet.has(cursor)) {
      currentRhythm += 1;
    } else if (step < 7 && shieldsUsedThisWeek < 2 && activeDateSet.has(addDays(cursor, -1))) {
      shieldsUsedThisWeek += 1;
      if (cursor === addDays(today, -1)) shieldActiveYesterday = true;
    } else {
      break;
    }
    cursor = addDays(cursor, -1);
  }
  const shieldsRemaining = Math.max(0, 2 - shieldsUsedThisWeek);

  // Deterministic XP calculation from real logged data.
  let totalXp = 0;
  let proteinGoalDays = 0;
  let calWindowDays = 0;
  let fullThaliDays = 0;
  let highProteinDay = false;

  for (const [date, dayMeals] of mealsByDate.entries()) {
    const count = Math.min(4, dayMeals.length);
    totalXp += count * 15;
    if (dayMeals.length >= 3) fullThaliDays += 1;

    const eaten = sumItems(dayMeals.flatMap((m) => m.items), dishes, table);
    const pMid = mid(eaten.protein);
    const kMid = mid(eaten.kcal);
    if (pMid >= 90) highProteinDay = true;
    if (t) {
      if (pMid >= t.protein * 0.85) {
        totalXp += 50;
        proteinGoalDays += 1;
      }
      if (kMid >= t.kcal.lo * 0.85 && kMid <= t.kcal.hi * 1.15) {
        calWindowDays += 1;
      }
    }
    // Budget XP for days within daily average budget (when budget is configured).
    if (settings.monthlyMoney > 0) {
      const daySpend = expenses.filter((e) => e.date === date).reduce((s, e) => s + e.amount, 0);
      if (daySpend <= settings.monthlyMoney / 30) totalXp += 20;
    }
  }
  totalXp += doneSessions.length * 60;
  if (currentRhythm >= 3) totalXp += currentRhythm * 10;

  const rank = rankForXp(totalXp);

  // 14-day rolling Matiks-style 4-card ratings (1000 baseline + up to +1000 skill index).
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(today, -i));
  const logged14 = last14.filter((d) => mealsByDate.has(d));
  const avgProteinRatio = t && logged14.length
    ? logged14.reduce((sum, d) => {
        const eaten = sumItems(mealsByDate.get(d)!.flatMap((m) => m.items), dishes, table);
        return sum + Math.min(1.15, mid(eaten.protein) / Math.max(1, t.protein));
      }, 0) / logged14.length
    : 0;
  const avgCalFit = t && logged14.length
    ? logged14.filter((d) => {
        const eaten = sumItems(mealsByDate.get(d)!.flatMap((m) => m.items), dishes, table);
        const k = mid(eaten.kcal);
        return k >= t.kcal.lo * 0.85 && k <= t.kcal.hi * 1.15;
      }).length / logged14.length
    : 0;
  const active14 = last14.filter((d) => activeDateSet.has(d)).length;
  const sessions14 = doneSessions.filter((s) => s.date > addDays(today, -14) && s.date <= today).length;
  const targetSessions14 = Math.max(2, settings.gymDays * 2);
  const gymRatio = Math.min(1, sessions14 / targetSessions14);

  const rawRatings: Omit<RatingStat, "isHighest">[] = [
    {
      id: "protein",
      label: "PROTEIN",
      score: Math.round(1000 + avgProteinRatio * 800),
      detail: t ? `${Math.round(avgProteinRatio * 100)}% avg` : "Set targets",
    },
    {
      id: "calories",
      label: "CALORIES",
      score: Math.round(1000 + avgCalFit * 800),
      detail: t ? `${Math.round(avgCalFit * 100)}% in range` : "Set targets",
    },
    {
      id: "consistency",
      label: "RHYTHM",
      score: Math.round(1000 + (active14 / 14) * 850),
      detail: `${active14}/14 days`,
    },
    {
      id: "discipline",
      label: "GYM",
      score: Math.round(1000 + gymRatio * 850),
      detail: `${sessions14}/${targetSessions14} sessions`,
    },
  ];
  const topScore = Math.max(...rawRatings.map((r) => r.score));
  let highestAssigned = false;
  const ratings: RatingStat[] = rawRatings.map((r) => {
    const isHighest = !highestAssigned && r.score === topScore && topScore > 1000;
    if (isHighest) highestAssigned = true;
    return { ...r, isHighest };
  });

  // Daily Quests (live from today's logs).
  const todayMeals = mealsByDate.get(today) ?? [];
  const todayEaten = sumItems(todayMeals.flatMap((m) => m.items), dishes, table);
  const todayProtein = Math.round(mid(todayEaten.protein));
  const proteinQuestTarget = t ? Math.round(t.protein * 0.75) : 60;
  const todayGymDone = doneSessions.some((s) => s.date === today);
  const cash = money(expenses, settings, today);
  const budgetOk = settings.monthlyMoney > 0 ? cash.stays >= 0 && cash.spentToday <= Math.max(cash.safeToday + cash.spentToday, 1) : true;

  const dailyQuests: DailyQuest[] = [
    {
      id: "q-meals",
      title: "Log 2 mess or home meals",
      current: Math.min(2, todayMeals.length),
      target: 2,
      unit: "meals",
      xp: 30,
      done: todayMeals.length >= 2,
      actionView: "today",
    },
    {
      id: "q-protein",
      title: `Reach ${proteinQuestTarget} g protein today`,
      current: Math.min(proteinQuestTarget, todayProtein),
      target: proteinQuestTarget,
      unit: "g",
      xp: 50,
      done: todayProtein >= proteinQuestTarget,
      actionView: "today",
    },
    todayGymDone || sessions.some((s) => s.date === today && s.status === "planned")
      ? {
          id: "q-gym",
          title: "Complete today's training session",
          current: todayGymDone ? 1 : 0,
          target: 1,
          unit: "session",
          xp: 60,
          done: todayGymDone,
          actionView: "gym",
        }
      : {
          id: "q-budget",
          title: "Stay within today's safe spend",
          current: budgetOk ? 1 : 0,
          target: 1,
          unit: "day",
          xp: 35,
          done: budgetOk && todayMeals.length > 0,
          actionView: "money",
        },
  ];

  // Achievements.
  const totalMeals = [...mealsByDate.values()].reduce((s, a) => s + a.length, 0);
  const achievements: Achievement[] = [
    { id: "first-log", title: "First Fuel", desc: "Log your first meal", unlocked: totalMeals >= 1, accent: "lime" },
    { id: "rhythm-3", title: "3-Day Rhythm", desc: "Stay active 3 days in a row", unlocked: bestStreak >= 3 || currentRhythm >= 3, accent: "amber" },
    { id: "rhythm-7", title: "7-Day Vanguard", desc: "Hit a 7-day active streak", unlocked: bestStreak >= 7 || currentRhythm >= 7, accent: "magenta" },
    { id: "protein-surge", title: "Protein Surge", desc: "Hit 90g+ protein in a day", unlocked: highProteinDay || proteinGoalDays >= 1, accent: "cyan" },
    { id: "iron-habit", title: "Iron Discipline", desc: "Complete 2+ gym sessions", unlocked: doneSessions.length >= 2, accent: "magenta" },
    { id: "full-thali", title: "Full Thali", desc: "Log 3 meals in a single day", unlocked: fullThaliDays >= 1, accent: "lime" },
    { id: "grace-shield", title: "Calm Recovery", desc: "Keep rhythm with a Grace Shield", unlocked: shieldsUsedThisWeek > 0 || calWindowDays >= 3, accent: "violet" },
  ];

  return {
    totalXp,
    rank,
    activeDays,
    currentRhythm,
    bestStreak: Math.max(bestStreak, currentRhythm),
    shieldsUsedThisWeek,
    shieldsRemaining,
    shieldActiveYesterday,
    totalMeals,
    totalSessions: doneSessions.length,
    ratings,
    dailyQuests,
    achievements,
  };
}
