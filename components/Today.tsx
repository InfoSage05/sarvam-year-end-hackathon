"use client";
import { useEffect, useState } from "react";
import { CyberScrambleText } from "@/components/CyberTransition";
import { InkBrushDivider } from "@/components/InkPrimitives";
import { DISH, TABLE } from "@/data";
import { getDayGymPlan } from "@/data/exercises";
import { say } from "@/lib/client/api";
import { currentSlot, daySummary, mealId, menuItems } from "@/lib/client/state";
import { db } from "@/lib/db";
import { addDays, weekday } from "@/lib/date";
import { mid } from "@/lib/engine/nutrition";
import { planHome, planOutside, type Plan } from "@/lib/engine/planner";
import { computeProgression } from "@/lib/engine/progression";
import { SLOTS, type LogItem, type Slot } from "@/lib/types";
import type { AppData } from "./App";
import { FoodExercisePopup } from "./FoodExercisePopup";
import { FoodMapPanel } from "./FoodMapPanel";
import { IconBolt, IconChat, IconCheck, IconCompass, IconDumbbell, IconMic, IconScan } from "./Icons";
import { WebCoach } from "./WebCoach";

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
  const [workoutPopupOpen, setWorkoutPopupOpen] = useState(false);
  const todayPlan = getDayGymPlan(data.gymSchedule, weekday(today));

  const source = logged && !logged.skipped ? logged.items : menuItems(menu, today, slot, meals);
  const key = JSON.stringify(source);
  useEffect(() => setDraft(JSON.parse(key)), [key, slot, today, data.menuUpdatedAt]);
  const yesterday = meals.find((m) => m.id === mealId(addDays(today, -1), slot) && !m.skipped);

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
    const popupKey = `mm_workout_popup_${today}_${slot}`;
    if (typeof window === "undefined" || !window.sessionStorage.getItem(popupKey)) {
      try {
        window.sessionStorage.setItem(popupKey, "1");
      } catch {
        // Ignore privacy mode storage errors
      }
      setWorkoutPopupOpen(true);
    }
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

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (share / 100) * circumference;

  return (
    <div className="mm-system-enter grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      {workoutPopupOpen && (
        <FoodExercisePopup
          plan={todayPlan}
          kcalLogged={mid(s.eaten.kcal)}
          proteinLogged={mid(s.eaten.protein)}
          proteinTarget={s.targets?.protein ?? 100}
          mealsCount={meals.filter((m) => m.date === today && !m.skipped).length}
          onStartGym={() => go("gym")}
          onClose={() => setWorkoutPopupOpen(false)}
        />
      )}
      <div className="min-w-0 space-y-4">
        <button
          type="button"
          onClick={() => setWorkoutPopupOpen(true)}
          className="mm-tap flex w-full items-center justify-between gap-3 rounded-xl border border-[#FF1E2D]/50 bg-[#111116] px-4 py-2.5 text-left hover:border-[#FF1E2D]"
        >
          <span className="flex items-center gap-2 text-xs font-bold text-white">
            <IconDumbbell size={16} className="mm-icon-bob text-[#FF1E2D]" />
            Suggest Workout for Today&apos;s Food (~{Math.round(mid(s.eaten.kcal))} kcal)
          </span>
          <span className="font-mono text-[10px] font-bold uppercase text-[#FF1E2D]">Open Pop-Up →</span>
        </button>
        {returnBanner && (
          <section className="mm-system-enter flex flex-wrap items-center justify-between gap-3 rounded border-2 border-[#FF1E2D] bg-[#111116] p-3.5 text-sm shadow-[3px_3px_0_#000000]">
            <p className="min-w-0 flex-1 text-[#F8F8FA]">
              {settings.lang === "hi"
                ? "आपने क्या ऑर्डर किया और कितने का? बोलें या बिल स्कैन करें।"
                : "What did you order and for how much? Speak or scan your order."}
            </p>
            <div className="flex gap-2">
              <button className="btn-crimson min-h-10 px-3 text-xs" onClick={() => { setReturnBanner(false); openMic(); }}>
                <IconMic size={15} /> {t.speak}
              </button>
              <button className="btn-ghost min-h-10 px-3 text-xs" onClick={() => { setReturnBanner(false); go("order"); }}>
                <IconScan size={15} /> Scan
              </button>
            </div>
          </section>
        )}

        {/* HERO DARK INK THALI HUD */}
        <section className="mm-border-beam">
          <div className="hud-scanlines p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#FF1E2D]">
                  ACTIVE SLOT // {t[slot].toUpperCase()}
                </p>
                <h2 className="cyber-title text-2xl text-[#F8F8FA] sm:text-3xl">
                  <CyberScrambleText text={`TIME FOR ${t[slot].toUpperCase()}`} />
                </h2>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={openMic}
                  title="Talk to Web Coach"
                  className="mm-tap hidden rounded-lg border border-[#FF1E2D]/40 bg-[#070709]/85 p-1 transition hover:border-[#FF1E2D] sm:block"
                >
                  <WebCoach variant="flex" size={68} />
                </button>
                <span className="rounded border border-[#353545] bg-[#070709] px-2.5 py-1 font-mono text-xs text-[#A2A2B2]">
                  {today}
                </span>
              </div>
            </div>

            <InkBrushDivider className="mt-2 h-2 w-full" />

            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
                <svg width="144" height="144" viewBox="0 0 124 124" className="-rotate-90">
                  <circle cx="62" cy="62" r={radius} fill="#070709" stroke="#24242F" strokeWidth="8" />
                  <circle
                    cx="62"
                    cy="62"
                    r={radius}
                    fill="none"
                    stroke="url(#thaliCrimson)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    style={{ transition: "stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                  />
                  <defs>
                    <linearGradient id="thaliCrimson" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#B9101C" />
                      <stop offset="65%" stopColor="#FF1E2D" />
                      <stop offset="100%" stopColor="#F8F8FA" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-2xl font-black text-[#F8F8FA]">{Math.round(mid(s.eaten.protein))}g</span>
                  <span className="font-hud text-[10px] uppercase tracking-widest text-[#FF1E2D]">
                    {s.targets ? `OF ${s.targets.protein}g` : "PROTEIN"}
                  </span>
                  <div className="mt-1.5 flex gap-1.5">
                    {SLOTS.map((sl) => (
                      <span
                        key={sl}
                        title={t[sl]}
                        className={`h-2 w-2 rounded-full ${
                          s.loggedSlots.has(sl)
                            ? "bg-[#FF1E2D] shadow-[0_0_6px_#FF1E2D]"
                            : sl === slot
                              ? "bg-[#F8F8FA]"
                              : "bg-[#353545]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid w-full min-w-0 flex-1 grid-cols-2 gap-2.5 text-sm">
                <div className="rounded border border-[#24242F] bg-[#070709] p-3">
                  <p className="font-hud text-[11px] uppercase tracking-wider text-[#767687]">{t.protein}</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-[#FF1E2D]">{range(s.eaten.protein)} g</p>
                  <p className="text-[11px] text-[#A2A2B2]">{s.targets ? `${t.gap}: ${s.gap} g` : "Set targets"}</p>
                </div>

                <div className="rounded border border-[#24242F] bg-[#070709] p-3">
                  <p className="font-hud text-[11px] uppercase tracking-wider text-[#767687]">{t.calories}</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-[#F8F8FA]">{range(s.eaten.kcal)}</p>
                  <p className="text-[11px] text-[#A2A2B2]">
                    {s.targets ? `of ${range(s.targets.kcal)}` : "Estimated range"}
                  </p>
                </div>

                <button
                  onClick={() => go("money")}
                  className="mm-tap rounded border border-[#24242F] bg-[#070709] p-3 text-left hover:border-[#FF1E2D]"
                >
                  <p className="font-hud text-[11px] uppercase tracking-wider text-[#767687]">{t.safe}</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-[#F8F8FA]">₹{s.money.safeToday}</p>
                  <p className="text-[11px] text-[#A2A2B2]">₹{s.money.stays} left</p>
                </button>

                <button
                  onClick={() => go("profile")}
                  className="mm-tap rounded border border-[#24242F] bg-[#070709] p-3 text-left hover:border-[#FF1E2D]"
                >
                  <p className="font-hud text-[11px] uppercase tracking-wider text-[#767687]">RANK PROGRESS</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-[#FF1E2D]">{prog.rank.tier}-RANK</p>
                  <p className="text-[11px] text-[#A2A2B2]">{share}% protein bar</p>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* MEAL LOGGER PANEL */}
        <section className="ink-panel space-y-3.5">
          <div className="grid grid-cols-4 gap-1.5 rounded border border-[#24242F] bg-[#070709] p-1">
            {SLOTS.map((x) => {
              const active = x === slot;
              const isLogged = s.loggedSlots.has(x);
              return (
                <button
                  key={x}
                  onClick={() => setSlot(x)}
                  className={`mm-tap flex min-h-11 items-center justify-center gap-1 rounded px-2 font-hud text-xs font-bold uppercase tracking-wide transition ${
                    active
                      ? "bg-[#FF1E2D] text-[#070709] shadow-[2px_2px_0_#F8F8FA]"
                      : "text-[#A2A2B2] hover:text-[#F8F8FA]"
                  }`}
                >
                  <span className="truncate">{t[x]}</span>
                  {isLogged && <IconCheck size={13} />}
                </button>
              );
            })}
          </div>

          {draft.length === 0 && (
            <p className="rounded border border-dashed border-[#353545] p-4 text-center text-sm text-[#A2A2B2]">
              No dishes for this meal yet. Tap the microphone, or scan your mess menu in Settings.
            </p>
          )}

          <div className="divide-y divide-[#24242F]">
            {draft.map((item, i) => (
              <div key={item.dishId} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#F8F8FA]">{dishName(item.dishId)}</p>
                  <p className="text-xs text-[#767687]">{DISH.get(item.dishId)?.unit}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    className="mm-tap flex h-10 w-10 items-center justify-center rounded border border-[#353545] bg-[#070709] font-mono text-lg text-[#F8F8FA] hover:border-[#FF1E2D]"
                    onClick={() => qty(i, -1)}
                    aria-label="less"
                  >
                    −
                  </button>
                  <span className="w-7 text-center font-mono text-base font-bold text-[#FF1E2D]">{item.qty}</span>
                  <button
                    className="mm-tap flex h-10 w-10 items-center justify-center rounded border border-[#353545] bg-[#070709] font-mono text-lg text-[#F8F8FA] hover:border-[#FF1E2D]"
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
            <p className="rounded border border-[#FF1E2D]/40 bg-[#070709] px-3 py-2 text-xs text-[#F8F8FA]">
              {t.mealSkipped}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button className="btn-crimson flex-1" onClick={confirm} disabled={!activeDraft.length}>
              <IconCheck size={17} /> {t.ate}
            </button>
            <button className="btn-ghost text-xs" onClick={() => save([], true)}>
              {t.skipped}
            </button>
            <button className="btn-ghost text-xs" disabled={!yesterday} onClick={() => yesterday && save(yesterday.items)}>
              {t.same}
            </button>
            {logged && (
              <button className="btn-ghost text-xs text-[#FF1E2D]" onClick={() => db.meals.delete(logged.id)}>
                {t.undo}
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost flex-1 text-xs uppercase tracking-wider" onClick={() => setOutside(!outside)}>
              <IconCompass size={17} className="text-[#FF1E2D]" /> {t.notMess}
            </button>
            <button className="btn-ghost text-xs uppercase tracking-wider" onClick={() => go("scan")}>
              <IconScan size={16} className="text-[#FF1E2D]" /> Upload Menu PDF/Img
            </button>
          </div>
        </section>

        {/* NEARBY NUTRIENT & NIGHT CANTEEN RADAR MAP */}
        <FoodMapPanel
          proteinGap={s.gap}
          safeToday={s.money.safeToday}
          diet={profile?.diet}
          allergies={profile?.allergies}
          college={profile?.college}
        />

        {/* EAT OUTSIDE PANEL */}
        {outside && (
          <section className="ink-panel-crimson mm-system-enter space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-hud text-sm font-black uppercase tracking-wider text-[#FF1E2D]">
                Outside Fuel Options
              </h3>
              <button className="text-xs text-[#F8F8FA] underline" onClick={() => go("order")}>
                {t.order}
              </button>
            </div>
            <select className="hud-field" value={wanted} onChange={(e) => setWanted(e.target.value)}>
              <option value="">Craving something specific...</option>
              {[...DISH.values()]
                .filter((d) => d.kind === "outside")
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
            {!input && <p className="muted">Add your profile details first so choices fit your diet and allergies.</p>}
            {out && !out.choices.length && (
              <p className="text-sm text-[#FF1E2D]">No outside choice fits your current budget and calorie room.</p>
            )}
            {out?.choices.map((c) => (
              <div key={c.label} className="rounded border border-[#353545] bg-[#070709] p-3.5">
                <span className="ink-badge">
                  <span>{LABEL[c.label]}</span>
                </span>
                <p className="mt-1.5 font-semibold text-[#F8F8FA]">{names(c.option.items)}</p>
                <p className="mt-0.5 font-mono text-xs text-[#A2A2B2]">
                  ~₹{c.option.cost} · {Math.round(c.option.protein)} g protein · ~{Math.round(c.option.kcal)} kcal
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                  <a
                    className="btn-ghost min-h-9 px-3"
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setLeft(true)}
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(DISH.get(c.option.items[0]!.dishId)!.name + " near me")}`}
                  >
                    Google Maps
                  </a>
                  <a className="btn-ghost min-h-9 px-3" target="_blank" rel="noreferrer" onClick={() => setLeft(true)} href="https://www.swiggy.com/">
                    Swiggy
                  </a>
                  <a className="btn-ghost min-h-9 px-3" target="_blank" rel="noreferrer" onClick={() => setLeft(true)} href="https://www.zomato.com/">
                    Zomato
                  </a>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* CHEAPEST PROTEIN ADDITIONS */}
        {home && home.choices.length > 0 && (
          <section className="ink-panel space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-hud text-sm font-black uppercase tracking-wider text-[#F8F8FA]">{t.closes}</h3>
              <span className="font-mono text-xs font-bold text-[#FF1E2D]">GAP: {s.gap}g</span>
            </div>
            <div className="space-y-2.5">
              {home.choices.map((c) => (
                <div
                  key={c.label}
                  className="flex items-center justify-between gap-3 rounded border border-[#24242F] bg-[#070709] p-3"
                >
                  <div className="min-w-0">
                    <p className="font-hud text-[11px] font-bold uppercase tracking-wider text-[#FF1E2D]">{LABEL[c.label]}</p>
                    <p className="truncate text-sm font-medium text-[#F8F8FA]">{names(c.option.items)}</p>
                    <p className="font-mono text-xs text-[#A2A2B2]">
                      ₹{c.option.cost} · <span className="text-[#F8F8FA]">+{Math.round(c.option.protein)} g</span>
                    </p>
                  </div>
                  <button
                    className="btn-outline-crimson min-h-10 shrink-0 px-3 text-xs"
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

      {/* RIGHT RAIL — Daily Quests & Quick Actions */}
      <aside className="min-w-0 space-y-4">
        <section className="ink-panel space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-hud text-sm font-black uppercase tracking-wider text-[#F8F8FA]">Daily Quests</h3>
            <button onClick={() => go("profile")} className="font-hud text-xs font-bold uppercase text-[#FF1E2D] hover:underline">
              View All
            </button>
          </div>

          <div className="space-y-2.5">
            {prog.dailyQuests.map((q) => {
              const pct = Math.min(100, Math.round((q.current / Math.max(1, q.target)) * 100));
              return (
                <div key={q.id} className="rounded border border-[#24242F] bg-[#070709] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#F8F8FA]">{q.title}</p>
                    <span className="shrink-0 font-mono text-[11px] font-bold text-[#FF1E2D]">+{q.xp}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#17171F]">
                    <div className="mm-xp-bar-fill h-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-[#767687]">
                    <span>
                      {q.current}/{q.target} {q.unit}
                    </span>
                    {q.done ? (
                      <span className="text-[#FF1E2D]">DONE</span>
                    ) : (
                      <button onClick={() => go(q.actionView)} className="text-[#F8F8FA] hover:text-[#FF1E2D]">
                        Open →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="ink-panel space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-hud text-xs font-bold uppercase tracking-wider text-[#A2A2B2]">Quick Actions</span>
            <IconBolt size={15} className="text-[#FF1E2D]" />
          </div>
          <button onClick={() => go("scan")} className="btn-ghost w-full justify-start text-xs">
            <IconScan size={16} className="text-[#FF1E2D]" /> {t.scanMenu}
          </button>
          <button onClick={() => go("order")} className="btn-ghost w-full justify-start text-xs">
            <IconScan size={16} className="text-[#F8F8FA]" /> {t.order}
          </button>
          <button onClick={() => go("chat")} className="btn-outline-crimson w-full justify-start text-xs">
            <IconChat size={16} className="text-[#FF1E2D]" /> Ask Sarvam AI Support
          </button>
        </section>
      </aside>
    </div>
  );
}
