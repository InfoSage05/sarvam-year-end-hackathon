"use client";
import { DISH } from "@/data";
import { db, setKv, allKv } from "@/lib/db";
import { addDays, isoDate } from "@/lib/date";
import { moveMissed, newSessionId } from "@/lib/engine/gym";
import { mealId, menuItems, currentSlot, usualQty } from "@/lib/client/state";
import { DEFAULT_SETTINGS } from "@/data/sample";
import type { GymSession, LogItem, Slot } from "@/lib/types";
import { actionDate, type Action } from "./schema";

export interface Applied { lines: string[]; ask?: "suggest" | "summary"; undo: () => Promise<void> }

const TABLES = ["meals", "expenses", "sessions", "kv"] as const;
type Row = Record<string, unknown>;

async function snapshot(): Promise<Map<string, Row>[]> {
  return Promise.all(TABLES.map(async (name) => {
    const key = name === "kv" ? "key" : "id";
    return new Map(((await db.table(name).toArray()) as Row[]).map((r) => [r[key] as string, r]));
  }));
}

/**
 * Code saves the actions in one transaction.
 * Undo restores only the rows that these actions changed, so later taps stay.
 */
export async function applyActions(actions: Action[], now = new Date()): Promise<Applied> {
  const { before, after, lines, ask } = await db.transaction("rw", db.tables, async () => {
    const before = await snapshot();
    const result = await save(actions, now);
    return { before, after: await snapshot(), ...result };
  });
  return {
    lines, ask,
    undo: async () => {
      await db.transaction("rw", db.tables, async () => {
        for (const [i, name] of TABLES.entries()) {
          const old = before[i]!, next = after[i]!;
          for (const id of new Set([...old.keys(), ...next.keys()])) {
            const row = old.get(id);
            if (JSON.stringify(row) === JSON.stringify(next.get(id))) continue;
            if (row) await db.table(name).put(row);
            else await db.table(name).delete(id);
          }
        }
      });
    },
  };
}

async function save(actions: Action[], now: Date): Promise<Pick<Applied, "lines" | "ask">> {
  const today = isoDate(now);
  const lines: string[] = [];
  let ask: Applied["ask"];
  const order = actions.filter((a) => a.type === "log_order");

  for (const a of actions) {
    const date = actionDate(a, today);
    const slot: Slot = a.slot ?? currentSlot(now);
    const kv = await allKv();
    const meals = await db.meals.toArray();
    const existing = meals.find((m) => m.id === mealId(date, slot));
    if (a.type === "log_meal" || a.type === "change_portion") {
      // A portion change starts from the menu. A log of food starts from what is saved only.
      const items: LogItem[] = existing ? existing.items : a.type === "change_portion" ? menuItems(kv.menu, date, slot, meals) : [];
      const found = items.find((i) => i.dishId === a.dishId);
      const old = found?.qty ?? 0;
      const qty = a.mode === "remove" ? 0 : a.mode === "add" ? old + (a.qty ?? 1) : (a.qty ?? (old || usualQty(a.dishId!, meals)));
      const next = found ? items.map((i) => (i === found ? { ...i, qty } : i)) : [...items, { dishId: a.dishId!, qty }];
      await db.meals.put({ id: mealId(date, slot), date, slot, items: next.filter((i) => i.qty > 0), outside: existing?.outside, createdAt: now.getTime() });
      lines.push(`${DISH.get(a.dishId!)!.name}: ${qty} (${slot}, ${date})`);
    } else if (a.type === "skip_meal") {
      await db.meals.put({ id: mealId(date, slot), date, slot, items: [], skipped: true, createdAt: now.getTime() });
      lines.push(`Skipped ${slot} (${date})`);
    } else if (a.type === "add_expense") {
      await db.expenses.put({ id: crypto.randomUUID(), date, amount: a.amount!, label: a.label ?? (order.length ? "Order" : "Purchase") });
      lines.push(`₹${a.amount} (${date})`);
    } else if (a.type === "plan_treat") {
      await setKv("settings", { ...(kv.settings ?? DEFAULT_SETTINGS), treatDate: date });
      lines.push(`Treat day: ${date}`);
    } else if (a.type === "set_reminder") {
      if (!a.time) { lines.push("Tell me the time for the reminder."); continue; }
      const s = kv.settings ?? DEFAULT_SETTINGS;
      const night = /night|sleep|summary/i.test(a.label ?? "");
      await setKv("settings", night ? { ...s, nightTime: a.time } : { ...s, gymTime: a.time });
      lines.push(`${night ? "Night" : "Gym"} reminder: ${a.time}`);
    } else if (["start_session", "finish_session", "skip_session", "move_session"].includes(a.type)) {
      lines.push(await gym(a, date, today, now));
    } else if (a.type === "suggest_food") ask = "suggest";
    else if (a.type === "show_summary") ask = "summary";
    else if (a.type === "out_of_scope") lines.push("I can help with food, money and gym only.");
  }

  // An order replaces the menu meal that was expected. It adds to a meal that is saved already.
  for (const a of order) {
    const date = actionDate(a, today);
    const slot = a.slot ?? currentSlot(now);
    const old = await db.meals.get(mealId(date, slot));
    const items = [...(old?.items ?? [])];
    if (a.dishId) {
      const qty = a.qty || 1;
      const i = items.findIndex((x) => x.dishId === a.dishId);
      if (i >= 0) items[i] = { ...items[i]!, qty: items[i]!.qty + qty };
      else items.push({ dishId: a.dishId, qty });
      lines.push(`Order: ${DISH.get(a.dishId)!.name} × ${qty} (${slot}, ${date})`);
    } else lines.push(`"${a.label}" is not in the food table. Its calories are not counted.`);
    await db.meals.put({ id: mealId(date, slot), date, slot, items, outside: true, createdAt: now.getTime() });
  }

  return { lines, ask };
}

