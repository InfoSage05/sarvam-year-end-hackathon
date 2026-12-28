import type { Dish, Ingredient, LogItem, NutrientRange, Nutrients, Profile, Range } from "@/lib/types";

export const KEYS = ["kcal", "protein", "fibre", "iron", "calcium"] as const;
export const zero = (): NutrientRange => ({ kcal: { lo: 0, hi: 0 }, protein: { lo: 0, hi: 0 }, fibre: { lo: 0, hi: 0 }, iron: { lo: 0, hi: 0 }, calcium: { lo: 0, hi: 0 } });
export const mid = (r: Range) => (r.lo + r.hi) / 2;

export function dishNutrients(dish: Dish, table: Map<string, Ingredient>): Nutrients {
  const total: Nutrients = { kcal: 0, protein: 0, fibre: 0, iron: 0, calcium: 0 };
  for (const [id, grams] of dish.ingredients) {
    const ing = table.get(id);
    if (!ing) throw new Error(`Unknown ingredient: ${id}`);
    for (const k of KEYS) total[k] += (ing.per100g[k] * grams) / 100;
  }
  return total;
}

/** Our own estimate of the error, not a measured value. */
export function errorFactor(dish: Dish): number {
  if (dish.kind === "addon" || dish.kind === "fruit") return 0.15;
  if (dish.kind === "outside" || dish.cooking === "fried" || /dal|curry|sabzi|sambar|chole|palak|gobi/.test(dish.id)) return 0.35;
  return 0.25;
}

export function itemRange(dish: Dish, item: LogItem, table: Map<string, Ingredient>): NutrientRange {
  const n = dishNutrients(dish, table);
  const f = errorFactor(dish);
  const out = zero();
  for (const k of KEYS) out[k] = { lo: n[k] * item.qty * (1 - f), hi: n[k] * item.qty * (1 + f) };
  // A calorie number from the delivery app is better than our estimate.
  if (item.kcalOverride !== undefined) out.kcal = { lo: item.kcalOverride, hi: item.kcalOverride };
  return out;
}

export function add(a: NutrientRange, b: NutrientRange): NutrientRange {
  const out = zero();
  for (const k of KEYS) out[k] = { lo: a[k].lo + b[k].lo, hi: a[k].hi + b[k].hi };
  return out;
}

export function sumItems(items: LogItem[], dishes: Map<string, Dish>, table: Map<string, Ingredient>): NutrientRange {
  return items.reduce((acc, item) => {
    const dish = dishes.get(item.dishId);
    return dish ? add(acc, itemRange(dish, item, table)) : acc;
  }, zero());
}

export interface Targets { kcal: Range; protein: number; fibre: number; iron: number; calcium: number }

/** Returns null when the app must not show a target. */
export function targets(p: Profile): Targets | null {
  if (!p.adult || p.age < 18 || p.condition) return null;
  const rest = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "male" ? 5 : -161);
  const factor = { low: 1.2, light: 1.375, moderate: 1.55, high: 1.725 }[p.activity];
  const need = rest * factor;
  const bmi = p.weightKg / (p.heightCm / 100) ** 2;
  let kcal = need;
  let floor = rest;
  // The low end of the range must also obey the fat loss limit.
  if (p.goal === "lose" && bmi >= 18.5) kcal = floor = Math.max(rest, need - 500);
  if (p.goal === "gain") kcal = need + 250;
  const perKg = p.goal === "health" ? 0.83 : 1.6;
  return {
    kcal: { lo: Math.round(Math.max(floor, kcal - 100)), hi: Math.round(kcal + 100) },
    protein: Math.round(p.weightKg * perKg),
    fibre: 30,
    iron: p.sex === "male" ? 19 : 29,
    calcium: 1000,
  };
}
