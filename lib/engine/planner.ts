import type { Dish, Ingredient, LogItem, Profile } from "@/lib/types";
import { dishNutrients } from "./nutrition";

export interface Option { items: LogItem[]; cost: number; protein: number; kcal: number; fibre: number }
export interface Plan { gap: number; choices: { label: "cheapest" | "protein" | "fibre" | "wanted" | "nearest"; option: Option }[] }

export interface PlanInput {
  profile: Profile;
  proteinGap: number;
  kcalRoom: number;
  moneyLeft: number;
  dishes: Map<string, Dish>;
  table: Map<string, Ingredient>;
  /** Foods that the user already has, so no pack price applies. */
  stocked?: Set<string>;
  prices?: Record<string, number>;
}

const rank = { none: 0, kettle: 1, stove: 2 };

export function allowed(dish: Dish, p: Profile, table: Map<string, Ingredient>): boolean {
  if (p.blocked.includes(dish.id)) return false;
  return dish.ingredients.every(([id]) => {
    const i = table.get(id);
    if (!i) return false;
    if (i.allergens.some((a) => p.allergies.includes(a))) return false;
    if (p.diet === "nonveg") return true;
    if (i.diet === "meat") return false;
    if (p.diet === "egg") return true;
    if (i.diet === "egg") return false;
    if (p.diet === "vegan") return i.diet === "vegan";
    if (p.diet === "jain") return i.jain;
    return true;
  });
}

/** A shop sells a full portion, also when the user eats a part of it. */
const bought = (d: Dish, qty: number) => (d.kind === "outside" ? Math.ceil(qty) : qty);

function option(items: LogItem[], input: PlanInput): Option {
  const o: Option = { items, cost: 0, protein: 0, kcal: 0, fibre: 0 };
  for (const it of items) {
    const d = input.dishes.get(it.dishId)!;
    const n = dishNutrients(d, input.table);
    o.cost += (input.prices?.[d.id] ?? d.price ?? 0) * bought(d, it.qty);
    o.protein += n.protein * it.qty;
    o.kcal += n.kcal * it.qty;
    o.fibre += n.fibre * it.qty;
  }
  return o;
}

/** Money that the user must pay now: a pack can cost more than the portion. */
function payNow(o: Option, input: PlanInput): number {
  return o.items.reduce((sum, it) => {
    const d = input.dishes.get(it.dishId)!;
    const portion = (input.prices?.[d.id] ?? d.price ?? 0) * bought(d, it.qty);
    return sum + (d.packPrice && !input.stocked?.has(d.id) ? Math.max(d.packPrice, portion) : portion);
  }, 0);
}

function combos(ids: { id: string; max: number }[], maxFoods: number): LogItem[][] {
  const out: LogItem[][] = [];
  const walk = (start: number, current: LogItem[]) => {
    if (current.length) out.push([...current]);
    if (current.length === maxFoods) return;
    for (let i = start; i < ids.length; i++) {
      for (let qty = 1; qty <= ids[i]!.max; qty++) {
        current.push({ dishId: ids[i]!.id, qty });
        walk(i + 1, current);
        current.pop();
      }
    }
  };
  walk(0, []);
  return out;
}

const fits = (o: Option, input: PlanInput) => o.kcal <= input.kcalRoom && payNow(o, input) <= input.moneyLeft;
const key = (o: Option) => o.items.map((i) => `${i.dishId}x${i.qty}`).join(",");

/** `group` says when two options are the same choice. Outside, it is the dish. */
function pick(options: Option[], gap: number, group: (o: Option) => string = key): Plan["choices"] {
  if (!options.length) return [];
  const reachable = Math.min(gap, Math.max(...options.map((o) => o.protein)));
  const good = options.filter((o) => o.protein >= 0.8 * reachable);
  const out: Plan["choices"] = [];
  const seen = new Set<string>();
  // The best option that is not the same as a choice before it.
  const push = (label: Plan["choices"][number]["label"], sorted: Option[]) => {
    const o = sorted.find((x) => !seen.has(group(x)));
    if (o) { seen.add(group(o)); out.push({ label, option: o }); }
  };
  const protein = [...options].sort((a, b) => Math.min(b.protein, gap) - Math.min(a.protein, gap) || a.cost - b.cost);
  if (reachable >= gap * 0.8) {
    push("cheapest", [...good].sort((a, b) => a.cost - b.cost || b.protein - a.protein));
    push("protein", protein);
    push("fibre", [...good].sort((a, b) => b.fibre - a.fibre || a.cost - b.cost));
  } else push("nearest", protein);
  return out;
}

/** Cheap additions for the room or the canteen. */
export function planHome(input: PlanInput): Plan {
  if (input.proteinGap <= 5) return { gap: Math.max(0, input.proteinGap), choices: [] };
  const usable = [...input.dishes.values()].filter(
    (d) => (d.kind === "addon" || d.kind === "fruit") && allowed(d, input.profile, input.table) && rank[d.needs ?? "none"] <= rank[input.profile.equipment],
  );
  const ids = usable.map((d) => ({ id: d.id, max: d.id === "egg-boiled" ? 4 : d.id === "soya" ? 1 : 2 }));
  const options = combos(ids, 4).map((c) => option(c, input)).filter((o) => fits(o, input));
  return { gap: input.proteinGap, choices: pick(options, input.proteinGap) };
}

/** Dish choices for a meal outside. `wanted` keeps the dish that the user asked for. */
export function planOutside(input: PlanInput, wanted?: string): Plan {
  const outside = [...input.dishes.values()].filter((d) => d.kind === "outside" && allowed(d, input.profile, input.table));
  const extras = [...input.dishes.values()].filter((d) => ["curd", "egg-boiled", "banana", "roasted-chana"].includes(d.id) && allowed(d, input.profile, input.table));
  const build = (base: Dish) => {
    const single = [{ dishId: base.id, qty: base.usualQty }];
    const variants: LogItem[][] = [single];
    extras.forEach((e, i) => {
      variants.push([...single, { dishId: e.id, qty: 1 }]);
      extras.slice(i + 1).forEach((f) => variants.push([...single, { dishId: e.id, qty: 1 }, { dishId: f.id, qty: 1 }]));
    });
    return variants.map((v) => option(v, input)).filter((o) => fits(o, input));
  };
  const all = outside.flatMap(build);
  const choices = pick(all, Math.max(input.proteinGap, 1), (o) => o.items[0]!.dishId);
  if (wanted) {
    const base = input.dishes.get(wanted);
    if (base && allowed(base, input.profile, input.table)) {
      let best = build(base).sort((a, b) => b.protein - a.protein)[0];
      // A smaller portion when the full dish does not fit.
      if (!best) {
        const half = option([{ dishId: base.id, qty: base.usualQty / 2 }], input);
        if (fits(half, input)) best = half;
      }
      if (best) {
        const same = choices.findIndex((c) => c.option.items[0]!.dishId === base.id);
        if (same >= 0) choices.splice(same, 1);
        choices.push({ label: "wanted", option: best });
      }
    }
  }
  return { gap: input.proteinGap, choices };
}
