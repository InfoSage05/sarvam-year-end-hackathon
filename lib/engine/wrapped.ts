import { addDays } from "@/lib/date";
import { burned } from "@/lib/engine/gym";
import { mid, sumItems } from "@/lib/engine/nutrition";
import type { Dish, Expense, GymSession, Ingredient, MealLog, Profile, Settings } from "@/lib/types";

export type WrappedMode = "weekly" | "monthly";

export interface WrappedStats {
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

export interface WrappedInput {
  today: string;
  meals: MealLog[];
  sessions: GymSession[];
  expenses: Expense[];
  profile?: Profile;
  settings: Settings;
  dishes: Map<string, Dish>;
  table: Map<string, Ingredient>;
}

export function buildWrappedStats(input: WrappedInput, mode: WrappedMode): WrappedStats {
  const daysCount = mode === "weekly" ? 7 : 30;
  const startDate = addDays(input.today, -(daysCount - 1));
  const inWindow = (date: string) => date >= startDate && date <= input.today;

  const meals = input.meals.filter((m) => !m.skipped && inWindow(m.date));
  const sessions = input.sessions.filter((s) => s.status === "done" && inWindow(s.date));
  const expenses = input.expenses.filter((e) => inWindow(e.date));

  const daySet = new Set<string>();
  const proteinByDay = new Map<string, number>();
  const dishCounts = new Map<string, number>();
  let totalProtein = 0;
  let totalKcal = 0;

  for (const m of meals) {
    daySet.add(m.date);
    const sums = sumItems(m.items, input.dishes, input.table);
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
      const d = input.dishes.get(dishId);
      topDish = { name: (input.settings.lang === "hi" ? d?.nameHi : d?.name) ?? dishId, count };
    }
  }

  const totalGymMins = sessions.reduce((sum, s) => sum + (s.minutes ?? 45), 0);
  const weight = input.profile?.weightKg ?? 65;
  const totalBurned = sessions.reduce(
    (sum, s) => sum + Math.round(mid(burned(s.type, weight, s.minutes ?? 45, input.settings.place))),
    0,
  );
  const totalSpent = Math.round(expenses.reduce((sum, e) => sum + e.amount, 0));
  const budgetTarget =
    mode === "weekly" ? Math.round((input.settings.monthlyMoney / 30) * 7) : Math.round(input.settings.monthlyMoney);
  const gymTarget = mode === "weekly" ? input.settings.gymDays : Math.round((input.settings.gymDays / 7) * 30);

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

export function formatWrappedShareText(
  stats: WrappedStats,
  userName: string,
  rankTier: string,
  totalXp: number,
  rhythmDays: number,
): string {
  return [
    `MessMacro ${stats.periodLabel} — ${userName} (${rankTier}-Rank)`,
    `Archetype: ${stats.archetype.title}`,
    `Protein: ${stats.totalProtein}g total (~${stats.avgProtein}g/day) | ${stats.mealsLogged} meals`,
    `Gym: ${stats.gymDone}/${stats.gymTarget} sessions | ${stats.totalGymMins} min | ~${stats.totalBurned} kcal burned`,
    `Spend: ₹${stats.totalSpent} total (avg ₹${stats.avgSpent}/day)`,
    `XP: ${totalXp} | Rhythm: ${rhythmDays} days`,
  ].join("\n");
}
