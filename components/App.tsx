"use client";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { DISH, TABLE } from "@/data";
import { DEFAULT_SETTINGS } from "@/data/sample";
import { loadSample } from "@/lib/client/sample";
import { ensureSessions, syncPush } from "@/lib/client/reminders";
import { isoDate } from "@/lib/client/state";
import { computeProgression } from "@/lib/engine/progression";
import { allKv, db, setKv, type Kv } from "@/lib/db";
import { messages, type Messages } from "@/messages";
import type { Expense, GymSession, MealLog, Settings as S } from "@/lib/types";
import {
  AnimeAvatar,
  IconBolt,
  IconChart,
  IconDumbbell,
  IconFlame,
  IconMic,
  IconRupee,
  IconScan,
  IconSettings,
  IconThali,
  IconUser,
  RankEmblem,
} from "./Icons";
import Gym from "./Gym";
import Mic from "./Mic";
import Money from "./Money";
import Profile from "./Profile";
import Scan from "./Scan";
import Settings from "./Settings";
import Today from "./Today";
import Week from "./Week";

export type AppData = Omit<Partial<Kv>, "settings"> & {
  settings: S;
  meals: MealLog[];
  expenses: Expense[];
  sessions: GymSession[];
  today: string;
  t: Messages;
};

export default function App() {
  const [view, setView] = useState("today");
  const [today, setToday] = useState("");
  const [micOpen, setMicOpen] = useState(false);
  const state = useLiveQuery(async () => ({
    kv: await allKv(),
    meals: await db.meals.toArray(),
    expenses: await db.expenses.toArray(),
    sessions: await db.sessions.toArray(),
  }));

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
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const started = !!state && !!(state.kv.menu || state.kv.profile || state.kv.settings);
  useEffect(() => {
    if (started && today) void ensureSessions();
  }, [started, today]);

  const planKey = JSON.stringify([state?.sessions, state?.kv.settings]);
  useEffect(() => {
    if (started) void syncPush().catch(() => {});
  }, [planKey, started]);

  if (!state || !today) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--mm-bg-base)]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--mm-border-strong)] border-t-[var(--mm-lime)]" />
          <p className="font-hud text-xs uppercase tracking-widest text-[var(--mm-text-secondary)]">Initializing HUD...</p>
        </div>
      </div>
    );
  }

  const settings = state.kv.settings ?? DEFAULT_SETTINGS;
  const t = messages[settings.lang];
  const data: AppData = { ...state.kv, settings, meals: state.meals, expenses: state.expenses, sessions: state.sessions, today, t };

  if (!started) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5 py-10">
        <div className="mm-border-beam mm-system-enter">
          <div className="hud-scanlines space-y-6 p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="rounded-md border border-[var(--mm-cyan)]/40 bg-[var(--mm-cyan)]/10 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-[var(--mm-cyan)]">
                SARVAM AI // HIT THE GYM
              </span>
              <RankEmblem tier="S" size={44} />
            </div>

            <div>
              <h1 className="font-hud text-4xl font-bold tracking-wide text-white">
                MESS<span className="text-[var(--mm-lime)]">MACRO</span>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--mm-text-secondary)]">
                One command HUD for hostel food, monthly budget, and gym. Tap once or speak in English or Hindi — get your next exact step without losing your streak.
              </p>
            </div>

            <div className="space-y-3">
              <button className="btn-lime w-full text-sm" onClick={loadSample}>
                <IconBolt size={18} /> Try the Sample Athlete
              </button>
              <button
                className="btn-outline-lime w-full text-sm"
                onClick={async () => {
                  await setKv("settings", DEFAULT_SETTINGS);
                  setView("scan");
                }}
              >
                <IconScan size={18} /> Scan My Mess Menu
              </button>
              <button
                className="btn-ghost w-full text-sm"
                onClick={async () => {
                  await setKv("settings", DEFAULT_SETTINGS);
                  setView("settings");
                }}
              >
                I Have No Mess (Set Usual Meals)
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-[var(--mm-border-subtle)] pt-4 text-center">
              <div>
                <p className="font-mono text-sm font-bold text-[var(--mm-lime)]">1-TAP</p>
                <p className="text-[11px] text-[var(--mm-text-muted)]">Mess Log</p>
              </div>
              <div>
                <p className="font-mono text-sm font-bold text-[var(--mm-cyan)]">LOCAL</p>
                <p className="text-[11px] text-[var(--mm-text-muted)]">No Sign-In</p>
              </div>
              <div>
                <p className="font-mono text-sm font-bold text-[var(--mm-amber)]">RANGES</p>
                <p className="text-[11px] text-[var(--mm-text-muted)]">Zero Fake AI</p>
              </div>
            </div>

            <p className="text-center text-[11px] text-[var(--mm-text-muted)]">
              For adults 18+. Your logs stay on this device. Not medical advice.
            </p>
          </div>
        </div>
      </main>
    );
  }

  const prog = computeProgression({
    today,
    meals: data.meals,
    sessions: data.sessions,
    expenses: data.expenses,
    profile: data.profile,
    settings: data.settings,
    dishes: DISH,
    table: TABLE,
  });

  const navItems = [
    { id: "today", label: t.today, Icon: IconThali },
    { id: "gym", label: t.gym, Icon: IconDumbbell },
    { id: "money", label: t.money, Icon: IconRupee },
    { id: "week", label: t.week, Icon: IconChart },
    { id: "profile", label: t.profile, Icon: IconUser },
    { id: "settings", label: t.settings, Icon: IconSettings },
  ] as const;

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip">
      {/* DESKTOP LEFT SIDEBAR (Matiks Arena Layout) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/95 px-3.5 py-5 backdrop-blur-md md:flex">
        <button onClick={() => setView("today")} className="flex items-center gap-2.5 px-2 text-left">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--mm-lime)]/50 bg-[var(--mm-lime)]/12 text-[var(--mm-lime)]">
            <IconBolt size={20} />
          </div>
          <div>
            <span className="font-hud text-xl font-bold tracking-wider text-white">
              MESS<span className="text-[var(--mm-lime)]">MACRO</span>
            </span>
            <p className="font-mono text-[10px] tracking-widest text-[var(--mm-text-muted)]">SYSTEM HUD</p>
          </div>
        </button>

        <nav className="mt-7 flex-1 space-y-1.5">
          {navItems.map(({ id, label, Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                onClick={() => setView(id)}
                className={`mm-tap flex min-h-12 w-full items-center gap-3 rounded-xl border px-3.5 font-hud text-sm font-semibold uppercase tracking-wider transition ${
                  active
                    ? "border-[var(--mm-lime)] bg-[var(--mm-lime)]/10 text-[var(--mm-lime)] shadow-[0_0_16px_rgba(184,242,41,0.14)]"
                    : "border-transparent text-[var(--mm-text-secondary)] hover:bg-[var(--mm-bg-surface)] hover:text-white"
                }`}
              >
                <Icon size={19} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Voice Command Trigger in Desktop Sidebar */}
        <button onClick={() => setMicOpen(true)} className="btn-lime mb-4 w-full text-xs">
          <IconMic size={17} /> {t.speak} / Voice
        </button>

        {/* Bottom Mini-Profile Card (Matiks style) */}
        <button
          onClick={() => setView("profile")}
          className="mm-tap flex items-center gap-3 rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-surface)] p-2.5 text-left hover:border-[var(--mm-cyan)]/50"
        >
          <AnimeAvatar avatarId={data.profile?.avatarId} size={38} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-hud text-xs font-bold uppercase text-white">
              {data.profile?.displayName || "Hostel Athlete"}
            </p>
            <p className="font-mono text-[11px] text-[var(--mm-lime)]">
              {prog.rank.tier}-RANK · {prog.totalXp} XP
            </p>
          </div>
        </button>
      </aside>

      {/* MAIN CONTENT AREA (Offset for desktop sidebar, padded for Android bottom dock) */}
      <div className="md:pl-60">
        {/* TOP HUD BAR (Sticky, Android + Desktop) */}
        <header className="sticky top-0 z-20 border-b border-[var(--mm-border-subtle)] bg-[var(--mm-bg-glass)] px-3.5 py-2.5 backdrop-blur-md sm:px-6">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
            <div className="flex items-center gap-2 md:hidden">
              <button onClick={() => setView("today")} className="font-hud text-lg font-bold tracking-wider text-white">
                MESS<span className="text-[var(--mm-lime)]">MACRO</span>
              </button>
              {data.sample && (
                <span className="rounded-full border border-[var(--mm-amber)]/50 bg-[var(--mm-amber)]/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--mm-amber)]">
                  SAMPLE
                </span>
              )}
            </div>

            <div className="hidden items-center gap-2 md:flex">
              <span className="font-hud text-sm font-bold uppercase tracking-widest text-[var(--mm-text-secondary)]">
                {view === "scan" ? "Menu Scan" : view === "order" ? "Order Scan" : view}
              </span>
              {data.sample && (
                <span className="rounded-full border border-[var(--mm-amber)]/50 bg-[var(--mm-amber)]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-[var(--mm-amber)]">
                  {t.sample}
                </span>
              )}
            </div>

            {/* Matiks Top-Right Status Pills: Streak Flame + XP + Week/Settings on mobile */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                onClick={() => setView("profile")}
                title="Current Rhythm"
                className="mm-tap flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--mm-amber)]/35 bg-[var(--mm-bg-surface)] px-2.5 py-1 font-mono text-xs font-bold text-white"
              >
                <IconFlame size={15} className="mm-flame-pulse text-[var(--mm-amber)]" />
                <span>{prog.currentRhythm}</span>
              </button>

              <button
                onClick={() => setView("profile")}
                title="Total XP & Hunter Rank"
                className="mm-tap flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--mm-lime)]/35 bg-[var(--mm-bg-surface)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--mm-lime)]"
              >
                <IconBolt size={14} />
                <span>{prog.totalXp} XP</span>
              </button>

              <button
                onClick={() => setView("week")}
                aria-label={t.week}
                className={`mm-tap flex h-10 w-10 items-center justify-center rounded-full border md:hidden ${
                  view === "week"
                    ? "border-[var(--mm-lime)] bg-[var(--mm-lime)]/15 text-[var(--mm-lime)]"
                    : "border-[var(--mm-border-strong)] bg-[var(--mm-bg-surface)] text-[var(--mm-text-secondary)]"
                }`}
              >
                <IconChart size={18} />
              </button>

              <button
                onClick={() => setView("settings")}
                aria-label={t.settings}
                className={`mm-tap flex h-10 w-10 items-center justify-center rounded-full border md:hidden ${
                  view === "settings"
                    ? "border-[var(--mm-lime)] bg-[var(--mm-lime)]/15 text-[var(--mm-lime)]"
                    : "border-[var(--mm-border-strong)] bg-[var(--mm-bg-surface)] text-[var(--mm-text-secondary)]"
                }`}
              >
                <IconSettings size={18} />
              </button>
            </div>
          </div>
        </header>

        {/* ACTIVE VIEW */}
        <main className="mx-auto max-w-5xl px-3.5 pb-28 pt-4 sm:px-6 md:pb-10">
          {view === "today" && <Today data={data} go={setView} openMic={() => setMicOpen(true)} />}
          {view === "gym" && <Gym data={data} />}
          {view === "money" && <Money data={data} />}
          {view === "week" && <Week data={data} />}
          {view === "profile" && <Profile data={data} go={setView} />}
          {view === "settings" && <Settings key={data.profile ? "p" : "n"} data={data} go={setView} />}
          {(view === "scan" || view === "order") && (
            <Scan data={data} type={view === "scan" ? "menu" : "order"} done={() => setView("today")} />
          )}
        </main>
      </div>

      {/* VOICE COMMAND HUD DRAWER */}
      <Mic
        open={micOpen}
        setOpen={setMicOpen}
        t={t}
        lang={settings.lang}
        menu={data.menu}
        sample={data.sample}
        onDone={(a) => {
          if (a.ask === "summary") setView("week");
          if (a.ask === "suggest") setView("today");
        }}
      />

      {/* ANDROID MOBILE BOTTOM DOCK WITH ELEVATED CENTER MIC (Claude Mockup × Matiks HUD) */}
      <nav
        aria-label="Primary navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[var(--mm-border-subtle)] bg-[var(--mm-bg-glass)] px-2 pt-1.5 backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-end">
          {[
            { id: "today", label: t.today, Icon: IconThali },
            { id: "gym", label: t.gym, Icon: IconDumbbell },
          ].map(({ id, label, Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                onClick={() => setView(id)}
                className={`mm-tap flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold ${
                  active ? "text-[var(--mm-lime)]" : "text-[var(--mm-text-secondary)]"
                }`}
              >
                <Icon size={20} />
                <span className="font-hud uppercase tracking-wide">{label}</span>
              </button>
            );
          })}

          {/* Elevated Center Mic FAB */}
          <div className="flex justify-center">
            <button
              aria-label={t.speak}
              onClick={() => setMicOpen(!micOpen)}
              className="mm-mic-ring mm-tap relative -mt-6 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[var(--mm-bg-base)] bg-[var(--mm-lime)] text-[#07090C] shadow-[0_0_24px_rgba(184,242,41,0.45)]"
            >
              <IconMic size={24} />
            </button>
          </div>

          {[
            { id: "money", label: t.money, Icon: IconRupee },
            { id: "profile", label: t.profile, Icon: IconUser },
          ].map(({ id, label, Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                onClick={() => setView(id)}
                className={`mm-tap flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold ${
                  active ? "text-[var(--mm-lime)]" : "text-[var(--mm-text-secondary)]"
                }`}
              >
                <Icon size={20} />
                <span className="font-hud uppercase tracking-wide">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
