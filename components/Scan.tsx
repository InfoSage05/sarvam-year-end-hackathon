"use client";
import { useState } from "react";
import { DISH } from "@/data";
import { preparePhoto, scan } from "@/lib/client/api";
import { currentSlot, mealId } from "@/lib/client/state";
import { db, setKv } from "@/lib/db";
import type { Match } from "@/lib/sarvam/match";
import type { Menu, Slot } from "@/lib/types";
import type { AppData } from "./App";

type MenuScan = { rows: { day: number; slot: Slot; dishes: Match[] }[] };
type OrderScan = { items: (Match & { qty: number; price: number | null })[]; total: number | null };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const options = [...DISH.values()].filter((d) => d.kind === "mess" || d.kind === "outside");

function Pick({ match, onChange }: { match: Match; onChange: (id: string | null) => void }) {
  return (
    <label className={`block rounded-lg border p-2 ${match.sure ? "" : "border-yellow-500 bg-yellow-100 dark:bg-yellow-900"}`}>
      <span className="muted">{match.text}</span>
      <select className="field" value={match.dishId ?? ""} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">Not in the table</option>
        {options.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select>
    </label>
  );
}

export default function Scan({ data, type, done }: { data: AppData; type: "menu" | "order"; done: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [crop, setCrop] = useState([0, 0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [menu, setMenu] = useState<MenuScan | null>(null);
  const [order, setOrder] = useState<OrderScan | null>(null);

  async function run() {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const photo = await preparePhoto(file, crop[0], crop[1]);
      if (type === "menu") setMenu(await scan<MenuScan>("menu", photo, data.sample));
      else setOrder(await scan<OrderScan>("order", photo, data.sample));
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  async function saveMenu() {
    const out: Menu = {};
    for (const r of menu!.rows) (out[r.day] ??= {})[r.slot] = r.dishes.flatMap((d) => (d.dishId ? [d.dishId] : []));
    await setKv("menu", out);
    done();
  }
  async function saveOrder() {
    const slot = currentSlot();
    const items = order!.items.flatMap((i) => (i.dishId ? [{ dishId: i.dishId, qty: i.qty }] : []));
    const old = await db.meals.get(mealId(data.today, slot));
    // An order adds to a meal that is already saved.
    if (items.length) await db.meals.put({ id: mealId(data.today, slot), date: data.today, slot, outside: true, createdAt: Date.now(), items: [...(old && !old.skipped ? old.items : []), ...items] });
    const total = order!.total ?? order!.items.reduce((s, i) => s + (i.price ?? 0), 0);
    if (total > 0 && total <= 5000) await db.expenses.put({ id: crypto.randomUUID(), date: data.today, amount: Math.round(total), label: "Order" });
    done();
  }

  return (
    <div className="space-y-3">
      <section className="card space-y-2">
        <h2 className="font-semibold">{type === "menu" ? "Scan your mess menu" : "Add an order screenshot or bill"}</h2>
        <p className="muted">The photo goes to Sarvam AI for processing. We do not store it.</p>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); setMenu(null); setOrder(null); setPreview(f ? URL.createObjectURL(f) : ""); }} />
        {preview && (
          <>
            {type === "order" && <p className="text-sm">Cut off your name, address and phone number with the two bars.</p>}
            <div className="overflow-hidden rounded-lg border" style={{ clipPath: `inset(${crop[0]}% 0 ${crop[1]}% 0)` }}><img src={preview} alt="your photo" className="w-full" /></div>
            {type === "order" && ["Top", "Bottom"].map((name, i) => <label key={name} className="flex gap-2 text-sm">{name}<input type="range" min={0} max={45} value={crop[i]} className="flex-1" onChange={(e) => setCrop(crop.map((c, n) => (n === i ? Number(e.target.value) : c)))} /></label>)}
          </>
        )}
        <button className="btn w-full" disabled={!file || busy} onClick={run}>{busy ? "Reading the photo…" : data.t.read}</button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </section>
      {menu && (
        <section className="card space-y-2">
          <p className="text-sm">Check the yellow dishes, then save.</p>
          {menu.rows.map((r, i) => (
            <div key={i}>
              <p className="font-medium capitalize">{DAYS[r.day]} · {r.slot}</p>
              <div className="grid grid-cols-2 gap-2">{r.dishes.map((d, j) => <Pick key={j} match={d} onChange={(id) => setMenu({ rows: menu.rows.map((x, a) => (a === i ? { ...x, dishes: x.dishes.map((y, b) => (b === j ? { ...y, dishId: id, sure: true } : y)) } : x)) })} />)}</div>
            </div>
          ))}
          <button className="btn w-full" onClick={saveMenu}>{data.t.saveMenu}</button>
        </section>
      )}
      {order && (
        <section className="card space-y-2">
          {order.items.map((it, i) => <Pick key={i} match={it} onChange={(id) => setOrder({ ...order, items: order.items.map((x, n) => (n === i ? { ...x, dishId: id, sure: true } : x)) })} />)}
          <p>Total: {order.total === null ? "not found" : `₹${order.total}`}</p>
          <button className="btn w-full" onClick={saveOrder}>{data.t.saveOrder}</button>
        </section>
      )}
      <button className="btn2 w-full" onClick={done}>{data.t.back}</button>
    </div>
  );
}
