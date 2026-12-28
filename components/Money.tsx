"use client";
import { useState } from "react";
import { niceDate } from "@/lib/client/format";
import { db } from "@/lib/db";
import { money } from "@/lib/engine/money";
import type { AppData } from "./App";

export default function Money({ data }: { data: AppData }) {
  const { t, today, expenses, settings } = data;
  const m = money(expenses, settings, today);
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  return (
    <div className="space-y-3">
      <section className="card grid grid-cols-3 text-center">
        <div><p className="muted">{t.spent}</p><b>₹{m.spent}</b></div>
        <div><p className="muted">{t.stays}</p><b>₹{m.stays}</b></div>
        <div><p className="muted">{t.safe}</p><b>₹{m.safeToday}</b></div>
      </section>
      <form className="card flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = Number(amount); const ok = n > 0 && n <= 5000; setError(ok ? "" : "Write an amount from ₹1 to ₹5000."); if (ok) { void db.expenses.put({ id: crypto.randomUUID(), date: today, amount: n, label: label || "Food" }); setAmount(""); setLabel(""); } }}>
        <input className="field" inputMode="numeric" placeholder="₹" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <input className="field" placeholder="For what?" maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} />
        <button className="btn">+</button>
      </form>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <section className="card text-sm">
        {[...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map((e) => (
          <p key={e.id} className="flex justify-between border-b py-2"><span>{niceDate(e.date, settings.lang)} · {e.label}</span><span className="shrink-0">₹{e.amount} <button aria-label="delete" className="px-3" onClick={() => db.expenses.delete(e.id)}>✕</button></span></p>
        ))}
        {!expenses.length && <p className="muted">No money is recorded.</p>}
      </section>
      <p className="muted">Mess fees are already paid, so they are not in these numbers.</p>
    </div>
  );
}
