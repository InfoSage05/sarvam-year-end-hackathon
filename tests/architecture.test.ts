import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { DISH, TABLE } from "@/data";
import { registerUser, updateAccountIdentity } from "@/lib/client/auth";
import { db } from "@/lib/db";
import { resolveFuelPlan } from "@/lib/engine/fuelWorkout";
import { buildWrappedStats } from "@/lib/engine/wrapped";
import type { Settings } from "@/lib/types";

const BASE_SETTINGS: Settings = {
  lang: "en",
  monthlyMoney: 3000,
  gymDays: 4,
  gymTime: "18:00",
  nightTime: "21:30",
  place: "gym",
};

describe("Deepened engine modules & identity sync", () => {
  beforeEach(async () => {
    await db.users.clear();
    await db.kv.clear();
  });

  it("resolveFuelPlan returns low, moderate, and high tiers cleanly", () => {
    const low = resolveFuelPlan(200, 10, 110, 0, { label: "Push Day" });
    expect(low.tier).toBe("low");
    expect(low.setAdjust(4)).toBe(3);

    const mod = resolveFuelPlan(950, 45, 110, 2, { label: "Push Day" });
    expect(mod.tier).toBe("moderate");
    expect(mod.setAdjust(4)).toBe(4);

    const high = resolveFuelPlan(1600, 80, 110, 3, { label: "Push Day" });
    expect(high.tier).toBe("high");
    expect(high.setAdjust(4)).toBe(5);
  });

  it("buildWrappedStats handles empty logs without NaN and computes weekly/monthly windows", () => {
    const empty = buildWrappedStats(
      {
        today: "2027-01-02",
        meals: [],
        sessions: [],
        expenses: [],
        settings: BASE_SETTINGS,
        dishes: DISH,
        table: TABLE,
      },
      "weekly",
    );
    expect(empty.totalProtein).toBe(0);
    expect(empty.avgProtein).toBe(0);
    expect(empty.archetype.title).toBe("The Rising Arc");

    const active = buildWrappedStats(
      {
        today: "2027-01-02",
        meals: [
          { id: "m1", date: "2027-01-02", slot: "lunch", items: [{ dishId: "boiled_egg", qty: 4 }], skipped: false, createdAt: 1 },
          { id: "m2", date: "2026-12-10", slot: "lunch", items: [{ dishId: "boiled_egg", qty: 4 }], skipped: false, createdAt: 1 },
        ],
        sessions: [{ id: "s1", date: "2027-01-02", type: "upper", status: "done", minutes: 50 }],
        expenses: [{ id: "e1", date: "2027-01-02", amount: 120, label: "Eggs" }],
        settings: BASE_SETTINGS,
        dishes: DISH,
        table: TABLE,
      },
      "weekly",
    );
    expect(active.mealsLogged).toBe(1);
    expect(active.gymDone).toBe(1);
    expect(active.totalSpent).toBe(120);
    expect(active.totalBurned).toBeGreaterThan(0);
  });

  it("updateAccountIdentity syncs username and blocks duplicates", async () => {
    await registerUser({ username: "alice", email: "", displayName: "Alice", password: "password123", rememberMe: true });
    await registerUser({ username: "bob", email: "", displayName: "Bob", password: "password123", rememberMe: true });

    const dup = await updateAccountIdentity({ username: "alice" });
    expect(dup.ok).toBe(false);

    const ok = await updateAccountIdentity({ username: "bobby_fit", displayName: "Bob Fit" });
    expect(ok.ok).toBe(true);
    expect(ok.user?.username).toBe("bobby_fit");
    expect(ok.user?.displayName).toBe("Bob Fit");
  });
});
