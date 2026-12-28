"use client";
import { db, setKv, wipe } from "@/lib/db";
import { SAMPLE_MENU, SAMPLE_PROFILE, DEFAULT_SETTINGS } from "@/data/sample";
import { addDays, isoDate } from "@/lib/date";
import { weekPlan } from "@/lib/engine/gym";
import { mealId, menuItems } from "./state";
import type { GymSession } from "@/lib/types";

/** All dates are relative to today, so each day has a meal and a session. */
export async function loadSample() {
  // One transaction: the app sees no half-loaded sample, so it does not plan extra sessions.
  await db.transaction("rw", db.tables, fill);
}

async function fill() {
  await wipe();
  const today = isoDate();
  await setKv("sample", true);
  await setKv("profile", SAMPLE_PROFILE);
  await setKv("menu", SAMPLE_MENU);
  await setKv("settings", { ...DEFAULT_SETTINGS, firstMonth: { left: 1800, date: addDays(today, -3) } });
  for (let i = 1; i <= 5; i++) {
    const date = addDays(today, -i);
    for (const slot of ["breakfast", "lunch", "dinner"] as const) await db.meals.put({ id: mealId(date, slot), date, slot, items: menuItems(SAMPLE_MENU, date, slot, []), createdAt: Date.now() - i * 1000 });
  }
  await db.expenses.bulkPut([{ id: "s1", date: addDays(today, -2), amount: 140, label: "Order" }, { id: "s2", date: addDays(today, -1), amount: 30, label: "Fruit" }]);
  const types = ["upper", "legs", "full"] as const;
  const fixed: GymSession[] = [
    { id: "d-3", date: addDays(today, -3), type: types[0], status: "done", minutes: 45 },
    { id: "d0", date: today, type: types[1], status: "planned" },
    { id: "d2", date: addDays(today, 2), type: types[2], status: "planned" },
  ];
  const taken = new Set(fixed.map((s) => s.date));
  await db.sessions.bulkPut([...fixed, ...weekPlan(3, addDays(today, 7)).filter((s) => !taken.has(s.date))]);
}
