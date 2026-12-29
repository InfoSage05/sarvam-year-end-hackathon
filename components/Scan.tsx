"use client";
import { useEffect, useState } from "react";
import { DISH } from "@/data";
import { preparePhoto, scan } from "@/lib/client/api";
import { currentSlot, mealId } from "@/lib/client/state";
import { db, setKv } from "@/lib/db";
import { money } from "@/lib/engine/money";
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
      className={`block rounded border p-2.5 ${
        match.sure ? "border-[#24242F] bg-[#070709]" : "border-[#FF1E2D] bg-[#B9101C]/15"
      }`}
    >
      <span className="block truncate text-xs text-[#A2A2B2]">{match.text}</span>
      <select className="hud-field mt-1 text-sm" value={match.dishId ?? ""} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">Not in the table</option>
        {options.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function Scan({
  data,
  type,
  onBalanceUpdated,
  done,
}: {
  data: AppData;
  type: "menu" | "order";
  onBalanceUpdated?: (msg: string) => void;
  done: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [crop, setCrop] = useState([0, 0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [menu, setMenu] = useState<MenuScan | null>(null);
  const [order, setOrder] = useState<OrderScan | null>(null);

  const cash = money(data.expenses, data.settings, data.today);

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

  const orderTotal = order ? order.total ?? order.items.reduce((s, i) => s + (i.price ?? 0), 0) : 0;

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
    if (orderTotal > 0 && orderTotal <= 5000) {
      const clean = Math.round(orderTotal);
      await db.expenses.put({ id: crypto.randomUUID(), date: data.today, amount: clean, label: "Order bill" });
      const nextStays = Math.max(0, Math.round(cash.stays - clean));
      onBalanceUpdated?.(`Scanned bill saved: -₹${clean}. Remaining balance: ₹${nextStays}.`);
    }
    done();
  }

  return (
    <div className="mm-system-enter space-y-4">
      <section className="ink-panel space-y-3">
        <div className="flex items-center gap-2">
          <IconScan size={20} className="text-[#FF1E2D]" />
          <h2 className="font-hud text-lg font-black uppercase tracking-wider text-[#F8F8FA]">
            {type === "menu" ? "Scan Mess Menu" : "Scan Order / Bill"}
          </h2>
        </div>
        <p className="text-xs text-[#A2A2B2]">
          The photo goes to Sarvam Document AI for extraction. We do not store your image.
        </p>

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hud-field py-2.5 text-xs file:mr-3 file:rounded file:border-0 file:bg-[#FF1E2D] file:px-3 file:py-1.5 file:font-hud file:text-xs file:font-bold file:uppercase file:text-[#070709]"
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
              <p className="text-xs text-[#FF1E2D]">
                Crop out your name, address, and phone number using the two sliders before scanning.
              </p>
            )}
            <div className="overflow-hidden rounded border border-[#353545]" style={{ clipPath: `inset(${crop[0]}% 0 ${crop[1]}% 0)` }}>
              <img src={preview} alt="Uploaded preview" className="w-full" />
            </div>
            {type === "order" &&
              ["Top", "Bottom"].map((name, i) => (
                <label key={name} className="flex items-center gap-3 text-xs text-[#A2A2B2]">
                  <span className="w-12">{name}</span>
                  <input
                    type="range"
                    min={0}
                    max={45}
                    value={crop[i]}
                    className="flex-1 accent-[#FF1E2D]"
                    onChange={(e) => setCrop(crop.map((c, n) => (n === i ? Number(e.target.value) : c)))}
                  />
                </label>
              ))}
          </div>
        )}

        <button className="btn-crimson w-full" disabled={!file || busy} onClick={run}>
          {busy ? "Reading photo with Sarvam..." : data.t.read}
        </button>

        {error && (
          <p role="alert" className="rounded border border-[#FF1E2D]/60 bg-[#B9101C]/20 p-3 text-xs text-[#F8F8FA]">
            {error}
          </p>
        )}
      </section>

      {menu && (
        <section className="ink-panel space-y-3">
          <p className="text-xs text-[#FF1E2D]">Review crimson-highlighted cells before saving.</p>
          {menu.rows.map((r, i) => (
            <div key={i} className="space-y-2">
              <p className="font-hud text-xs font-bold uppercase tracking-wider text-[#F8F8FA]">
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
          <button className="btn-crimson w-full" onClick={saveMenu}>
            {data.t.saveMenu}
          </button>
        </section>
      )}

      {order && (
        <section className="ink-panel space-y-3">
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
          <div className="flex items-center justify-between rounded border border-[#24242F] bg-[#070709] px-3 py-2.5 text-xs">
            <span className="text-[#A2A2B2]">
              Total: {order.total === null ? "not found" : `₹${order.total}`}
            </span>
            {orderTotal > 0 && (
              <span className="font-mono font-bold text-[#F8F8FA]">
                Balance: ₹{cash.stays} → <span className="text-[#FF1E2D]">₹{Math.max(0, Math.round(cash.stays - orderTotal))}</span>
              </span>
            )}
          </div>
          <button className="btn-crimson w-full" onClick={saveOrder}>
            {data.t.saveOrder} &amp; Deduct Balance
          </button>
        </section>
      )}

      <button className="btn-ghost w-full" onClick={done}>
        {data.t.back}
      </button>
    </div>
  );
}
