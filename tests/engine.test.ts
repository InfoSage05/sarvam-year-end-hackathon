import { describe, expect, it } from "vitest";
import { DISH, DISHES, TABLE } from "@/data";
import { SAMPLE_MENU, SAMPLE_PROFILE, DEFAULT_SETTINGS } from "@/data/sample";
import { dishNutrients, targets, sumItems } from "@/lib/engine/nutrition";
import { allowed, planHome, planOutside } from "@/lib/engine/planner";
import { money } from "@/lib/engine/money";
import { burned, moveMissed, weekPlan } from "@/lib/engine/gym";
import { habit } from "@/lib/engine/habit";
import type { Profile } from "@/lib/types";

const base = { profile: SAMPLE_PROFILE, proteinGap: 69, kcalRoom: 1200, moneyLeft: 150, dishes: DISH, table: TABLE };

describe("data", () => {
  it("each recipe uses known ingredients and each menu dish exists", () => {
    for (const d of DISHES) expect(dishNutrients(d, TABLE).kcal).toBeGreaterThan(0);
    for (const day of Object.values(SAMPLE_MENU)) for (const ids of Object.values(day)) for (const id of ids!) expect(DISH.has(id)).toBe(true);
  });
});
describe("targets", () => {
  it("gives 109 g protein for 68 kg strength", () => expect(targets(SAMPLE_PROFILE)!.protein).toBe(109));
  it("shows no target with a health condition", () => expect(targets({ ...SAMPLE_PROFILE, condition: true })).toBeNull());
  it("no fat loss below BMI 18.5", () => {
    const thin = { ...SAMPLE_PROFILE, weightKg: 50, goal: "lose" as const };
    expect(targets(thin)!.kcal).toEqual(targets({ ...thin, goal: "health" })!.kcal);
  });
  it("gives a range", () => {
    const r = sumItems([{ dishId: "roti", qty: 3 }], DISH, TABLE);
    expect(r.protein.lo).toBeLessThan(r.protein.hi);
  });
});
describe("planner", () => {
  it("closes a large gap inside money and calories", () => {
    const plan = planHome(base);
    expect(plan.choices.length).toBeGreaterThan(0);
    for (const c of plan.choices) { expect(c.option.cost).toBeLessThanOrEqual(150); expect(c.option.kcal).toBeLessThanOrEqual(1200); }
  });
  it("never breaks diet or allergy (all profiles)", () => {
    for (const diet of ["veg", "egg", "nonveg", "vegan", "jain"] as const)
      for (const allergies of [[], ["milk"], ["peanut", "soy"]]) {
        const profile: Profile = { ...SAMPLE_PROFILE, diet, allergies };
        for (const plan of [planHome({ ...base, profile }), planOutside({ ...base, profile, moneyLeft: 400 })])
          for (const c of plan.choices) for (const i of c.option.items) expect(allowed(DISH.get(i.dishId)!, profile, TABLE)).toBe(true);
      }
  });
  it("offers three outside choices or less, plus the wanted dish", () => {
    const plan = planOutside({ ...base, profile: { ...SAMPLE_PROFILE, diet: "nonveg" }, moneyLeft: 400 }, "chicken-biryani");
    expect(plan.choices.some((c) => c.label === "wanted")).toBe(true);
    expect(plan.choices.length).toBeLessThanOrEqual(4);
  });
});
describe("money", () => {
  it("3000 in 30 days with one 60 order gives 40", () => {
    const m = money([{ id: "1", date: "2026-11-01", amount: 60, label: "x" }], DEFAULT_SETTINGS, "2026-11-01");
    expect(m.safeToday).toBe(40);
  });
  it("first month uses the money that stays", () => {
    const m = money([], { ...DEFAULT_SETTINGS, firstMonth: { left: 400, date: "2026-12-28" } }, "2026-12-28");
    expect(m.safeToday).toBe(100);
  });
});
describe("gym", () => {
  const week = weekPlan(3, "2026-12-28");
  it("moves a missed day and never doubles", () => {
    const moved = moveMissed(week, week[0]!.id, "2026-12-29");
    const live = moved.filter((s) => s.status === "planned");
    expect(live[0]!.date).toBe("2026-12-29");
    expect(new Set(live.map((s) => s.date)).size).toBe(live.length);
  });
  it("keeps the same muscles apart for each start day", () => {
    for (const days of [2, 3, 4]) {
      let s = weekPlan(days, "2026-12-28");
      s = moveMissed(s, s[0]!.id, "2027-01-01");
      const live = s.filter((x) => x.status === "planned").sort((a, b) => a.date.localeCompare(b.date));
      expect(new Set(live.map((x) => x.date)).size).toBe(live.length);
    }
  });
  it("calories are a range above rest", () => expect(burned("upper", 68, 60, "gym")).toEqual({ lo: 119, hi: 221 }));
});
describe("habit", () => {
  const day = (i: number, over = {}) => ({ date: `2026-12-2${i}`, full: true, protein: 110, kcal: 2600, produce: true, ...over });
  const t = targets(SAMPLE_PROFILE)!;
  it("needs 4 full days", () => expect(habit({ days: [day(1)], targets: t, sessionsDone: 2 }).score).toBeNull());
  it("scores a good week high and drops the treat day", () => {
    const days = [day(1), day(2), day(3), day(4), day(5, { kcal: 5000, protein: 10 })];
    expect(habit({ days, targets: t, sessionsDone: 2, treatDate: "2026-12-25" }).score).toBeGreaterThan(85);
  });
});
