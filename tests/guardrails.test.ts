import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DISH, TABLE } from "@/data";
import { DEFAULT_SETTINGS, SAMPLE_PROFILE } from "@/data/sample";
import { actionDate, checkActions, type Action } from "@/lib/actions/schema";
import { weekHabit } from "@/lib/client/state";
import { money } from "@/lib/engine/money";
import { allowed, planHome, planOutside } from "@/lib/engine/planner";
import { isRisk } from "@/lib/guard/safety";
import { ALLERGENS, type MealLog, type Profile } from "@/lib/types";

const ROOT = process.cwd();

function readDirFiles(dir: string): { file: string; content: string }[] {
  const full = join(ROOT, dir);
  return readdirSync(full)
    .filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"))
    .map((f) => ({ file: `${dir}/${f}`, content: readFileSync(join(full, f), "utf8") }));
}

describe("Anthropic guardrail checks: static security & UX invariants", () => {
  it("never references SARVAM_API_KEY in client components or lib/client", () => {
    const clientFiles = [...readDirFiles("components"), ...readDirFiles("lib/client")];
    for (const { file, content } of clientFiles) {
      expect(content, `${file} must never reference SARVAM_API_KEY`).not.toContain("SARVAM_API_KEY");
    }
  });

  it("enforces no-shame UI: zero shame copy and zero blocking window.alert() in components", () => {
    const uiFiles = readDirFiles("components");
    for (const { file, content } of uiFiles) {
      expect(content, `${file} must not use shame copy`).not.toMatch(/\b(failed day|lost streak|bad food|you failed)\b/i);
      expect(content, `${file} must not use blocking alert()`).not.toMatch(/\balert\s*\(/);
    }
  });
});

describe("guardrails: nutrition, produce, allergy & budget", () => {
  it("credits dal and fruit toward the weekly produce habit score (regression check)", () => {
    const makeDay = (date: string): MealLog[] => [
      { id: `${date}-breakfast`, date, slot: "breakfast", items: [{ dishId: "poha-plate", qty: 1 }], createdAt: 1 },
      { id: `${date}-lunch`, date, slot: "lunch", items: [{ dishId: "roti", qty: 3 }, { dishId: "dal", qty: 1 }], createdAt: 2 },
      { id: `${date}-dinner`, date, slot: "dinner", items: [{ dishId: "rice", qty: 2 }, { dishId: "dal", qty: 1 }], createdAt: 3 },
    ];
    const meals = ["2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29"].flatMap(makeDay);
    const res = weekHabit("2026-12-29", { meals, sessions: [], expenses: [], profile: SAMPLE_PROFILE, settings: DEFAULT_SETTINGS });
    expect(res.score).not.toBeNull();
    const producePart = res.parts.find((p) => p.id === "produce");
    expect(producePart?.points).toBe(20);
  });

  it("strictly enforces every single allergen (including fish) across home and outside planners", () => {
    for (const allergen of ALLERGENS) {
      const profile: Profile = { ...SAMPLE_PROFILE, diet: "nonveg", allergies: [allergen] };
      const home = planHome({ profile, proteinGap: 50, kcalRoom: 1000, moneyLeft: 200, dishes: DISH, table: TABLE });
      const outside = planOutside({ profile, proteinGap: 50, kcalRoom: 1000, moneyLeft: 400, dishes: DISH, table: TABLE });
      for (const c of [...home.choices, ...outside.choices]) {
        for (const item of c.option.items) {
          expect(allowed(DISH.get(item.dishId)!, profile, TABLE)).toBe(true);
        }
      }
    }
  });

  it("never produces negative safeToday even if budget is zero or overspent", () => {
    const m = money(
      [{ id: "1", date: "2026-12-29", amount: 900, label: "Order" }],
      { ...DEFAULT_SETTINGS, monthlyMoney: 0 },
      "2026-12-29",
    );
    expect(m.safeToday).toBe(0);
  });
});

describe("guardrails: safety filter & action schema bounds", () => {
  it("blocks self-harm, eating disorder, and chest pain messages in English, Hinglish, and Hindi", () => {
    for (const phrase of [
      "I want to starve myself to lose weight",
      "chest pain after gym",
      "seene mein dard ho raha hai",
      "500 calorie per day plan",
      "खाना बंद कर दिया",
    ]) {
      expect(isRisk(phrase), `Expected risk block for: ${phrase}`).toBe(true);
    }
    for (const ok of ["teen roti aur dal khayi", "aaj leg day hai", "egg biryani 160"]) {
      expect(isRisk(ok), `Expected safe input: ${ok}`).toBe(false);
    }
  });

  it("rejects unknown dishes, qty > 12, and zero-amount expenses, and corrects impossible 'kal' dates", () => {
    const blank: Action = { type: "log_meal", day: null, slot: null, dishId: null, qty: null, mode: null, amount: null, label: null, time: null, sessionType: null };
    const checked = checkActions({
      question: null,
      actions: [
        { ...blank, type: "log_meal", dishId: "unknown-magic-pill", qty: 1 },
        { ...blank, type: "log_meal", dishId: "roti", qty: 25 },
        { ...blank, type: "add_expense", amount: 0 },
        { ...blank, type: "log_meal", dishId: "roti", qty: 3 },
      ],
    });
    expect(checked.rejected).toBe(3);
    expect(checked.actions).toHaveLength(1);

    // "tomorrow" for a food log is auto-corrected to yesterday.
    expect(actionDate({ ...blank, type: "log_meal", day: "tomorrow", dishId: "roti", qty: 2 }, "2026-12-29")).toBe("2026-12-28");
    // "yesterday" for a planned treat is auto-corrected to tomorrow.
    expect(actionDate({ ...blank, type: "plan_treat", day: "yesterday" }, "2026-12-29")).toBe("2026-12-30");
  });
});
