import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_MENU, SAMPLE_PROFILE } from "@/data/sample";
import { applyActions } from "@/lib/actions/apply";
import { actionDate, checkActions, type Action } from "@/lib/actions/schema";
import { db, setKv, wipe } from "@/lib/db";

// Monday 28 Dec 2026, lunch time.
const NOW = new Date(2026, 11, 28, 13, 0);
const act = (type: Action["type"], over: Partial<Action> = {}): Action => ({ type, day: null, slot: null, dishId: null, qty: null, mode: null, amount: null, label: null, time: null, sessionType: null, ...over });
const items = async (id: string) => Object.fromEntries((await db.meals.get(id))!.items.map((i) => [i.dishId, i.qty]));

beforeEach(async () => {
  await wipe();
  await setKv("menu", SAMPLE_MENU);
  await setKv("settings", DEFAULT_SETTINGS);
});

describe("kal", () => {
  it("is yesterday for a log and tomorrow for a plan", () => {
    expect(actionDate(act("log_meal", { day: "tomorrow" }), "2026-12-28")).toBe("2026-12-27");
    expect(actionDate(act("move_session", { day: "yesterday" }), "2026-12-28")).toBe("2026-12-29");
    expect(actionDate(act("skip_session", { day: "tomorrow" }), "2026-12-28")).toBe("2026-12-29");
  });
});

describe("meals", () => {
  it("changes a portion on the menu meal", async () => {
    await applyActions([act("change_portion", { dishId: "roti", qty: 1, mode: "add" })], NOW);
    expect((await items("2026-12-28-lunch")).roti).toBe(4);
    expect((await items("2026-12-28-lunch"))["rajma-curry"]).toBe(1);
  });
  it("logs only the food that the user says", async () => {
    await applyActions([act("log_meal", { dishId: "samosa", qty: 2 })], NOW);
    expect(await items("2026-12-28-lunch")).toEqual({ samosa: 2 });
  });
  it("does not bring the menu back after a skip", async () => {
    await applyActions([act("skip_meal"), act("change_portion", { dishId: "roti", qty: 1, mode: "set" })], NOW);
    expect(await items("2026-12-28-lunch")).toEqual({ roti: 1 });
  });
});

describe("orders", () => {
  it("replaces the expected menu meal, and adds to a saved meal", async () => {
    await applyActions([act("log_order", { dishId: "egg-biryani" })], NOW);
    expect(await items("2026-12-28-lunch")).toEqual({ "egg-biryani": 1 });
    await applyActions([act("log_order", { dishId: "samosa", qty: 2 })], NOW);
    expect(await items("2026-12-28-lunch")).toEqual({ "egg-biryani": 1, samosa: 2 });
  });
  it("does not erase a saved meal for an unknown dish", async () => {
    await applyActions([act("log_meal", { dishId: "dal", qty: 1 })], NOW);
    await applyActions([act("log_order", { label: "sushi" })], NOW);
    expect(await items("2026-12-28-lunch")).toEqual({ dal: 1 });
  });
  it("rejects impossible actions", () => {
    const r = checkActions({ question: null, actions: [act("log_order"), act("log_meal", { dishId: "roti", qty: 45 }), act("finish_session", { qty: 45 })] });
    expect(r.rejected).toBe(2);
  });
});

describe("gym actions", () => {
  const s = (id: string, date: string, type: "upper" | "legs" | "full") => ({ id, date, type, status: "planned" as const });
  const rows = async () => (await db.sessions.toArray()).map((x) => `${x.date} ${x.type} ${x.status}`).sort();

  it("moves yesterday's session to today", async () => {
    await db.sessions.put(s("a", "2026-12-27", "full"));
    await applyActions([act("skip_session", { day: "yesterday" })], NOW);
    expect(await rows()).toEqual(["2026-12-28 full planned"]);
  });
  it("does not move an old session for 'today'", async () => {
    await db.sessions.put(s("a", "2026-12-25", "full"));
    await applyActions([act("skip_session")], NOW);
    expect(await rows()).toEqual(["2026-12-25 full planned"]);
  });
  it("finishes on the day that the user says, one time", async () => {
    await applyActions([act("finish_session", { day: "yesterday", qty: 50 })], NOW);
    await applyActions([act("finish_session", { day: "yesterday" })], NOW);
    expect(await db.sessions.toArray()).toMatchObject([{ date: "2026-12-27", status: "done", minutes: 50 }]);
  });
  it("changes places when the day has a session", async () => {
    await db.sessions.bulkPut([s("a", "2026-12-28", "upper"), s("b", "2026-12-30", "legs")]);
    await applyActions([act("move_session", { sessionType: "legs" })], NOW);
    expect(await rows()).toEqual(["2026-12-28 legs planned", "2026-12-30 upper planned"]);
  });
  it("does not overwrite a moved session that has the same ID", async () => {
    await db.sessions.put(s("2026-12-28-full", "2026-12-30", "full"));
    await applyActions([act("start_session")], NOW);
    expect(await db.sessions.count()).toBe(2);
  });
});

describe("undo", () => {
  it("restores the changed rows and keeps later changes", async () => {
    await applyActions([act("log_meal", { dishId: "dal", qty: 1 })], NOW);
    const r = await applyActions([act("change_portion", { dishId: "dal", qty: 2, mode: "set" }), act("add_expense", { amount: 60 })], NOW);
    await setKv("profile", SAMPLE_PROFILE);
    await db.expenses.put({ id: "later", date: "2026-12-28", amount: 5, label: "x" });
    await r.undo();
    expect((await items("2026-12-28-lunch")).dal).toBe(1);
    expect((await db.expenses.toArray()).map((e) => e.id)).toEqual(["later"]);
    expect(await db.kv.get("profile")).toBeDefined();
  });
});
