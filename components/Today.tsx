"use client";
import { useEffect, useState } from "react";
import { DISH, TABLE } from "@/data";
import { say } from "@/lib/client/api";
import { currentSlot, daySummary, mealId, menuItems } from "@/lib/client/state";
import { db } from "@/lib/db";
import { addDays } from "@/lib/date";
import { planHome, planOutside, type Plan } from "@/lib/engine/planner";
import { mid } from "@/lib/engine/nutrition";
import type { AppData } from "./App";
import { SLOTS, type LogItem, type Slot } from "@/lib/types";

const range = (r: { lo: number; hi: number }) => `${Math.round(r.lo)}–${Math.round(r.hi)}`;

export default function Today({ data, go }: { data: AppData; go: (view: string) => void }) {
  const { t, today, menu, meals, profile, settings } = data;
  const LABEL = { cheapest: t.cheapest, protein: t.mostProtein, fibre: t.fibre, wanted: t.wanted, nearest: t.nearest };
  const dishName = (id: string) => (settings.lang === "hi" ? DISH.get(id)?.nameHi : DISH.get(id)?.name);
  const s = daySummary(today, data);
  const [slot, setSlot] = useState<Slot>(currentSlot());
  const logged = meals.find((m) => m.id === mealId(today, slot));
  const [draft, setDraft] = useState<LogItem[]>([]);
  const [outside, setOutside] = useState(false);
  const [wanted, setWanted] = useState("");
  const [left, setLeft] = useState(false);
  const source = logged && !logged.skipped ? logged.items : menuItems(menu, today, slot, meals);
  const key = JSON.stringify(source);
  useEffect(() => setDraft(JSON.parse(key)), [key, slot, today]);
  const yesterday = meals.find((m) => m.id === mealId(addDays(today, -1), slot) && !m.skipped);
  // When the user comes back from a delivery app, ask what they ordered.
  useEffect(() => {
    const back = () => { if (left && document.visibilityState === "visible") { setLeft(false); alert(settings.lang === "hi" ? "आपने क्या ऑर्डर किया, और कितने का? माइक दबाकर बताएँ।" : "What did you order, and for how much? Tap the microphone and tell me."); } };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [left, settings.lang]);

  const save = (items: LogItem[], skipped = false) => db.meals.put({ id: mealId(today, slot), date: today, slot, items, skipped, createdAt: Date.now() });
  async function confirm() {
    await save(draft);
    const next = daySummary(today, { ...data, meals: await db.meals.toArray() });
    if (next.targets) void say({ id: "logged", protein: mid(next.eaten.protein), left: Math.max(0, next.targets.protein - mid(next.eaten.protein)) }, settings.lang, data.sample);
  }
  const qty = (i: number, d: number) => setDraft(draft.map((x, n) => (n === i ? { ...x, qty: Math.max(0, x.qty + d) } : x)));
  const input = profile && { profile, proteinGap: s.gap, kcalRoom: s.kcalRoom, dishes: DISH, table: TABLE, stocked: new Set(data.stocked), prices: data.prices };
  const home: Plan | null = input && s.targets ? planHome({ ...input, moneyLeft: s.money.safeToday }) : null;
  const out: Plan | null = outside && input ? planOutside({ ...input, kcalRoom: s.kcalRoom + mid(s.expected.kcal) / 2, moneyLeft: Math.max(0, s.money.stays) }, wanted || undefined) : null;
  const share = s.targets ? Math.min(100, (mid(s.eaten.protein) / s.targets.protein) * 100) : 0;
  const names = (items: LogItem[]) => items.map((i) => `${i.qty} × ${dishName(i.dishId)}`).join(" + ");

  return (
    <div className="space-y-3">
      <section className="card flex items-center gap-3">
        <div className="grid h-24 w-24 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#ea580c ${share}%, #d6d3d1 0)` }}>
          <div className="grid h-16 w-16 place-items-center rounded-full bg-white text-center text-sm font-bold dark:bg-stone-800">{Math.round(share)}%</div>
        </div>
        <div className="text-sm">
          <p>{t.protein}: <b>{range(s.eaten.protein)} g</b>{s.targets && ` / ${s.targets.protein} g`}</p>
          <p>{t.calories}: <b>{range(s.eaten.kcal)}</b>{s.targets && ` / ${range(s.targets.kcal)}`}</p>
          {s.targets ? <p>{t.gap}: <b>{s.gap} g</b></p> : <button className="underline" onClick={() => go("settings")}>Add your details to see targets</button>}
          <p>{t.safe}: <b>₹{s.money.safeToday}</b></p>
        </div>
      </section>

      <section className="card space-y-2">
        <div className="flex gap-1">{SLOTS.map((x) => <button key={x} onClick={() => setSlot(x)} className={`flex-1 rounded-lg py-1 text-sm ${x === slot ? "bg-orange-600 text-white" : ""}`}>{t[x]}{s.loggedSlots.has(x) ? " ✓" : ""}</button>)}</div>
        {draft.length === 0 && <p className="muted">No dishes for this meal. Speak, or add the menu in Settings.</p>}
        {draft.map((item, i) => (
          <div key={item.dishId} className="flex items-center justify-between">
            <span>{dishName(item.dishId)} <span className="muted">{DISH.get(item.dishId)?.unit}</span></span>
            <span className="flex items-center gap-2"><button className="h-9 w-9 rounded-full border" onClick={() => qty(i, -1)} aria-label="less">−</button><b className="w-5 text-center">{item.qty}</b><button className="h-9 w-9 rounded-full border" onClick={() => qty(i, 1)} aria-label="more">+</button></span>
          </div>
        ))}
        {logged?.skipped && <p className="muted">{t.mealSkipped}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn flex-1" onClick={confirm} disabled={!draft.length}>{t.ate}</button>
          <button className="btn2" onClick={() => save([], true)}>{t.skipped}</button>
          <button className="btn2" disabled={!yesterday} onClick={() => yesterday && save(yesterday.items)}>{t.same}</button>
          {logged && <button className="btn2" onClick={() => db.meals.delete(logged.id)}>{t.undo}</button>}
        </div>
        <button className="btn2 w-full" onClick={() => setOutside(!outside)}>🍕 {t.notMess}</button>
      </section>

      {outside && (
        <section className="card space-y-2">
          <select className="field" value={wanted} onChange={(e) => setWanted(e.target.value)}>
            <option value="">I want…</option>
            {[...DISH.values()].filter((d) => d.kind === "outside").map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          {!input && <p className="muted">Add your details first, so that food fits your diet and allergies.</p>}
          {out && !out.choices.length && <p>No choice fits your money and calories.</p>}
          {out?.choices.map((c) => (
            <div key={c.label} className="rounded-xl border p-3">
              <p className="muted">{LABEL[c.label]}</p>
              <p className="font-medium">{names(c.option.items)}</p>
              <p className="text-sm">about ₹{c.option.cost} · {Math.round(c.option.protein)} g protein · about {Math.round(c.option.kcal)} kcal</p>
              <div className="mt-2 flex flex-wrap gap-2 text-sm">
                <a className="btn2" target="_blank" rel="noreferrer" onClick={() => setLeft(true)} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(DISH.get(c.option.items[0]!.dishId)!.name + " near me")}`}>Google Maps</a>
                <a className="btn2" target="_blank" rel="noreferrer" onClick={() => setLeft(true)} href="https://www.swiggy.com/">Swiggy</a>
                <a className="btn2" target="_blank" rel="noreferrer" onClick={() => setLeft(true)} href="https://www.zomato.com/">Zomato</a>
              </div>
            </div>
          ))}
          <p className="muted">Prices are typical values, not live prices. A kitchen can mix foods, so check for allergies.</p>
          <button className="btn2 w-full" onClick={() => go("order")}>{t.order}</button>
        </section>
      )}

      {home && home.choices.length > 0 && (
        <section className="card space-y-2">
          <h2 className="font-semibold">{t.closes}</h2>
          {home.choices.map((c) => (
            <div key={c.label} className="flex items-center justify-between gap-2 border-t pt-2 text-sm">
              <div><p className="muted">{LABEL[c.label]}</p><p>{names(c.option.items)}</p><p className="muted">₹{c.option.cost} · +{Math.round(c.option.protein)} g</p></div>
              <button className="btn2 shrink-0 whitespace-nowrap text-sm" onClick={async () => {
                const snack = meals.find((m) => m.id === mealId(today, "snack"));
                await db.meals.put({ id: mealId(today, "snack"), date: today, slot: "snack", items: [...(snack?.items ?? []), ...c.option.items], createdAt: Date.now() });
                if (c.option.cost) await db.expenses.put({ id: crypto.randomUUID(), date: today, amount: c.option.cost, label: "Add-on food" });
              }}>{t.bought}</button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
