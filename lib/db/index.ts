"use client";
import Dexie, { type Table } from "dexie";
import type {
  Expense,
  GoalConfig,
  GymCrossCheck,
  GymSession,
  MealLog,
  Menu,
  Profile,
  Settings,
  UpiConfig,
  UserAccount,
  WeeklyGymSchedule,
} from "@/lib/types";

export class Db extends Dexie {
  meals!: Table<MealLog, string>;
  expenses!: Table<Expense, string>;
  sessions!: Table<GymSession, string>;
  kv!: Table<{ key: string; value: unknown }, string>;
  users!: Table<UserAccount, string>;

  constructor() {
    super("messmacro");
    this.version(1).stores({
      meals: "id, date",
      expenses: "id, date",
      sessions: "id, date",
      kv: "key",
    });
    this.version(2).stores({
      meals: "id, date",
      expenses: "id, date",
      sessions: "id, date",
      kv: "key",
      users: "id, &username, email",
    });
  }
}

export const db = new Db();

export interface Kv {
  profile: Profile;
  menu: Menu;
  menuUpdatedAt: number;
  settings: Settings;
  sample: boolean;
  prices: Record<string, number>;
  pushSecret: string;
  stocked: string[];
  authUserId: string;
  guestMode: boolean;
  goals: GoalConfig;
  upi: UpiConfig;
  dismissedAlerts: string[];
  gymSchedule: WeeklyGymSchedule;
  gymCrossChecks: Record<string, GymCrossCheck>;
  onboardingDone: boolean;
}

export const setKv = <K extends keyof Kv>(key: K, value: Kv[K]) => db.kv.put({ key, value });
export const deleteKv = <K extends keyof Kv>(key: K) => db.kv.delete(key);

export async function allKv(): Promise<Partial<Kv>> {
  return Object.fromEntries((await db.kv.toArray()).map((r) => [r.key, r.value])) as Partial<Kv>;
}

export async function wipe() {
  await Promise.all(db.tables.map((t) => t.clear()));
}

export async function exportAll() {
  const kv = await allKv();
  delete kv.pushSecret;
  return {
    meals: await db.meals.toArray(),
    expenses: await db.expenses.toArray(),
    sessions: await db.sessions.toArray(),
    ...kv,
  };
}
