import { describe, expect, it } from "vitest";
import { DISH, TABLE } from "@/data";
import { DEFAULT_SETTINGS, SAMPLE_PROFILE } from "@/data/sample";
import { computeProgression, rankForXp } from "@/lib/engine/progression";
import type { GymSession, MealLog } from "@/lib/types";

const meal = (date: string, slot: MealLog["slot"], dishId = "paneer-curry", qty = 2): MealLog => ({
  id: `${date}-${slot}`,
  date,
  slot,
  items: [{ dishId, qty }],
  createdAt: Date.now(),
});

describe("progression: Hunter ranks & XP", () => {
  it("maps XP thresholds cleanly from E-Rank through S-Rank", () => {
    expect(rankForXp(0).tier).toBe("E");
    expect(rankForXp(299).tier).toBe("E");
    expect(rankForXp(300).tier).toBe("D");
    expect(rankForXp(750).tier).toBe("C");
    expect(rankForXp(1500).tier).toBe("B");
    expect(rankForXp(3000).tier).toBe("A");
    expect(rankForXp(5000).tier).toBe("S");
    expect(rankForXp(9999).progressPct).toBe(100);
    expect(rankForXp(-50).tier).toBe("E");
  });
});

describe("progression: non-shaming streak & Grace Shields", () => {
  it("protects currentRhythm with a Grace Shield when 1 day is missed in the last week", () => {
    const meals: MealLog[] = [
      meal("2026-12-29", "breakfast"),
      // 2026-12-28 missed -> Grace Shield should hold rhythm!
      meal("2026-12-27", "lunch"),
      meal("2026-12-26", "dinner"),
    ];
    const p = computeProgression({
      today: "2026-12-29",
      meals,
      sessions: [],
      expenses: [],
      profile: SAMPLE_PROFILE,
      settings: DEFAULT_SETTINGS,
      dishes: DISH,
      table: TABLE,
    });
    expect(p.activeDays).toBe(3);
    expect(p.shieldsUsedThisWeek).toBe(1);
    expect(p.shieldsRemaining).toBe(1);
    expect(p.shieldActiveYesterday).toBe(true);
    expect(p.currentRhythm).toBe(3);
  });

  it("never resets activeDays or bestStreak when a longer break happens", () => {
    const meals: MealLog[] = [
      meal("2026-12-29", "breakfast"),
      // 4-day gap exceeds 2 weekly Grace Shields
      meal("2026-12-24", "lunch"),
      meal("2026-12-23", "lunch"),
      meal("2026-12-22", "lunch"),
      meal("2026-12-21", "lunch"),
    ];
    const p = computeProgression({
      today: "2026-12-29",
      meals,
      sessions: [],
      expenses: [],
      profile: SAMPLE_PROFILE,
      settings: DEFAULT_SETTINGS,
      dishes: DISH,
      table: TABLE,
    });
    expect(p.activeDays).toBe(5);
    expect(p.bestStreak).toBe(4);
    expect(p.currentRhythm).toBe(1);
  });
});

describe("progression: ratings, daily quests & achievements", () => {
  it("assigns at most one HIGHEST badge and updates daily quests from real logs", () => {
    const meals: MealLog[] = [
      meal("2026-12-29", "breakfast", "egg-boiled", 4),
      meal("2026-12-29", "lunch", "paneer-curry", 2),
      meal("2026-12-29", "dinner", "dal", 2),
    ];
    const sessions: GymSession[] = [
      { id: "2026-12-29-upper", date: "2026-12-29", type: "upper", status: "done", minutes: 45 },
      { id: "2026-12-27-legs", date: "2026-12-27", type: "legs", status: "done", minutes: 50 },
    ];
    const p = computeProgression({
      today: "2026-12-29",
      meals,
      sessions,
      expenses: [],
      profile: SAMPLE_PROFILE,
      settings: DEFAULT_SETTINGS,
      dishes: DISH,
      table: TABLE,
    });
    expect(p.ratings.length).toBe(4);
    expect(p.ratings.filter((r) => r.isHighest).length).toBe(1);
    expect(p.dailyQuests.find((q) => q.id === "q-meals")?.done).toBe(true);
    expect(p.dailyQuests.find((q) => q.id === "q-gym")?.done).toBe(true);
    expect(p.achievements.find((a) => a.id === "first-log")?.unlocked).toBe(true);
    expect(p.achievements.find((a) => a.id === "full-thali")?.unlocked).toBe(true);
    expect(p.achievements.find((a) => a.id === "iron-habit")?.unlocked).toBe(true);
    expect(p.totalXp).toBeGreaterThan(150);
  });
});
