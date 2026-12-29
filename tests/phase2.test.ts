import { describe, expect, it } from "vitest";
import { POST as chatPost } from "@/app/api/chat/route";
import { DEFAULT_SETTINGS, SAMPLE_PROFILE } from "@/data/sample";
import { generateSalt, hashPassword, normalizeUsername, timingSafeEqual, verifyPassword } from "@/lib/client/auth";
import { buildUpiUri, createDemoUpiPayment, normalizeRupees, providerLabel } from "@/lib/client/upi";
import {
  buildTargetNotifications,
  DEFAULT_GOALS,
  evaluateGoals,
  isEndOfMonth,
  isEndOfWeek,
  sanitizeGoals,
} from "@/lib/engine/goals";
import type { Expense, GymSession, MealLog } from "@/lib/types";

describe("Phase 2: salted SHA-256 local auth", () => {
  it("hashes and verifies passwords with unique salts and rejects wrong passwords", async () => {
    const salt1 = generateSalt();
    const salt2 = generateSalt();
    expect(salt1).not.toBe(salt2);
    expect(salt1).toHaveLength(32);

    const hash = await hashPassword("Hostel@2026", salt1);
    expect(hash).toHaveLength(64);
    expect(await verifyPassword("Hostel@2026", salt1, hash)).toBe(true);
    expect(await verifyPassword("WrongPass", salt1, hash)).toBe(false);
    expect(timingSafeEqual(hash, hash)).toBe(true);
    expect(timingSafeEqual(hash, "0".repeat(64))).toBe(false);
  });

  it("normalizes usernames safely", () => {
    expect(normalizeUsername("  Ayushman_05! ")).toBe("ayushman_05");
  });
});

describe("Phase 2: weekly & monthly goals and target notifications", () => {
  it("detects end-of-week (Sunday) and end-of-month including leap years", () => {
    expect(isEndOfWeek("2026-12-27")).toBe(true); // Sunday
    expect(isEndOfWeek("2026-12-28")).toBe(false); // Monday
    expect(isEndOfMonth("2026-12-30")).toBe(true);
    expect(isEndOfMonth("2026-12-31")).toBe(true);
    expect(isEndOfMonth("2026-12-15")).toBe(false);
    expect(isEndOfMonth("2028-02-28")).toBe(true); // Leap year Feb (29 days)
    expect(isEndOfMonth("2028-02-29")).toBe(true);
    expect(isEndOfMonth("2028-02-27")).toBe(false);
  });

  it("evaluates weekly and monthly gym, protein, and spend goals accurately", () => {
    const meals: MealLog[] = [
      { id: "2026-12-29-lunch", date: "2026-12-29", slot: "lunch", items: [{ dishId: "paneer", qty: 3 }, { dishId: "dal", qty: 2 }], createdAt: 1 },
      { id: "2026-12-29-dinner", date: "2026-12-29", slot: "dinner", items: [{ dishId: "paneer", qty: 3 }, { dishId: "roti", qty: 4 }], createdAt: 2 },
    ];
    const sessions: GymSession[] = [
      { id: "s1", date: "2026-12-28", type: "upper", status: "done", minutes: 45 },
      { id: "s2", date: "2026-12-29", type: "legs", status: "done", minutes: 50 },
      { id: "s3", date: "2026-12-05", type: "full", status: "done", minutes: 40 },
    ];
    const expenses: Expense[] = [
      { id: "e1", date: "2026-12-29", amount: 180, label: "Food" },
      { id: "e2", date: "2026-12-04", amount: 300, label: "Groceries" },
    ];
    const goals = sanitizeGoals(DEFAULT_GOALS, DEFAULT_SETTINGS);
    const res = evaluateGoals({ today: "2026-12-29", goals, meals, sessions, expenses, profile: SAMPLE_PROFILE });
    expect(res.weekly.gymDone).toBe(2);
    expect(res.monthly.gymDone).toBe(3);
    expect(res.weekly.spent).toBe(180);
    expect(res.monthly.spent).toBe(480);
    expect(res.weekly.proteinDays).toBeGreaterThanOrEqual(1);
  });

  it("emits missed-daily, end-of-week, and end-of-month notifications cleanly", () => {
    const goals = sanitizeGoals(DEFAULT_GOALS, DEFAULT_SETTINGS);
    const alerts = buildTargetNotifications({
      today: "2026-12-27", // Sunday
      hour: 20,
      goals,
      meals: [],
      sessions: [{ id: "p1", date: "2026-12-27", type: "upper", status: "planned" }],
      expenses: [{ id: "e1", date: "2026-12-27", amount: 500, label: "Order" }],
      profile: SAMPLE_PROFILE,
      safeToday: 200,
      spentToday: 500,
    });
    const ids = alerts.map((a) => a.id);
    expect(ids).toContain("missed-protein-2026-12-27");
    expect(ids).toContain("missed-gym-2026-12-27");
    expect(ids).toContain("over-budget-2026-12-27");
    expect(ids).toContain("weekly-review-2026-12-27");

    const monthEndAlerts = buildTargetNotifications({
      today: "2026-12-31",
      hour: 10,
      goals,
      meals: [],
      sessions: [],
      expenses: [],
      profile: SAMPLE_PROFILE,
    });
    expect(monthEndAlerts.map((a) => a.id)).toContain("monthly-review-2026-12");
  });
});

