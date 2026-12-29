"use client";
import { useState } from "react";
import { niceDate } from "@/lib/client/format";
import { db } from "@/lib/db";
import { money } from "@/lib/engine/money";
import type { AppData } from "./App";
import { IconClose, IconRupee } from "./Icons";

const QUICK_TAGS = ["Snack", "Fruit", "Order", "Chai"] as const;

export default function Money({ data }: { data: AppData }) {
  const { t, today, expenses, settings } = data;
  const m = money(expenses, settings, today);
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");

  const budget = Math.max(1, settings.firstMonth?.date.slice(0, 7) === today.slice(0, 7) ? settings.firstMonth.left : settings.monthlyMoney);
  const leftPct = Math.max(0, Math.min(100, Math.round((Math.max(0, m.stays) / budget) * 100)));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (leftPct / 100) * circumference;

  function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(amount);
    const ok = Number.isFinite(n) && n > 0 && n <= 5000;
    setError(ok ? "" : "Write an amount from ₹1 to ₹5000.");
    if (ok) {
      void db.expenses.put({ id: crypto.randomUUID(), date: today, amount: n, label: label.trim() || "Food" });
      setAmount("");
      setLabel("");
    }
  }

  return (
    <div className="mm-system-enter space-y-4">
      {/* Hero Safe-to-Spend HUD Banner (Claude mockup geometry × Obsidian Cyber HUD) */}
      <section className="mm-border-beam">
        <div className="hud-scanlines flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--mm-cyan)]">
                {t.safe}
              </p>
              <p className="mt-1 font-mono text-4xl font-bold text-white">₹{m.safeToday}</p>
            </div>
            <div className="flex flex-wrap gap-5 text-xs">
              <div>
                <p className="font-hud uppercase tracking-wider text-[var(--mm-text-muted)]">{t.spent}</p>
                <p className="font-mono text-base font-bold text-[var(--mm-amber)]">₹{m.spent}</p>
              </div>
              <div>
                <p className="font-hud uppercase tracking-wider text-[var(--mm-text-muted)]">Spent Today</p>
                <p className="font-mono text-base font-bold text-white">₹{m.spentToday}</p>
              </div>
            </div>
          </div>

          {/* Remaining Monthly Budget Gauge */}
          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
            <svg width="112" height="112" viewBox="0 0 112 112" className="-rotate-90">
              <circle cx="56" cy="56" r={radius} fill="#0B0E14" stroke="#232A38" strokeWidth="8" />
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={leftPct > 25 ? "#B8F229" : "#F59E0B"}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: "stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-base font-bold text-white">₹{m.stays}</span>
              <span className="font-hud text-[9px] uppercase tracking-wider text-[var(--mm-text-secondary)]">
                {t.stays}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Add Expense Card with Quick Tags */}
      <form className="hud-card space-y-3" onSubmit={submitExpense}>
        <div className="flex items-center justify-between">
          <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-white">Add an Expense</h3>
          <IconRupee size={16} className="text-[var(--mm-lime)]" />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <input
            className="hud-field font-mono"
            inputMode="numeric"
            placeholder="Amount (₹)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <input
            className="hud-field"
            placeholder="For what? (e.g. Curd, Eggs, Roll)"
            maxLength={40}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setLabel(tag)}
              className={`mm-tap min-h-10 rounded-full border px-3.5 text-xs font-semibold ${
                label === tag
                  ? "border-[var(--mm-lime)] bg-[var(--mm-lime)]/15 text-[var(--mm-lime)]"
                  : "border-[var(--mm-border-strong)] bg-[var(--mm-bg-void)] text-[var(--mm-text-secondary)] hover:text-white"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <button className="btn-lime w-full text-sm">+ Add Expense</button>
        {error && (
          <p role="alert" className="rounded-lg border border-[var(--mm-amber)]/40 bg-[var(--mm-amber)]/10 px-3 py-2 text-xs text-[var(--mm-amber)]">
            {error}
          </p>
        )}
      </form>

      {/* Expense Ledger */}
      <section className="hud-card space-y-2">
        <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-white">Recent Spend</h3>
        <div className="divide-y divide-[var(--mm-border-subtle)] text-sm">
          {[...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-medium text-white">{e.label}</p>
                <p className="font-mono text-xs text-[var(--mm-text-muted)]">{niceDate(e.date, settings.lang)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-mono font-bold text-[var(--mm-amber)]">₹{e.amount}</span>
                <button
                  aria-label="delete"
                  className="mm-tap flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--mm-border-subtle)] text-[var(--mm-text-secondary)] hover:border-[var(--mm-amber)] hover:text-white"
                  onClick={() => db.expenses.delete(e.id)}
                >
                  <IconClose size={14} />
                </button>
              </div>
            </div>
          ))}
          {!expenses.length && <p className="py-3 text-center text-xs text-[var(--mm-text-muted)]">No expenses recorded yet.</p>}
        </div>
      </section>

      <p className="text-xs text-[var(--mm-text-muted)]">
        Mess fees are already paid, so they are excluded from these numbers.
      </p>
    </div>
  );
}
