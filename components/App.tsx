"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { DISH, TABLE } from "@/data";
import { getDayGymPlan } from "@/data/exercises";
import { DEFAULT_SETTINGS } from "@/data/sample";
import { subscribeCoachSpeaking } from "@/lib/client/api";
import { getRememberedUser, logoutUser } from "@/lib/client/auth";
import { dispatchLocalNotification } from "@/lib/client/notifications";
import { ensureSessions, syncPush } from "@/lib/client/reminders";
import { loadSample } from "@/lib/client/sample";
import { daySummary, isoDate } from "@/lib/client/state";
import { clearPendingUpiPayment, readPendingUpiPayment } from "@/lib/client/upi";
import { weekday } from "@/lib/date";
import { allKv, db, setKv, type Kv } from "@/lib/db";
import { buildTargetNotifications, sanitizeGoals } from "@/lib/engine/goals";
import { mid } from "@/lib/engine/nutrition";
import { computeProgression } from "@/lib/engine/progression";
import type { Expense, GymCrossCheck, GymSession, MealLog, PendingUpiPayment, Settings as S, UserAccount } from "@/lib/types";
import { messages, type Messages } from "@/messages";
import { AuthGate } from "./AuthGate";
import { Chat } from "./Chat";
import Gym from "./Gym";
import {
  AnimeAvatar,
  IconBell,
  IconBolt,
  IconChart,
  IconChat,
  IconClose,
  IconDumbbell,
  IconFlame,
  IconLogout,
  IconMic,
  IconRupee,
  IconScan,
  IconSettings,
  IconThali,
  IconUser,
  RankEmblem,
} from "./Icons";
import { DrippingSkyline, InkBrushDivider } from "./InkPrimitives";
import Mic from "./Mic";
import Money from "./Money";
import Profile from "./Profile";
import Scan from "./Scan";
import Settings from "./Settings";
import Today from "./Today";
import { CyberBackdrop } from "./CyberBackdrop";
import { CyberScrambleText, TabWebStrikeOverlay } from "./CyberTransition";
import { GymCrossCheckModal } from "./GymCrossCheckModal";
import { UpiBillModal } from "./UpiBillModal";
import { WebCoach } from "./WebCoach";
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
  const [authUser, setAuthUser] = useState<UserAccount | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pendingUpi, setPendingUpi] = useState<PendingUpiPayment | null>(null);
  const [toast, setToast] = useState<string>("");
  const [coachSpeaking, setCoachSpeaking] = useState(false);
  const [motionBg, setMotionBg] = useState(true);
  const [eodGymOpen, setEodGymOpen] = useState(false);
  const eodPrompted = useRef(false);
  const notifiedIds = useRef<Set<string>>(new Set());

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
    void getRememberedUser().then((u) => {
      setAuthUser(u);
      setAuthChecked(true);
    });

    const onReturn = () => {
      setToday(isoDate());
      if (document.visibilityState === "visible") {
        const pending = readPendingUpiPayment(1500);
        if (pending) {
          clearPendingUpiPayment();
          setPendingUpi(pending);
        }
      }
    };
    const unsubSpeech = subscribeCoachSpeaking(setCoachSpeaking);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      unsubSpeech();
      document.removeEventListener("visibilitychange", onReturn);
    };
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

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(id);
  }, [toast]);

  const settings = state?.kv.settings ?? DEFAULT_SETTINGS;
  const goals = useMemo(() => sanitizeGoals(state?.kv.goals, settings), [state?.kv.goals, settings]);
  const summary = useMemo(() => {
    if (!state || !today) return null;
    return daySummary(today, {
      meals: state.meals,
      menu: state.kv.menu,
      profile: state.kv.profile,
      sessions: state.sessions,
      expenses: state.expenses,
      settings,
    });
  }, [state, today, settings]);

  const activeAlerts = useMemo(() => {
    if (!state || !today || !started) return [];
    const dismissed = new Set(state.kv.dismissedAlerts ?? []);
    const alerts = buildTargetNotifications({
      today,
      hour: new Date().getHours(),
      goals,
      meals: state.meals,
      sessions: state.sessions,
      expenses: state.expenses,
      profile: state.kv.profile,
      safeToday: summary?.money.safeToday,
      spentToday: summary?.money.spentToday,
    });
    return alerts.filter((a) => !dismissed.has(a.id));
  }, [state, today, started, goals, summary]);

  useEffect(() => {
    for (const a of activeAlerts) {
      if (!notifiedIds.current.has(a.id)) {
        notifiedIds.current.add(a.id);
        void dispatchLocalNotification(a.title, a.body, a.id);
      }
    }
  }, [activeAlerts]);

  useEffect(() => {
    if (!started || !today || eodPrompted.current) return;
    const hour = new Date().getHours();
    const plan = getDayGymPlan(state?.kv.gymSchedule, weekday(today));
    const existing = state?.kv.gymCrossChecks?.[today];
    if (hour >= 20 && !plan.isRest && plan.exercises.length > 0 && !existing) {
      eodPrompted.current = true;
      setEodGymOpen(true);
      void dispatchLocalNotification(
        "End-of-Day Gym Cross-Check",
        `Did you complete today's ${plan.label} exercises?`,
        `gym-eod-${today}`,
      );
    }
  }, [started, today, state?.kv.gymSchedule, state?.kv.gymCrossChecks]);

  if (!state || !today || !authChecked) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#070709]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#24242F] border-t-[#FF1E2D]" />
          <p className="font-hud text-xs uppercase tracking-widest text-[#A2A2B2]">Initializing Ink HUD...</p>
        </div>
      </div>
    );
  }

  const isAuthed = !!authUser || !!state.kv.guestMode;
  if (!isAuthed) {
    return (
      <AuthGate
        onAuthenticated={async (user) => {
          setAuthUser(user);
          if (!state.kv.profile && !state.kv.settings) {
            await loadSample();
          }
          if (state.kv.profile && !state.kv.profile.displayName) {
            await setKv("profile", { ...state.kv.profile, displayName: user.displayName, handle: user.username });
          }
        }}
        onGuest={async () => {
          if (!started) await loadSample();
        }}
      />
    );
  }

  const t = messages[settings.lang];
  const data: AppData = { ...state.kv, settings, meals: state.meals, expenses: state.expenses, sessions: state.sessions, today, t };

  if (!started) {
    return (
      <main className="relative mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5 py-10 ink-halftone">
        <div className="pointer-events-none fixed inset-x-0 top-0 opacity-75">
          <DrippingSkyline className="h-28 w-full" />
        </div>
        <div className="mm-border-beam mm-system-enter relative z-10">
          <div className="hud-scanlines space-y-6 p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="ink-badge">
                <span>SARVAM AI // HIT THE GYM</span>
              </span>
              <RankEmblem tier="S" size={44} />
            </div>

            <div>
              <h1 className="font-hud text-4xl font-black uppercase tracking-wider text-[#F8F8FA]">
                MESS<span className="text-[#FF1E2D]">MACRO</span>
              </h1>
              <InkBrushDivider className="mt-2 h-2.5 w-44" />
              <p className="mt-3 text-sm leading-relaxed text-[#A2A2B2]">
                One cyberpunk command HUD for hostel food, budget, and gym. Tap once or speak in English or Hindi.
              </p>
            </div>

            <div className="space-y-3">
              <button className="btn-crimson w-full text-sm" onClick={loadSample}>
                <IconBolt size={18} /> Try the Sample Athlete
              </button>
              <button
                className="btn-outline-crimson w-full text-sm"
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

            <div className="grid grid-cols-3 gap-2 border-t border-[#24242F] pt-4 text-center">
              <div>
                <p className="font-mono text-sm font-bold text-[#FF1E2D]">1-TAP</p>
                <p className="text-[11px] text-[#767687]">Mess Log</p>
              </div>
              <div>
                <p className="font-mono text-sm font-bold text-[#F8F8FA]">LOCAL</p>
                <p className="text-[11px] text-[#767687]">Encrypted Auth</p>
              </div>
              <div>
                <p className="font-mono text-sm font-bold text-[#FF1E2D]">RANGES</p>
                <p className="text-[11px] text-[#767687]">Zero Fake AI</p>
              </div>
            </div>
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
    { id: "chat", label: t.chat, Icon: IconChat },
    { id: "profile", label: t.profile, Icon: IconUser },
    { id: "settings", label: t.settings, Icon: IconSettings },
  ] as const;

  const currentBalance = summary?.money.stays ?? 0;

  async function saveUpiBill(amount: number, label: string) {
    const clean = Math.round(amount);
    await db.expenses.put({ id: crypto.randomUUID(), date: today, amount: clean, label });
    const nextBalance = Math.max(0, Math.round(currentBalance - clean));
    setToast(`Bill saved: -₹${clean} (${label}). Remaining balance: ₹${nextBalance}.`);
  }

  async function dismissAlert(id: string) {
    const prev = state?.kv.dismissedAlerts ?? [];
    await setKv("dismissedAlerts", Array.from(new Set([...prev, id])));
  }

  async function saveEodGymCrossCheck(check: GymCrossCheck) {
    const nextMap = { ...(data.gymCrossChecks ?? {}), [today]: check };
    await setKv("gymCrossChecks", nextMap);
    const plan = getDayGymPlan(data.gymSchedule, weekday(today));
    const currentSession = data.sessions.find((s) => s.date === today && s.status !== "skipped");
    const mins = plan.exercises.filter((e) => check.checkedIds.includes(e.id)).reduce((sum, e) => sum + e.minutes, 0);
    if (check.status === "done" || check.status === "partial") {
      await db.sessions.put(
        currentSession
          ? { ...currentSession, status: "done", minutes: Math.max(15, mins), setsDone: check.checkedIds.length }
          : { id: `${today}-gym`, date: today, type: "full", status: "done", minutes: Math.max(15, mins), setsDone: check.checkedIds.length },
      );
      setToast(`Gym cross-check saved (${check.checkedIds.length}/${plan.exercises.length} exercises done).`);
    } else {
      if (currentSession) await db.sessions.put({ ...currentSession, status: "skipped" });
      setToast("Marked today as rest / skipped.");
    }
  }

  async function signOut() {
    await logoutUser();
    setAuthUser(null);
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-[#070709]">
      <CyberBackdrop enabled={motionBg} />
      <TabWebStrikeOverlay triggerKey={view} />
      {/* DESKTOP LEFT SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r-2 border-[#24242F] bg-[#040406]/95 px-3.5 py-5 backdrop-blur-md md:flex">
        <button onClick={() => setView("today")} className="flex items-center gap-2.5 px-2 text-left">
          <WebCoach variant="badge" size={38} className="mm-icon-float" />
          <div>
            <span className="font-hud text-xl font-black uppercase tracking-wider text-[#F8F8FA]">
              MESS<span className="text-[#FF1E2D]">MACRO</span>
            </span>
            <p className="font-mono text-[10px] tracking-widest text-[#767687]">INK PROTOCOL</p>
          </div>
        </button>

        <InkBrushDivider className="mt-3 h-2 w-full" />

        <nav className="mt-5 flex-1 space-y-1.5">
          {navItems.map(({ id, label, Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                onClick={() => setView(id)}
                className={`mm-tap flex min-h-11 w-full items-center gap-3 rounded border px-3.5 font-hud text-sm font-bold uppercase tracking-wider transition ${
                  active
                    ? "border-[#FF1E2D] bg-[#FF1E2D]/14 text-[#F8F8FA] shadow-[3px_3px_0_#B9101C]"
                    : "border-transparent text-[#A2A2B2] hover:border-[#24242F] hover:bg-[#111116] hover:text-[#F8F8FA]"
                }`}
              >
                <Icon size={18} className={active ? "mm-icon-bob text-[#FF1E2D]" : ""} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <button onClick={() => setMicOpen(true)} className="btn-crimson mb-3 w-full text-xs">
          <IconMic size={17} /> {t.speak} / Voice
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setView("profile")}
            className="mm-tap flex min-w-0 flex-1 items-center gap-2.5 rounded border border-[#24242F] bg-[#111116] p-2 text-left hover:border-[#FF1E2D]"
          >
            <AnimeAvatar avatarId={data.profile?.avatarId} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-hud text-xs font-bold uppercase text-[#F8F8FA]">
                {authUser?.displayName || data.profile?.displayName || "Hostel Athlete"}
              </p>
              <p className="font-mono text-[10px] text-[#FF1E2D]">
                {prog.rank.tier}-RANK · {prog.totalXp} XP
              </p>
            </div>
          </button>
          <button
            onClick={signOut}
            title="Sign Out"
            aria-label="Sign Out"
            className="mm-tap flex h-12 w-10 items-center justify-center rounded border border-[#24242F] bg-[#111116] text-[#A2A2B2] hover:border-[#FF1E2D] hover:text-[#FF1E2D]"
          >
            <IconLogout size={16} />
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="relative z-10 md:pl-60">
        {/* TOP HUD BAR */}
        <header className="sticky top-0 z-20 border-b-2 border-[#24242F] bg-[#070709]/92 px-3.5 py-2.5 backdrop-blur-md sm:px-6">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
            <div className="flex items-center gap-2 md:hidden">
              <button onClick={() => setView("today")} className="font-hud text-lg font-black uppercase tracking-wider text-[#F8F8FA]">
                MESS<span className="text-[#FF1E2D]">MACRO</span>
              </button>
              {data.sample && (
                <span className="ink-badge">
                  <span>SAMPLE</span>
                </span>
              )}
            </div>

            <div className="hidden items-center gap-2.5 md:flex">
              <span className="cyber-title text-base text-[#F8F8FA]">
                <CyberScrambleText text={view === "scan" ? "MENU SCAN" : view === "order" ? "ORDER SCAN" : view.toUpperCase()} />
              </span>
              <button
                type="button"
                onClick={() => setMotionBg((v) => !v)}
                className="rounded border border-[#353545] bg-[#111116] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#A2A2B2] hover:border-[#FF1E2D] hover:text-[#F8F8FA]"
              >
                FX: {motionBg ? "ON" : "OFF"}
              </button>
              {data.sample && (
                <span className="ink-badge">
                  <span>{t.sample}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => setView("profile")}
                title="Current Rhythm"
                className="mm-tap flex min-h-9 items-center gap-1.5 rounded border border-[#FF1E2D]/50 bg-[#111116] px-2.5 py-1 font-mono text-xs font-bold text-[#F8F8FA]"
              >
                <IconFlame size={14} className="mm-flame-pulse text-[#FF1E2D]" />
                <span>{prog.currentRhythm}</span>
              </button>

              <button
                onClick={() => setView("profile")}
                title="Total XP & Rank"
                className="mm-tap hidden min-h-9 items-center gap-1 rounded border border-[#353545] bg-[#111116] px-2.5 py-1 font-mono text-xs font-bold text-[#F8F8FA] sm:flex"
              >
                <IconBolt size={13} className="mm-icon-zap text-[#FF1E2D]" />
                <span>{prog.totalXp} XP</span>
              </button>

              {/* Notification Center Bell */}
              <button
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="mm-tap relative flex h-9 w-9 items-center justify-center rounded border border-[#353545] bg-[#111116] text-[#F8F8FA] hover:border-[#FF1E2D]"
              >
                <IconBell size={17} />
                {activeAlerts.length > 0 && (
                  <span className="mm-pulse-dot absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF1E2D] px-1 font-mono text-[10px] font-bold text-[#070709]">
                    {activeAlerts.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setView("chat")}
                aria-label={t.chat}
                className={`mm-tap flex h-9 w-9 items-center justify-center rounded border md:hidden ${
                  view === "chat"
                    ? "border-[#FF1E2D] bg-[#FF1E2D]/20 text-[#FF1E2D]"
                    : "border-[#353545] bg-[#111116] text-[#A2A2B2]"
                }`}
              >
                <IconChat size={17} />
              </button>

              <button
                onClick={() => setView("week")}
                aria-label={t.week}
                className={`mm-tap flex h-9 w-9 items-center justify-center rounded border md:hidden ${
                  view === "week"
                    ? "border-[#FF1E2D] bg-[#FF1E2D]/20 text-[#FF1E2D]"
                    : "border-[#353545] bg-[#111116] text-[#A2A2B2]"
                }`}
              >
                <IconChart size={17} />
              </button>

              <button
                onClick={() => setView("settings")}
                aria-label={t.settings}
                className={`mm-tap flex h-9 w-9 items-center justify-center rounded border md:hidden ${
                  view === "settings"
                    ? "border-[#FF1E2D] bg-[#FF1E2D]/20 text-[#FF1E2D]"
                    : "border-[#353545] bg-[#111116] text-[#A2A2B2]"
                }`}
              >
                <IconSettings size={17} />
              </button>
            </div>
          </div>

          {/* Slide-Down Notification Center Drawer */}
          {notifOpen && (
            <div className="mx-auto mt-3 max-w-5xl rounded border-2 border-[#FF1E2D] bg-[#111116] p-3.5 shadow-[4px_4px_0_#000000] mm-system-enter">
              <div className="flex items-center justify-between border-b border-[#24242F] pb-2">
                <span className="font-hud text-xs font-bold uppercase tracking-wider text-[#FF1E2D]">
                  Target &amp; Goal Alerts ({activeAlerts.length})
                </span>
                <button
                  onClick={() => setNotifOpen(false)}
                  className="text-xs text-[#A2A2B2] hover:text-[#F8F8FA]"
                  aria-label="Close notifications"
                >
                  <IconClose size={15} />
                </button>
              </div>
              <div className="mt-2.5 space-y-2">
                {activeAlerts.length === 0 ? (
                  <p className="text-xs text-[#A2A2B2]">All daily, weekly, and monthly targets are clear right now.</p>
                ) : (
                  activeAlerts.map((a) => (
                    <div key={a.id} className="flex items-start justify-between gap-3 rounded border border-[#24242F] bg-[#070709] p-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="font-hud text-xs font-bold uppercase text-[#F8F8FA]">{a.title}</p>
                        <p className="mt-0.5 text-xs text-[#A2A2B2]">{a.body}</p>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        {a.actionTab && (
                          <button
                            onClick={() => {
                              setView(a.actionTab!);
                              setNotifOpen(false);
                            }}
                            className="rounded border border-[#FF1E2D] bg-[#FF1E2D]/15 px-2 py-1 font-hud text-[10px] font-bold uppercase text-[#F8F8FA]"
                          >
                            Open
                          </button>
                        )}
                        <button
                          onClick={() => dismissAlert(a.id)}
                          className="rounded border border-[#353545] px-2 py-1 text-[10px] text-[#A2A2B2] hover:text-[#F8F8FA]"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </header>

        {/* Global Balance Auto-Deduction Toast */}
        {toast && (
          <div
            role="status"
            className="fixed bottom-24 right-4 z-40 max-w-sm rounded border-2 border-[#FF1E2D] bg-[#111116] px-4 py-3 text-xs font-semibold text-[#F8F8FA] shadow-[4px_4px_0_#000000] md:bottom-6 mm-system-enter"
          >
            {toast}
          </div>
        )}

        {/* ACTIVE VIEW */}
        <main className="mx-auto max-w-5xl px-3.5 pb-28 pt-4 sm:px-6 md:pb-10">
          {view === "today" && <Today data={data} go={setView} openMic={() => setMicOpen(true)} />}
          {view === "gym" && <Gym data={data} />}
          {view === "money" && (
            <Money
              data={data}
              onBalanceUpdated={(msg) => setToast(msg)}
              onTriggerUpiModal={(p) => setPendingUpi(p)}
              onOpenScan={() => setView("order")}
            />
          )}
          {view === "week" && <Week data={data} />}
          {view === "chat" && (
            <Chat
              lang={settings.lang}
              context={{
                proteinLogged: Math.round(mid(summary?.eaten.protein ?? { lo: 0, hi: 0 })),
                proteinTarget: Math.round(summary?.targets?.protein ?? 0),
                safeToday: summary?.money.safeToday ?? 0,
                monthLeft: summary?.money.stays ?? 0,
                rank: prog.rank.tier,
              }}
            />
          )}
          {view === "profile" && <Profile data={data} go={setView} />}
          {view === "settings" && <Settings key={data.profile ? "p" : "n"} data={data} go={setView} />}
          {(view === "scan" || view === "order") && (
            <Scan
              data={data}
              type={view === "scan" ? "menu" : "order"}
              onBalanceUpdated={(msg) => setToast(msg)}
              done={() => setView("today")}
            />
          )}
        </main>
      </div>

      {/* UPI FOOD BILL POP-UP MODAL */}
      {pendingUpi && (
        <UpiBillModal
          payment={pendingUpi}
          currentBalance={currentBalance}
          onSaveBill={saveUpiBill}
          onOpenScan={() => setView("order")}
          onClose={() => setPendingUpi(null)}
        />
      )}

      {/* END-OF-DAY GYM CROSS-CHECK MODAL */}
      {eodGymOpen && (
        <GymCrossCheckModal
          today={today}
          plan={getDayGymPlan(data.gymSchedule, weekday(today))}
          existing={data.gymCrossChecks?.[today]}
          onSave={saveEodGymCrossCheck}
          onClose={() => setEodGymOpen(false)}
        />
      )}

      {/* GLOBAL LIVE AUDIO-SYNCED WEB-COACH OVERLAY (when Sarvam TTS plays outside Mic drawer) */}
      {coachSpeaking && !micOpen && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-14 z-40 flex justify-center px-4"
        >
          <div className="rounded-b-lg border-x-2 border-b-2 border-[#FF1E2D] bg-[#070709]/95 px-5 pb-3 pt-0 shadow-[4px_4px_0_#000000] backdrop-blur-md">
            <WebCoach state="speaking" variant="hang" size={118} caption="Web-Coach speaking..." />
          </div>
        </div>
      )}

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

      {/* ANDROID MOBILE BOTTOM DOCK WITH ELEVATED CENTER MIC */}
      <nav
        aria-label="Primary navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 border-[#24242F] bg-[#070709]/95 px-2 pt-1.5 backdrop-blur-xl md:hidden"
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
                className={`mm-tap flex min-h-12 flex-col items-center justify-center gap-0.5 rounded py-1 text-[11px] font-semibold ${
                  active ? "text-[#FF1E2D]" : "text-[#A2A2B2]"
                }`}
              >
                <Icon size={20} />
                <span className="font-hud uppercase tracking-wide">{label}</span>
              </button>
            );
          })}

          <div className="flex justify-center">
            <button
              aria-label={t.speak}
              onClick={() => setMicOpen(!micOpen)}
              className="mm-mic-ring mm-tap relative -mt-6 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#F8F8FA] bg-[#FF1E2D] text-[#070709] shadow-[0_0_24px_rgba(255,30,45,0.65)]"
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
                className={`mm-tap flex min-h-12 flex-col items-center justify-center gap-0.5 rounded py-1 text-[11px] font-semibold ${
                  active ? "text-[#FF1E2D]" : "text-[#A2A2B2]"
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
