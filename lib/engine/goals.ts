import { DISH, TABLE } from "@/data";
import { addDays, daysInMonth, isoDate, weekday } from "@/lib/date";
import { mid, sumItems, targets, zero, add } from "@/lib/engine/nutrition";
import type { AppNotification, Expense, GoalConfig, GymSession, MealLog, Profile, Settings } from "@/lib/types";

export const DEFAULT_GOALS: GoalConfig = {
  weeklyGymTarget: 4,
  weeklyProteinDaysTarget: 5,
  weeklySpendCap: 700,
  monthlyGymTarget: 16,
  monthlyProteinDaysTarget: 20,
  monthlySpendCap: 2500,
  notifyMissedDaily: true,
  notifyEndOfWeek: true,
  notifyEndOfMonth: true,
};

export function sanitizeGoals(raw?: Partial<GoalConfig> | null, settings?: Settings): GoalConfig {
  const monthlyMoney = settings?.monthlyMoney ?? DEFAULT_GOALS.monthlySpendCap;
  return {
    weeklyGymTarget: clampInt(raw?.weeklyGymTarget, 1, 7, settings?.gymDays ?? DEFAULT_GOALS.weeklyGymTarget),
    weeklyProteinDaysTarget: clampInt(raw?.weeklyProteinDaysTarget, 1, 7, DEFAULT_GOALS.weeklyProteinDaysTarget),
    weeklySpendCap: clampInt(raw?.weeklySpendCap, 100, 100000, Math.round((monthlyMoney * 7) / 30) || DEFAULT_GOALS.weeklySpendCap),
    monthlyGymTarget: clampInt(raw?.monthlyGymTarget, 1, 31, (settings?.gymDays ?? 4) * 4),
    monthlyProteinDaysTarget: clampInt(raw?.monthlyProteinDaysTarget, 1, 31, DEFAULT_GOALS.monthlyProteinDaysTarget),
    monthlySpendCap: clampInt(raw?.monthlySpendCap, 300, 500000, monthlyMoney || DEFAULT_GOALS.monthlySpendCap),
    notifyMissedDaily: raw?.notifyMissedDaily ?? true,
    notifyEndOfWeek: raw?.notifyEndOfWeek ?? true,
    notifyEndOfMonth: raw?.notifyEndOfMonth ?? true,
  };
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === "number" ? Math.round(val) : Number.NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function isEndOfWeek(date: string): boolean {
  // weekday(date): 0 = Sun, 1 = Mon ... 6 = Sat
  return weekday(date) === 0;
}

export function isEndOfMonth(date: string): boolean {
  const total = daysInMonth(date);
  const day = Number(date.slice(8, 10));
  return total - day <= 1;
}

export interface GoalProgress {
  weekly: {
    gymDone: number;
    gymTarget: number;
    proteinDays: number;
    proteinDaysTarget: number;
    spent: number;
    spendCap: number;
  };
  monthly: {
    gymDone: number;
    gymTarget: number;
    proteinDays: number;
    proteinDaysTarget: number;
    spent: number;
    spendCap: number;
  };
}

export function evaluateGoals(input: {
  today: string;
  goals: GoalConfig;
  meals: MealLog[];
  sessions: GymSession[];
  expenses: Expense[];
  profile?: Profile;
}): GoalProgress {
  const { today, goals, meals, sessions, expenses, profile } = input;
  const targetProtein = (profile ? targets(profile)?.protein : null) ? (targets(profile!)!.protein * 0.75) : 60;

  // Rolling 7-day window ending on `today`
  const weekStart = addDays(today, -6);
  const monthPrefix = today.slice(0, 7); // YYYY-MM

  const proteinByDate = new Map<string, number>();
  for (const m of meals) {
    if (m.skipped) continue;
    const prev = proteinByDate.get(m.date) ?? 0;
    const added = mid(sumItems(m.items, DISH, TABLE).protein);
    proteinByDate.set(m.date, prev + added);
  }

  let weeklyProteinDays = 0;
  let monthlyProteinDays = 0;
  for (const [d, p] of proteinByDate.entries()) {
    if (p >= targetProtein) {
      if (d >= weekStart && d <= today) weeklyProteinDays++;
      if (d.startsWith(monthPrefix) && d <= today) monthlyProteinDays++;
    }
  }

  const weeklyGymDone = sessions.filter((s) => s.status === "done" && s.date >= weekStart && s.date <= today).length;
  const monthlyGymDone = sessions.filter((s) => s.status === "done" && s.date.startsWith(monthPrefix) && s.date <= today).length;

  const weeklySpent = Math.round(
    expenses.filter((e) => e.date >= weekStart && e.date <= today).reduce((sum, e) => sum + e.amount, 0),
  );
  const monthlySpent = Math.round(
    expenses.filter((e) => e.date.startsWith(monthPrefix) && e.date <= today).reduce((sum, e) => sum + e.amount, 0),
  );

  return {
    weekly: {
      gymDone: weeklyGymDone,
      gymTarget: goals.weeklyGymTarget,
      proteinDays: weeklyProteinDays,
      proteinDaysTarget: goals.weeklyProteinDaysTarget,
      spent: weeklySpent,
      spendCap: goals.weeklySpendCap,
    },
    monthly: {
      gymDone: monthlyGymDone,
      gymTarget: goals.monthlyGymTarget,
      proteinDays: monthlyProteinDays,
      proteinDaysTarget: goals.monthlyProteinDaysTarget,
      spent: monthlySpent,
      spendCap: goals.monthlySpendCap,
    },
  };
}

export function buildTargetNotifications(input: {
  today: string;
  hour: number;
  goals: GoalConfig;
  meals: MealLog[];
  sessions: GymSession[];
  expenses: Expense[];
  profile?: Profile;
  safeToday?: number;
  spentToday?: number;
}): AppNotification[] {
  const { today, hour, goals, meals, sessions, expenses, profile, safeToday, spentToday } = input;
  const alerts: AppNotification[] = [];
  const progress = evaluateGoals({ today, goals, meals, sessions, expenses, profile });

  if (goals.notifyMissedDaily) {
    const todayMeals = meals.filter((m) => m.date === today && !m.skipped);
    const eaten = todayMeals.reduce((acc, m) => add(acc, sumItems(m.items, DISH, TABLE)), zero());
    const eatenProtein = Math.round(mid(eaten.protein));
    const t = profile ? targets(profile) : null;
    const proteinTarget = t ? Math.round(t.protein) : 80;

    if (hour >= 18 && eatenProtein < Math.round(proteinTarget * 0.65)) {
      const gap = Math.max(0, proteinTarget - eatenProtein);
      alerts.push({
        id: `missed-protein-${today}`,
        kind: "target_missed",
        title: "Daily protein target is open",
        body: `You logged ${eatenProtein} g of ${proteinTarget} g today. Add ${gap} g before night.`,
        date: today,
        actionTab: "today",
      });
    }

    const plannedToday = sessions.find((s) => s.date === today && s.status === "planned");
    if (hour >= 19 && plannedToday) {
      alerts.push({
        id: `missed-gym-${today}`,
        kind: "target_missed",
        title: "Planned gym session is still open",
        body: `Your ${plannedToday.type} workout is scheduled today. Start it or move it cleanly.`,
        date: today,
        actionTab: "gym",
      });
    }

    if (typeof safeToday === "number" && typeof spentToday === "number" && safeToday > 0 && spentToday > safeToday) {
      alerts.push({
        id: `over-budget-${today}`,
        kind: "target_missed",
        title: "Daily budget cap exceeded",
        body: `You spent ₹${Math.round(spentToday)} against a ₹${Math.round(safeToday)} daily safe limit.`,
        date: today,
        actionTab: "money",
      });
    }
  }

  if (goals.notifyEndOfWeek && isEndOfWeek(today)) {
    alerts.push({
      id: `weekly-review-${today}`,
      kind: "weekly_goal",
      title: "End-of-week goal checkpoint",
      body: `Week progress: ${progress.weekly.gymDone}/${progress.weekly.gymTarget} gym sessions, ${progress.weekly.proteinDays}/${progress.weekly.proteinDaysTarget} protein days, ₹${progress.weekly.spent}/₹${progress.weekly.spendCap} spent.`,
      date: today,
      actionTab: "week",
    });
  }

  if (goals.notifyEndOfMonth && isEndOfMonth(today)) {
    alerts.push({
      id: `monthly-review-${today.slice(0, 7)}`,
      kind: "monthly_goal",
      title: "End-of-month goal checkpoint",
      body: `Month progress: ${progress.monthly.gymDone}/${progress.monthly.gymTarget} gym sessions, ${progress.monthly.proteinDays}/${progress.monthly.proteinDaysTarget} protein days, ₹${progress.monthly.spent}/₹${progress.monthly.spendCap} spent.`,
      date: today,
      actionTab: "week",
    });
  }

  return alerts;
}

export function todayIso(d = new Date()): string {
  return isoDate(d);
}