async function gym(a: Action, date: string, today: string, now: Date): Promise<string> {
  const sessions = await db.sessions.toArray();
  const open = sessions.filter((s) => s.status === "planned").sort((x, y) => x.date.localeCompare(y.date));
  const doneOn = (d: string) => sessions.some((s) => s.status === "done" && s.date === d);
  const create = (d: string, type: GymSession["type"]): GymSession => ({ id: newSessionId(sessions, d, type), date: d, type, status: "planned" });

  if (a.type === "start_session" || a.type === "finish_session") {
    const on = a.type === "start_session" ? today : date;
    if (doneOn(on)) return `A session is already saved for ${on}.`;
    const s = open.find((x) => x.date === on) ?? create(on, a.sessionType ?? "full");
    if (a.type === "start_session") {
      await db.sessions.put({ ...s, startedAt: now.getTime() });
      return `Started: ${s.type}`;
    }
    const timer = s.startedAt && on === today ? Math.min(90, Math.max(1, Math.round((now.getTime() - s.startedAt) / 60000))) : 45;
    await db.sessions.put({ ...s, status: "done", minutes: a.qty || timer });
    return `Finished: ${s.type} (${on})`;
  }

  if (a.type === "skip_session") {
    const s = open.find((x) => x.date === date);
    if (!s) return `No session is planned on ${date}.`;
    await db.sessions.bulkPut(moveMissed(sessions, s.id, today));
    const moved = await db.sessions.get(s.id);
    return moved?.status === "skipped" ? "No room this week. The session is removed." : `Session moved to ${moved?.date}`;
  }

  // "Put leg day tomorrow": the next planned session of that type, or a new one. One session on one day.
  if (doneOn(date)) return `A session is already saved for ${date}.`;
  const wanted = (x: GymSession) => !a.sessionType || x.type === a.sessionType;
  const s = open.find((x) => x.date >= today && wanted(x)) ?? [...open].reverse().find((x) => x.date >= addDays(today, -7) && wanted(x));
  const onDay = open.find((x) => x.date === date);
  const type = a.sessionType ?? s?.type ?? onDay?.type ?? "full";
  if (onDay && onDay.id !== s?.id) {
    if (s && s.date >= today) {
      await db.sessions.bulkPut([{ ...s, date }, { ...onDay, date: s.date }]);
    } else {
      // Nothing to change places with: the day gets the new type.
      await db.sessions.put({ ...onDay, type });
      if (s) await db.sessions.put({ ...s, status: "skipped" });
    }
  } else await db.sessions.put(s ? { ...s, date } : create(date, type));
  return `${type} day: ${date}`;
}
