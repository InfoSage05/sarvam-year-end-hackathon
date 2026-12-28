"use client";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { DEFAULT_SETTINGS } from "@/data/sample";
import { loadSample } from "@/lib/client/sample";
import { ensureSessions, syncPush } from "@/lib/client/reminders";
import { isoDate } from "@/lib/client/state";
import { allKv, db, setKv, type Kv } from "@/lib/db";
import { messages, type Messages } from "@/messages";
import type { Expense, GymSession, MealLog, Settings as S } from "@/lib/types";
import Gym from "./Gym";
import Mic from "./Mic";
import Money from "./Money";
import Scan from "./Scan";
import Settings from "./Settings";
import Today from "./Today";
import Week from "./Week";

export type AppData = Omit<Partial<Kv>, "settings"> & { settings: S; meals: MealLog[]; expenses: Expense[]; sessions: GymSession[]; today: string; t: Messages };

const TABS = [["today", "🍛"], ["gym", "🏋️"], ["money", "💰"], ["week", "📊"], ["settings", "⚙️"]] as const;

export default function App() {
  const [view, setView] = useState("today");
  const [today, setToday] = useState("");
  const state = useLiveQuery(async () => ({ kv: await allKv(), meals: await db.meals.toArray(), expenses: await db.expenses.toArray(), sessions: await db.sessions.toArray() }));

  useEffect(() => {
    setToday(isoDate());
    const q = new URLSearchParams(location.search).get("view");
    if (q) setView(q === "summary" ? "week" : q);
    void navigator.serviceWorker?.register("/sw.js");
    const back = () => setToday(isoDate());
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);

  const lang = state?.kv.settings?.lang ?? "en";
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const started = !!state && !!(state.kv.menu || state.kv.profile || state.kv.settings);
  useEffect(() => { if (started && today) void ensureSessions(); }, [started, today]);
  // Keep the reminders on the server equal to the plan.
  const planKey = JSON.stringify([state?.sessions, state?.kv.settings]);
  useEffect(() => { if (started) void syncPush().catch(() => {}); }, [planKey, started]);

  if (!state || !today) return <p className="p-6">…</p>;
  const settings = state.kv.settings ?? DEFAULT_SETTINGS;
  const t = messages[settings.lang];
  const data: AppData = { ...state.kv, settings, meals: state.meals, expenses: state.expenses, sessions: state.sessions, today, t };

  if (!started)
    return (
      <main className="mx-auto max-w-md space-y-3 p-6">
        <h1 className="text-3xl font-bold">MessMacro</h1>
        <p>One assistant for food, money and gym. Tap one time or speak in your language. It tells you the next small step.</p>
        <button className="btn w-full" onClick={loadSample}>Try the sample person</button>
        <button className="btn2 w-full" onClick={async () => { await setKv("settings", DEFAULT_SETTINGS); setView("scan"); }}>Scan my menu</button>
        <button className="btn2 w-full" onClick={async () => { await setKv("settings", DEFAULT_SETTINGS); setView("settings"); }}>I have no mess</button>
        <p className="muted">For adults 18+. No account is necessary. Your data stays on this phone. Not medical advice.</p>
      </main>
    );

  return (
    <main className="mx-auto max-w-md space-y-3 p-3 pb-44">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">MessMacro</h1>
        {data.sample && <span className="rounded-full bg-yellow-200 px-3 py-1 text-xs text-black">{t.sample}</span>}
      </header>
      {view === "today" && <Today data={data} go={setView} />}
      {view === "gym" && <Gym data={data} />}
      {view === "money" && <Money data={data} />}
      {view === "week" && <Week data={data} />}
      {view === "settings" && <Settings key={data.profile ? "p" : "n"} data={data} go={setView} />}
      {(view === "scan" || view === "order") && <Scan data={data} type={view === "scan" ? "menu" : "order"} done={() => setView("today")} />}
      <Mic t={t} lang={settings.lang} menu={data.menu} sample={data.sample} onDone={(a) => { if (a.ask === "summary") setView("week"); if (a.ask === "suggest") setView("today"); }} />
      <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t bg-white dark:bg-stone-800">
        {TABS.map(([id, icon]) => <button key={id} className={`flex-1 py-2 text-xs ${view === id ? "font-bold text-orange-600" : ""}`} onClick={() => setView(id)}><span className="block text-xl">{icon}</span>{t[id]}</button>)}
      </nav>
    </main>
  );
}
