"use client";
import { useEffect, useState } from "react";
import { DISH, TABLE } from "@/data";
import { say } from "@/lib/client/api";
import { currentSlot, daySummary, mealId, menuItems } from "@/lib/client/state";
import { computeProgression } from "@/lib/engine/progression";
import { db } from "@/lib/db";
import { addDays } from "@/lib/date";
import { planHome, planOutside, type Plan } from "@/lib/engine/planner";
import { mid } from "@/lib/engine/nutrition";
import type { AppData } from "./App";
import { SLOTS, type LogItem, type Slot } from "@/lib/types";
import { IconBolt, IconCheck, IconCompass, IconMic, IconScan } from "./Icons";

const range = (r: { lo: number; hi: number }) => `${Math.round(r.lo)}–${Math.round(r.hi)}`;

export default function Today({
  data,
  go,
  openMic,
}: {
  data: AppData;
  go: (view: string) => void;
  openMic: () => void;
}) {
  const { t, today, menu, meals, profile, settings, sessions, expenses } = data;
  const LABEL = { cheapest: t.cheapest, protein: t.mostProtein, fibre: t.fibre, wanted: t.wanted, nearest: t.nearest };
  const dishName = (id: string) => (settings.lang === "hi" ? DISH.get(id)?.nameHi : DISH.get(id)?.name);
  const s = daySummary(today, data);
  const prog = computeProgression({ today, meals, sessions, expenses, profile, settings, dishes: DISH, table: TABLE });

  const [slot, setSlot] = useState<Slot>(currentSlot());
  const logged = meals.find((m) => m.id === mealId(today, slot));
  const [draft, setDraft] = useState<LogItem[]>([]);
  const [outside, setOutside] = useState(false);
  const [wanted, setWanted] = useState("");
  const [left, setLeft] = useState(false);
  const [returnBanner, setReturnBanner] = useState(false);

  const source = logged && !logged.skipped ? logged.items : menuItems(menu, today, slot, meals);
  const key = JSON.stringify(source);
  useEffect(() => setDraft(JSON.parse(key)), [key, slot, today]);
  const yesterday = meals.find((m) => m.id === mealId(addDays(today, -1), slot) && !m.skipped);

  // Non-blocking return banner when coming back from Swiggy/Zomato/Maps (replaces blocking window.alert).
  useEffect(() => {
    const back = () => {
      if (left && document.visibilityState === "visible") {
        setLeft(false);
        setReturnBanner(true);
      }
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [left]);

  const save = (items: LogItem[], skipped = false) =>
    db.meals.put({
      id: mealId(today, slot),
      date: today,
      slot,
      items: skipped ? [] : items.filter((i) => i.qty > 0),
      skipped,
      createdAt: Date.now(),
    });

  const activeDraft = draft.filter((i) => i.qty > 0);

  async function confirm() {
    if (!activeDraft.length) return;
    await save(activeDraft);
    const next = daySummary(today, { ...data, meals: await db.meals.toArray() });
    if (next.targets) {
      void say(
        { id: "logged", protein: mid(next.eaten.protein), left: Math.max(0, next.targets.protein - mid(next.eaten.protein)) },
        settings.lang,
        data.sample,
      );
    }
  }

  const qty = (i: number, d: number) =>
    setDraft(draft.map((x, n) => (n === i ? { ...x, qty: Math.max(0, x.qty + d) } : x)));

  const input = profile && {
    profile,
    proteinGap: s.gap,
    kcalRoom: s.kcalRoom,
    dishes: DISH,
    table: TABLE,
    stocked: new Set(data.stocked),
    prices: data.prices,
  };
  const home: Plan | null = input && s.targets ? planHome({ ...input, moneyLeft: s.money.safeToday }) : null;
  const out: Plan | null = outside && input
    ? planOutside({ ...input, kcalRoom: s.kcalRoom + mid(s.expected.kcal) / 2, moneyLeft: Math.max(0, s.money.stays) }, wanted || undefined)
    : null;

  const share = s.targets ? Math.min(100, Math.round((mid(s.eaten.protein) / Math.max(1, s.targets.protein)) * 100)) : 0;
  const names = (items: LogItem[]) => items.map((i) => `${i.qty} × ${dishName(i.dishId)}`).join(" + ");

  // SVG Thali Ring geometry (inspired by Claude mockup + Cyber-Shonen HUD)
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (share / 100) * circumference;

  return (
    <div className="mm-system-enter grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      {/* PRIMARY COLUMN */}
      <div className="min-w-0 space-y-4">
        {/* Non-blocking delivery return banner */}
        {returnBanner && (
          <section className="mm-system-enter flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--mm-cyan)]/50 bg-[var(--mm-cyan)]/10 p-3.5 text-sm">
            <p className="min-w-0 flex-1 text-white">
              {settings.lang === "hi"
                ? "आपने क्या ऑर्डर किया और कितने का? बोलें या बिल स्कैन करें।"
                : "What did you order and for how much? Speak or scan your order."}
            </p>
            <div className="flex gap-2">
              <button className="btn-lime min-h-10 px-3 text-xs" onClick={() => { setReturnBanner(false); openMic(); }}>
                <IconMic size={15} /> {t.speak}
              </button>
              <button className="btn-ghost min-h-10 px-3 text-xs" onClick={() => { setReturnBanner(false); go("order"); }}>
                <IconScan size={15} /> Scan
              </button>
            </div>
          </section>
        )}

        {/* HERO CYBER-THALI HUD CARD */}
        <section className="mm-border-beam">
          <div className="hud-scanlines p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--mm-cyan)]">
                  ACTIVE SLOT // {t[slot].toUpperCase()}
                </p>
                <h2 className="font-hud text-xl font-bold uppercase tracking-wide text-white sm:text-2xl">
                  Time for {t[slot]}
                </h2>
              </div>
              <span className="rounded-lg border border-[var(--mm-border-strong)] bg-[var(--mm-bg-void)] px-2.5 py-1 font-mono text-xs text-[var(--mm-text-secondary)]">
                {today}
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              {/* Animated SVG Cyber-Thali Plate */}
              <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
                <svg width="144" height="144" viewBox="0 0 124 124" className="-rotate-90">
                  <circle cx="62" cy="62" r={radius} fill="#0B0E14" stroke="#232A38" strokeWidth="8" />
                  <circle
                    cx="62"
                    cy="62"
                    r={radius}
                    fill="none"
                    stroke="url(#thaliGrad)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    style={{ transition: "stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                  />
                  <defs>
                    <linearGradient id="thaliGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#22D3EE" />
                      <stop offset="100%" stopColor="#B8F229" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-2xl font-bold text-white">{Math.round(mid(s.eaten.protein))}g</span>
                  <span className="font-hud text-[10px] uppercase tracking-widest text-[var(--mm-lime)]">
                    {s.targets ? `OF ${s.targets.protein}g` : "PROTEIN"}
                  </span>
                  {/* 4 Thali Slot Indicator Dots */}
                  <div className="mt-1.5 flex gap-1.5">
                    {SLOTS.map((sl) => (
                      <span
                        key={sl}
                        title={t[sl]}
                        className={`h-2 w-2 rounded-full ${
                          s.loggedSlots.has(sl)
                            ? "bg-[var(--mm-lime)] shadow-[0_0_6px_var(--mm-lime)]"
                            : sl === slot
                              ? "bg-[var(--mm-cyan)]"
                              : "bg-[var(--mm-border-strong)]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Telemetry Stats Grid */}
              <div className="grid w-full min-w-0 flex-1 grid-cols-2 gap-2.5 text-sm">
                <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 p-3">
                  <p className="font-hud text-[11px] uppercase tracking-wider text-[var(--mm-text-muted)]">{t.protein}</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-[var(--mm-lime)]">{range(s.eaten.protein)} g</p>
                  <p className="text-[11px] text-[var(--mm-text-secondary)]">
                    {s.targets ? `${t.gap}: ${s.gap} g` : "Set targets"}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 p-3">
                  <p className="font-hud text-[11px] uppercase tracking-wider text-[var(--mm-text-muted)]">{t.calories}</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-[var(--mm-cyan)]">{range(s.eaten.kcal)}</p>
                  <p className="text-[11px] text-[var(--mm-text-secondary)]">
                    {s.targets ? `of ${range(s.targets.kcal)}` : "Estimated range"}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 p-3">
                  <p className="font-hud text-[11px] uppercase tracking-wider text-[var(--mm-text-muted)]">{t.safe}</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-white">₹{s.money.safeToday}</p>
                  <p className="text-[11px] text-[var(--mm-text-secondary)]">₹{s.money.stays} left</p>
                </div>

                <button
                  onClick={() => go(s.targets ? "profile" : "profile")}
                  className="mm-tap rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 p-3 text-left hover:border-[var(--mm-lime)]/50"
                >
                  <p className="font-hud text-[11px] uppercase tracking-wider text-[var(--mm-text-muted)]">RANK PROGRESS</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-[var(--mm-amber)]">{prog.rank.tier}-RANK</p>
                  <p className="text-[11px] text-[var(--mm-text-secondary)]">{share}% protein bar</p>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* MEAL LOGGER PANEL (1-Tap Mess Thali Steppers) */}
        <section className="hud-card space-y-3.5">
          <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[var(--mm-bg-void)] p-1">
            {SLOTS.map((x) => {
              const active = x === slot;
              const isLogged = s.loggedSlots.has(x);
              return (
                <button
                  key={x}
                  onClick={() => setSlot(x)}
                  className={`mm-tap flex min-h-11 items-center justify-center gap-1 rounded-lg px-2 font-hud text-xs font-bold uppercase tracking-wide transition ${
                    active
                      ? "bg-[var(--mm-lime)] text-[#07090C] shadow-[0_0_12px_rgba(184,242,41,0.3)]"
                      : "text-[var(--mm-text-secondary)] hover:text-white"
                  }`}
                >
                  <span className="truncate">{t[x]}</span>
                  {isLogged && <IconCheck size={13} />}
                </button>
              );
            })}
          </div>

          {draft.length === 0 && (
            <p className="rounded-xl border border-dashed border-[var(--mm-border-strong)] p-4 text-center text-sm text-[var(--mm-text-secondary)]">
              No dishes for this meal yet. Tap the microphone, or scan your mess menu in Settings.
            </p>
          )}

          <div className="divide-y divide-[var(--mm-border-subtle)]">
            {draft.map((item, i) => (
              <div key={item.dishId} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">{dishName(item.dishId)}</p>
                  <p className="text-xs text-[var(--mm-text-muted)]">{DISH.get(item.dishId)?.unit}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    className="mm-tap flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mm-border-strong)] bg-[var(--mm-bg-void)] font-mono text-lg text-white hover:border-[var(--mm-cyan)]"
                    onClick={() => qty(i, -1)}
                    aria-label="less"
                  >
                    −
                  </button>
                  <span className="w-7 text-center font-mono text-base font-bold text-[var(--mm-lime)]">{item.qty}</span>
                  <button
                    className="mm-tap flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mm-border-strong)] bg-[var(--mm-bg-void)] font-mono text-lg text-white hover:border-[var(--mm-lime)]"
                    onClick={() => qty(i, 1)}
                    aria-label="more"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          {logged?.skipped && (
            <p className="rounded-xl border border-[var(--mm-violet)]/35 bg-[var(--mm-violet)]/10 px-3 py-2 text-xs text-[var(--mm-violet)]">
              {t.mealSkipped}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button className="btn-lime flex-1" onClick={confirm} disabled={!activeDraft.length}>
              <IconCheck size={17} /> {t.ate}
            </button>
            <button className="btn-ghost text-xs" onClick={() => save([], true)}>
              {t.skipped}
            </button>
            <button className="btn-ghost text-xs" disabled={!yesterday} onClick={() => yesterday && save(yesterday.items)}>
              {t.same}
            </button>
            {logged && (
              <button className="btn-ghost text-xs text-[var(--mm-amber)]" onClick={() => db.meals.delete(logged.id)}>
                {t.undo}
              </button>
            )}
          </div>

          <button className="btn-ghost w-full text-xs uppercase tracking-wider" onClick={() => setOutside(!outside)}>
            <IconCompass size={17} className="text-[var(--mm-cyan)]" /> {t.notMess}
          </button>
        </section>

        {/* EAT OUTSIDE PANEL */}
        {outside && (
          <section className="hud-card mm-system-enter space-y-3 border-[var(--mm-cyan)]/40">
            <div className="flex items-center justify-between">
              <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-[var(--mm-cyan)]">
                Outside Fuel Options
              </h3>
              <button className="text-xs text-[var(--mm-text-secondary)] underline" onClick={() => go("order")}>
                {t.order}
              </button>
            </div>
            <select className="hud-field" value={wanted} onChange={(e) => setWanted(e.target.value)}>
              <option value="">Craving something specific...</option>
              {[...DISH.values()].filter((d) => d.kind === "outside").map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            {!input && <p className="muted">Add your profile details first so choices fit your diet and allergies.</p>}
            {out && !out.choices.length && <p className="text-sm text-[var(--mm-amber)]">No outside choice fits your current budget and calorie room.</p>}
            {out?.choices.map((c) => (
              <div key={c.label} className="rounded-xl border border-[var(--mm-border-strong)] bg-[var(--mm-bg-void)]/80 p-3.5">
                <span className="rounded bg-[var(--mm-cyan)]/15 px-2 py-0.5 font-hud text-[10px] font-bold uppercase tracking-wider text-[var(--mm-cyan)]">
                  {LABEL[c.label]}
                </span>
                <p className="mt-1.5 font-semibold text-white">{names(c.option.items)}</p>
                <p className="mt-0.5 font-mono text-xs text-[var(--mm-text-secondary)]">
                  ~₹{c.option.cost} · {Math.round(c.option.protein)} g protein · ~{Math.round(c.option.kcal)} kcal
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                  <a
                    className="btn-ghost min-h-10 px-3"
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setLeft(true)}
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(DISH.get(c.option.items[0]!.dishId)!.name + " near me")}`}
                  >
                    Google Maps
                  </a>
                  <a className="btn-ghost min-h-10 px-3" target="_blank" rel="noreferrer" onClick={() => setLeft(true)} href="https://www.swiggy.com/">
                    Swiggy
                  </a>
                  <a className="btn-ghost min-h-10 px-3" target="_blank" rel="noreferrer" onClick={() => setLeft(true)} href="https://www.zomato.com/">
                    Zomato
                  </a>
                </div>
              </div>
            ))}
            <p className="text-[11px] text-[var(--mm-text-muted)]">
              Prices are typical values, not live prices. Kitchens can cross-contact ingredients; always verify allergies.
            </p>
          </section>
        )}

        {/* CHEAPEST PROTEIN ADDITIONS */}
        {home && home.choices.length > 0 && (
          <section className="hud-card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-white">{t.closes}</h3>
              <span className="font-mono text-xs text-[var(--mm-lime)]">GAP: {s.gap}g</span>
            </div>
            <div className="space-y-2.5">
              {home.choices.map((c) => (
                <div
                  key={c.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 p-3"
                >
                  <div className="min-w-0">
                    <p className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--mm-cyan)]">{LABEL[c.label]}</p>
                    <p className="truncate text-sm font-medium text-white">{names(c.option.items)}</p>
                    <p className="font-mono text-xs text-[var(--mm-text-secondary)]">
                      ₹{c.option.cost} · <span className="text-[var(--mm-lime)]">+{Math.round(c.option.protein)} g</span>
                    </p>
                  </div>
                  <button
                    className="btn-outline-lime min-h-11 shrink-0 px-3 text-xs"
                    onClick={async () => {
                      const snack = meals.find((m) => m.id === mealId(today, "snack"));
                      await db.meals.put({
                        id: mealId(today, "snack"),
                        date: today,
                        slot: "snack",
                        items: [...(snack?.items ?? []), ...c.option.items],
                        createdAt: Date.now(),
                      });
                      if (c.option.cost) {
                        await db.expenses.put({ id: crypto.randomUUID(), date: today, amount: c.option.cost, label: "Add-on food" });
                      }
                    }}
                  >
                    {t.bought}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* RIGHT RAIL — Matiks Daily Quests Panel (Desktop sidebar / Mobile stacked bottom) */}
      <aside className="min-w-0 space-y-4">
        <section className="hud-card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-white">Daily Quests</h3>
            <button onClick={() => go("profile")} className="font-hud text-xs font-bold uppercase text-[var(--mm-lime)] hover:underline">
              View All
            </button>
          </div>

          <div className="space-y-2.5">
            {prog.dailyQuests.map((q) => {
              const pct = Math.min(100, Math.round((q.current / Math.max(1, q.target)) * 100));
              return (
                <div key={q.id} className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/80 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white">{q.title}</p>
                    <span className="shrink-0 font-mono text-[11px] font-bold text-[var(--mm-lime)]">+{q.xp}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--mm-border-subtle)]">
                    <div className="mm-xp-bar-fill h-full rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-[var(--mm-text-muted)]">
                    <span>{q.current}/{q.target} {q.unit}</span>
                    {q.done ? (
                      <span className="text-[var(--mm-lime)]">DONE</span>
                    ) : (
                      <button onClick={() => go(q.actionView)} className="text-[var(--mm-cyan)] hover:underline">
                        Open →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="hud-card space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--mm-text-secondary)]">
              Quick Actions
            </span>
            <IconBolt size={15} className="text-[var(--mm-lime)]" />
          </div>
          <button onClick={() => go("scan")} className="btn-ghost w-full justify-start text-xs">
            <IconScan size={16} className="text-[var(--mm-cyan)]" /> {t.scanMenu}
          </button>
          <button onClick={() => go("order")} className="btn-ghost w-full justify-start text-xs">
            <IconScan size={16} className="text-[var(--mm-magenta)]" /> {t.order}
          </button>
        </section>
      </aside>
    </div>
  );
}
