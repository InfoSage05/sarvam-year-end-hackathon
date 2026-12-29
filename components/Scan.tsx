"use client";
import { useEffect, useState } from "react";
import { DISH } from "@/data";
import { preparePhoto, scan } from "@/lib/client/api";
import { currentSlot, mealId } from "@/lib/client/state";
import { db, setKv } from "@/lib/db";
import type { Match } from "@/lib/sarvam/match";
import type { Menu, Slot } from "@/lib/types";
import type { AppData } from "./App";
import { IconScan } from "./Icons";

type MenuScan = { rows: { day: number; slot: Slot; dishes: Match[] }[] };
type OrderScan = { items: (Match & { qty: number; price: number | null })[]; total: number | null };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const options = [...DISH.values()].filter((d) => d.kind === "mess" || d.kind === "outside");

function Pick({ match, onChange }: { match: Match; onChange: (id: string | null) => void }) {
  return (
    <label
      className={`block rounded-xl border p-2.5 ${
        match.sure
          ? "border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75"
          : "border-[var(--mm-amber)]/60 bg-[var(--mm-amber)]/12"
      }`}
    >
      <span className="block truncate text-xs text-[var(--mm-text-secondary)]">{match.text}</span>
      <select className="hud-field mt-1 text-sm" value={match.dishId ?? ""} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">Not in the table</option>
        {options.map((d) => (
          <option key={d.id} value={d.id}>{d.name}</option>
        ))}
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

  // Revoke object URL on change/unmount to prevent memory leaks.
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function run() {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const photo = await preparePhoto(file, crop[0]!, crop[1]!);
      if (type === "menu") setMenu(await scan<MenuScan>("menu", photo, data.sample));
      else setOrder(await scan<OrderScan>("order", photo, data.sample));
    } catch (e) {
      setError((e as Error).message);
    }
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
    if (items.length) {
      await db.meals.put({
        id: mealId(data.today, slot),
        date: data.today,
        slot,
        outside: true,
        createdAt: Date.now(),
        items: [...(old && !old.skipped ? old.items : []), ...items],
      });
    }
    const total = order!.total ?? order!.items.reduce((s, i) => s + (i.price ?? 0), 0);
    if (total > 0 && total <= 5000) {
      await db.expenses.put({ id: crypto.randomUUID(), date: data.today, amount: Math.round(total), label: "Order" });
    }
    done();
  }

  return (
    <div className="mm-system-enter space-y-4">
      <section className="hud-card space-y-3">
        <div className="flex items-center gap-2">
          <IconScan size={20} className="text-[var(--mm-cyan)]" />
          <h2 className="font-hud text-lg font-bold uppercase tracking-wide text-white">
            {type === "menu" ? "Scan Mess Menu" : "Scan Order / Bill"}
          </h2>
        </div>
        <p className="text-xs text-[var(--mm-text-secondary)]">
          The photo goes to Sarvam Document AI for extraction. We do not store your image.
        </p>

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hud-field py-2.5 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--mm-lime)] file:px-3 file:py-1.5 file:font-hud file:text-xs file:font-bold file:uppercase file:text-[#07090C]"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            setFile(f);
            setMenu(null);
            setOrder(null);
            setPreview(f ? URL.createObjectURL(f) : "");
          }}
        />

        {preview && (
          <div className="space-y-2.5">
            {type === "order" && (
              <p className="text-xs text-[var(--mm-amber)]">
                Crop out your name, address, and phone number using the two sliders before scanning.
              </p>
            )}
            <div className="overflow-hidden rounded-xl border border-[var(--mm-border-strong)]" style={{ clipPath: `inset(${crop[0]}% 0 ${crop[1]}% 0)` }}>
              <img src={preview} alt="Uploaded preview" className="w-full" />
            </div>
            {type === "order" &&
              ["Top", "Bottom"].map((name, i) => (
                <label key={name} className="flex items-center gap-3 text-xs text-[var(--mm-text-secondary)]">
                  <span className="w-12">{name}</span>
                  <input
                    type="range"
                    min={0}
                    max={45}
                    value={crop[i]}
                    className="flex-1 accent-[var(--mm-lime)]"
                    onChange={(e) => setCrop(crop.map((c, n) => (n === i ? Number(e.target.value) : c)))}
                  />
                </label>
              ))}
          </div>
        )}

        <button className="btn-lime w-full" disabled={!file || busy} onClick={run}>
          {busy ? "Reading photo with Sarvam..." : data.t.read}
        </button>

        {error && (
          <p role="alert" className="rounded-xl border border-[var(--mm-amber)]/40 bg-[var(--mm-amber)]/10 p-3 text-xs text-[var(--mm-amber)]">
            {error}
          </p>
        )}
      </section>

      {menu && (
        <section className="hud-card space-y-3">
          <p className="text-xs text-[var(--mm-amber)]">Review amber-highlighted cells before saving.</p>
          {menu.rows.map((r, i) => (
            <div key={i} className="space-y-2">
              <p className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--mm-cyan)]">
                {DAYS[r.day]} · {r.slot}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {r.dishes.map((d, j) => (
                  <Pick
                    key={j}
                    match={d}
                    onChange={(id) =>
                      setMenu({
                        rows: menu.rows.map((x, a) =>
                          a === i ? { ...x, dishes: x.dishes.map((y, b) => (b === j ? { ...y, dishId: id, sure: true } : y)) } : x,
                        ),
                      })
                    }
                  />
                ))}
              </div>
            </div>
          ))}
          <button className="btn-lime w-full" onClick={saveMenu}>{data.t.saveMenu}</button>
        </section>
      )}

      {order && (
        <section className="hud-card space-y-3">
          {order.items.map((it, i) => (
            <Pick
              key={i}
              match={it}
              onChange={(id) =>
                setOrder({
                  ...order,
                  items: order.items.map((x, n) => (n === i ? { ...x, dishId: id, sure: true } : x)),
                })
              }
            />
          ))}
          <p className="font-mono text-sm text-white">Total: {order.total === null ? "not found" : `₹${order.total}`}</p>
          <button className="btn-lime w-full" onClick={saveOrder}>{data.t.saveOrder}</button>
        </section>
      )}

      <button className="btn-ghost w-full" onClick={done}>{data.t.back}</button>
    </div>
  );
}