describe("Phase 2: PhonePe / GPay UPI helper", () => {
  it("builds valid PhonePe, GPay, and generic UPI deep links with paise rounding", () => {
    expect(normalizeRupees(140.456)).toBe(140.46);
    expect(normalizeRupees(-50)).toBe(0);
    expect(providerLabel("phonepe")).toBe("PhonePe");
    expect(providerLabel("gpay")).toBe("Google Pay");

    const phonepeUri = buildUpiUri({ vpa: "canteen@ybl", merchantName: "Hostel Canteen", amount: 140, provider: "phonepe" });
    expect(phonepeUri.startsWith("phonepe://pay?")).toBe(true);
    expect(phonepeUri).toContain("pa=canteen%40ybl");
    expect(phonepeUri).toContain("am=140.00");
    expect(phonepeUri).toContain("cu=INR");

    const gpayUri = buildUpiUri({ vpa: "roll@okaxis", merchantName: "Roll Corner", amount: 90, provider: "gpay" });
    expect(gpayUri.startsWith("tez://upi/pay?")).toBe(true);

    const demo = createDemoUpiPayment("gpay");
    expect(demo.provider).toBe("gpay");
    expect(demo.amount).toBeGreaterThan(0);
  });
});

describe("Phase 2: /api/chat route validation, safety shield, and offline fallback", () => {
  it("rejects invalid empty payload with HTTP 400", async () => {
    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "   " }),
    });
    const res = await chatPost(req);
    expect(res.status).toBe(400);
  });

  it("blocks risk phrases immediately with safety shield", async () => {
    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "I have chest pain after gym" }),
    });
    const res = await chatPost(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { safe: boolean; source: string };
    expect(data.safe).toBe(false);
    expect(data.source).toBe("safety");
  });

  it("returns helpful offline fallback when SARVAM_API_KEY is unset", async () => {
    const prevKey = process.env.SARVAM_API_KEY;
    delete process.env.SARVAM_API_KEY;
    try {
      const req = new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: "How do PhonePe UPI bills work?", context: { safeToday: 250 } }),
      });
      const res = await chatPost(req);
      expect(res.status).toBe(200);
      const data = (await res.json()) as { safe: boolean; source: string; reply: string };
      expect(data.safe).toBe(true);
      expect(data.source).toBe("offline");
      expect(data.reply).toContain("₹250");
    } finally {
      if (prevKey) process.env.SARVAM_API_KEY = prevKey;
    }
  });
});
