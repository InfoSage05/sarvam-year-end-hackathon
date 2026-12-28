"use client";
import { db, allKv, setKv } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/data/sample";
import { addDays, isoDate, parseDate } from "@/lib/date";
import { weekPlan } from "@/lib/engine/gym";
import type { Reminder } from "@/lib/push/reminders";

/** Adds the planned sessions of this week and next week. Saved weeks do not change. */
export async function ensureSessions() {
  const settings = (await allKv()).settings ?? DEFAULT_SETTINGS;
  const today = isoDate();
  for (const date of [today, addDays(today, 7)]) {
    const plan = weekPlan(settings.gymDays, date);
    const have = await db.sessions.where("date").between(plan[0]!.date, addDays(plan[0]!.date, 6), true, true).count();
    if (!have) await db.sessions.bulkPut(plan.filter((s) => s.date >= today));
  }
}

const at = (date: string, time: string) => { const d = parseDate(date); const [h, m] = time.split(":").map(Number); d.setHours(h!, m!); return d; };

async function upcoming(): Promise<{ reminders: Reminder[]; done: string[] }> {
  const settings = (await allKv()).settings ?? DEFAULT_SETTINGS;
  const sessions = await db.sessions.toArray();
  const today = isoDate();
  const reminders: Reminder[] = [];
  // Keep yesterday's question when the app syncs before 09:00.
  const yesterday = addDays(today, -1);
  if (at(today, "09:00") > new Date() && sessions.some((x) => x.date === yesterday && x.status === "planned"))
    reminders.push({ at: at(today, "09:00").toISOString(), date: yesterday, kind: "check", session: null });
  for (let i = 0; i < 14; i++) {
    const date = addDays(today, i);
    const s = sessions.find((x) => x.date === date && x.status === "planned");
    if (s) {
      reminders.push({ at: at(date, settings.gymTime).toISOString(), date, kind: "gym", session: s.type });
      reminders.push({ at: at(addDays(date, 1), "09:00").toISOString(), date, kind: "check", session: null });
    }
    reminders.push({ at: at(date, settings.nightTime).toISOString(), date, kind: "night", session: null });
  }
  return { reminders: reminders.slice(0, 60), done: sessions.filter((s) => s.status === "done").map((s) => s.date).slice(-30) };
}

const key = (s: string) => Uint8Array.from(atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Sends the next 14 days to the server. Only times and labels, no food, weight or money data. */
export async function syncPush(ask = false): Promise<string> {
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapid || !("serviceWorker" in navigator) || !("PushManager" in window)) return "Notifications are not available here. Use the calendar file.";
  if (ask && (await Notification.requestPermission()) !== "granted") return "Permission was not given.";
  if (Notification.permission !== "granted") return "";
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (ask ? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(vapid) }) : null);
  if (!sub) return "";
  let { pushSecret, settings } = await allKv();
  if (!pushSecret) await setKv("pushSecret", (pushSecret = crypto.randomUUID()));
  const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON(), secret: pushSecret, lang: settings?.lang ?? "en", ...(await upcoming()) }) });
  return res.ok ? "Reminders are on." : "The server did not save the reminders. Use the calendar file.";
}

export async function stopPush() {
  const sub = await (await navigator.serviceWorker?.ready)?.pushManager.getSubscription();
  if (!sub) return;
  await fetch("/api/push/subscribe", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint, secret: (await allKv()).pushSecret ?? "" }) });
  await sub.unsubscribe();
}

export async function calendarFile(): Promise<Blob> {
  const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d+/, "");
  const events = (await upcoming()).reminders.filter((r) => r.kind === "gym").map((r) => `BEGIN:VEVENT\r\nUID:${r.date}-gym@messmacro\r\nDTSTAMP:${stamp(new Date().toISOString())}\r\nDTSTART:${stamp(r.at)}\r\nDURATION:PT45M\r\nSUMMARY:Gym: ${r.session}\r\nBEGIN:VALARM\r\nTRIGGER:-PT15M\r\nACTION:DISPLAY\r\nDESCRIPTION:Gym\r\nEND:VALARM\r\nEND:VEVENT\r\n`);
  return new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//MessMacro//EN\r\n${events.join("")}END:VCALENDAR\r\n`], { type: "text/calendar" });
}
