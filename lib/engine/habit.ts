import type { Targets } from "./nutrition";

export interface DayRecord {
  date: string;
  /** Each meal is logged or marked skipped. */
  full: boolean;
  protein: number;
  kcal: number;
  produce: boolean;
}
export interface Part { id: "protein" | "energy" | "produce" | "movement" | "money"; points: number; max: number; tip: string }
export interface Habit { score: number | null; fullDays: number; parts: Part[]; change?: string }

export function habit(input: { days: DayRecord[]; targets: Targets | null; sessionsDone: number; money?: { spent: number; plan: number }; treatDate?: string }): Habit {
  const days = input.days.filter((d) => d.full && d.date !== input.treatDate);
  const t = input.targets;
  if (days.length < 4 || !t) return { score: null, fullDays: days.length, parts: [] };
  const share = (ok: number) => Math.min(1, ok / (days.length * 0.7));
  const weekKcal = days.reduce((s, d) => s + d.kcal, 0) / days.length;
  const off = weekKcal < t.kcal.lo ? (t.kcal.lo - weekKcal) / t.kcal.lo : weekKcal > t.kcal.hi ? (weekKcal - t.kcal.hi) / t.kcal.hi : 0;
  const part = (id: Part["id"], max: number, ratio: number, tip: string): Part => ({ id, max, points: Math.round(max * Math.max(0, Math.min(1, ratio))), tip });
  const parts = [
    part("protein", 25, share(days.filter((d) => d.protein >= t.protein * 0.9).length), "Add one protein food to the meal that has the least."),
    part("energy", 20, 1 - off * 4, "Keep the meal sizes near the plan."),
    part("produce", 20, share(days.filter((d) => d.produce).length), "Eat one fruit or one bowl of vegetables each day."),
    part("movement", 20, input.sessionsDone / 2, "Do two short sessions this week."),
  ];
  if (input.money && input.money.plan > 0)
    parts.push(part("money", 15, input.money.spent <= input.money.plan ? 1 : 1 - (input.money.spent - input.money.plan) / input.money.plan, "Replace one order with a mess meal and fruit."));
  const max = parts.reduce((s, p) => s + p.max, 0);
  const score = Math.round((parts.reduce((s, p) => s + p.points, 0) / max) * 100);
  const worst = [...parts].sort((a, b) => a.points / a.max - b.points / b.max)[0]!;
  return { score, fullDays: days.length, parts, change: worst.points < worst.max ? worst.tip : undefined };
}
