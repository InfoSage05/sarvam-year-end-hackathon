"use client";
import { useState } from "react";
import { CyberScrambleText } from "@/components/CyberTransition";
import { InkBrushDivider, InkUnderline } from "@/components/InkPrimitives";
import { niceDate } from "@/lib/client/format";
import {
  buildUpiUri,
  createDemoUpiPayment,
  DEFAULT_UPI_CONFIG,
  markPendingUpiPayment,
  providerLabel,
} from "@/lib/client/upi";
import { db, setKv } from "@/lib/db";
import { money } from "@/lib/engine/money";
import type { PendingUpiPayment, UpiProvider } from "@/lib/types";
import type { AppData } from "./App";
import { IconClose, IconRupee, IconScan } from "./Icons";

const QUICK_TAGS = ["Snack", "Fruit", "Order", "Chai"] as const;

export default function Money({
  data,
  onBalanceUpdated,
  onTriggerUpiModal,
  onOpenScan,
}: {
  data: AppData;
  onBalanceUpdated?: (message: string) => void;
  onTriggerUpiModal?: (payment: PendingUpiPayment) => void;
  onOpenScan?: () => void;
}) {
  const { t, today, expenses, settings } = data;
  const m = money(expenses, settings, today);
  const upi = data.upi ?? DEFAULT_UPI_CONFIG;

  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");

  const [upiMerchant, setUpiMerchant] = useState("");
  const [upiVpa, setUpiVpa] = useState(upi.defaultVpa ?? "");
  const [upiAmount, setUpiAmount] = useState("");

  const budget = Math.max(
    1,
    settings.firstMonth?.date.slice(0, 7) === today.slice(0, 7) ? settings.firstMonth.left : settings.monthlyMoney,
  );
  const leftPct = Math.max(0, Math.min(100, Math.round((Math.max(0, m.stays) / budget) * 100)));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (leftPct / 100) * circumference;

  const previewAmount = Number(amount) > 0 ? Number(amount) : 0;
  const projectedStays = Math.max(0, Math.round(m.stays - previewAmount));

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(amount);
    const ok = Number.isFinite(n) && n > 0 && n <= 5000;
    setError(ok ? "" : "Write an amount from ₹1 to ₹5000.");
    if (ok) {
      const cleanLabel = label.trim() || "Food";
      await db.expenses.put({ id: crypto.randomUUID(), date: today, amount: n, label: cleanLabel });
      const nextStays = Math.max(0, Math.round(m.stays - n));
      onBalanceUpdated?.(`Deducted ₹${n} (${cleanLabel}). Remaining balance: ₹${nextStays}.`);
      setAmount("");
      setLabel("");
    }
  }

  async function selectProvider(provider: UpiProvider) {
    await setKv("upi", { ...upi, provider, defaultVpa: upiVpa.trim() });
  }

  function launchUpiPayment(e: React.FormEvent) {
    e.preventDefault();
    const merchant = upiMerchant.trim() || "Hostel Food Vendor";
    const parsedAmt = Number(upiAmount) > 0 ? Number(upiAmount) : undefined;
    const pending: PendingUpiPayment = {
      id: `upi_${Date.now()}`,
      provider: upi.provider,
      merchant,
      amount: parsedAmt,
      startedAt: Date.now(),
      note: "Hostel food payment",
    };
    markPendingUpiPayment(pending);
    const uri = buildUpiUri({
      vpa: upiVpa.trim(),
      merchantName: merchant,
      amount: parsedAmt,
      provider: upi.provider,
      note: "Food bill",
    });
    window.location.href = uri;
  }

  return (
    <div className="mm-system-enter space-y-4">
      {/* Hero Safe-to-Spend Cyberpunk Ink Banner */}
      <section className="mm-border-beam">
        <div className="hud-scanlines flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#FF1E2D]">{t.safe}</p>
              <p className="mt-1 font-mono text-4xl font-black text-[#F8F8FA]">₹{m.safeToday}</p>
            </div>
            <InkBrushDivider className="h-2 w-48" />
            <div className="flex flex-wrap gap-5 text-xs">
              <div>
                <p className="font-hud uppercase tracking-wider text-[#A2A2B2]">{t.spent}</p>
                <p className="font-mono text-base font-bold text-[#FF1E2D]">₹{m.spent}</p>
              </div>
              <div>
                <p className="font-hud uppercase tracking-wider text-[#A2A2B2]">Spent Today</p>
                <p className="font-mono text-base font-bold text-[#F8F8FA]">₹{m.spentToday}</p>
              </div>
            </div>
          </div>

          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
            <svg width="112" height="112" viewBox="0 0 112 112" className="-rotate-90">
              <circle cx="56" cy="56" r={radius} fill="#070709" stroke="#24242F" strokeWidth="8" />
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={leftPct > 25 ? "#FF1E2D" : "#F8F8FA"}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: "stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-base font-bold text-[#F8F8FA]">₹{m.stays}</span>
              <span className="font-hud text-[9px] uppercase tracking-wider text-[#A2A2B2]">{t.stays}</span>
            </div>
          </div>
        </div>
      </section>

      {/* PhonePe / GPay UPI Food Payment Integration */}
      <section className="ink-panel-crimson space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-hud text-[11px] uppercase tracking-[0.18em] text-[#FF1E2D]">
              UPI FOOD LINK // PHONEPE &amp; GPAY
            </p>
            <h3 className="cyber-title text-xl text-[#F8F8FA]">
              <CyberScrambleText text="AUTO-PROMPT BILL AFTER FOOD PAYMENT" />
            </h3>
            <InkUnderline className="mt-1 h-2 w-32" />
          </div>
          <button
            type="button"
            onClick={() => onTriggerUpiModal?.(createDemoUpiPayment(upi.provider))}
            className="btn-outline-crimson min-h-[38px] px-3 py-1.5 text-xs"
          >
            Simulate UPI Food Payment
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#A2A2B2]">
          Pick PhonePe or Google Pay. When you pay a food vendor from here and return to MessMacro, a pop-up asks for the bill and deducts it from your balance automatically.
        </p>

        <div className="grid grid-cols-3 gap-2">
          {(["phonepe", "gpay", "any"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => selectProvider(p)}
              className={`mm-tap min-h-[40px] rounded border font-hud text-xs font-bold uppercase tracking-wider ${
                upi.provider === p
                  ? "border-[#FF1E2D] bg-[#FF1E2D] text-[#070709]"
                  : "border-[#353545] bg-[#070709] text-[#A2A2B2] hover:text-[#F8F8FA]"
              }`}
            >
              {providerLabel(p)}
            </button>
          ))}
        </div>

        <form onSubmit={launchUpiPayment} className="grid gap-2 sm:grid-cols-3">
          <input
            value={upiMerchant}
            onChange={(e) => setUpiMerchant(e.target.value)}
            placeholder="Vendor / Restaurant"
            className="hud-field text-xs"
          />
          <input
            value={upiVpa}
            onChange={(e) => setUpiVpa(e.target.value)}
            placeholder="Vendor UPI ID (optional)"
            className="hud-field text-xs"
          />
          <input
            type="number"
            inputMode="numeric"
            value={upiAmount}
            onChange={(e) => setUpiAmount(e.target.value)}
            placeholder="Amount ₹ (optional)"
            className="hud-field font-mono text-xs"
          />
          <button type="submit" className="btn-crimson sm:col-span-2 text-xs">
            Pay Food Vendor via {providerLabel(upi.provider)}
          </button>
          {onOpenScan && (
            <button type="button" onClick={onOpenScan} className="btn-ghost text-xs">
              <IconScan size={15} /> Scan Bill
            </button>
          )}
        </form>
      </section>

      {/* Add Expense Card with Auto-Deduction Preview */}
      <form className="ink-panel space-y-3" onSubmit={submitExpense}>
        <div className="flex items-center justify-between">
          <h3 className="font-hud text-sm font-black uppercase tracking-wider text-[#F8F8FA]">
            Add Bill / Expense (Auto-Deducts Balance)
          </h3>
          <IconRupee size={16} className="text-[#FF1E2D]" />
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

        {previewAmount > 0 && (
          <div className="flex items-center justify-between rounded border border-[#FF1E2D]/45 bg-[#070709] px-3 py-2 text-xs">
            <span className="text-[#A2A2B2]">Updated balance after saving</span>
            <span className="font-mono font-bold text-[#F8F8FA]">
              ₹{m.stays} → <span className="text-[#FF1E2D]">₹{projectedStays}</span>
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {QUICK_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setLabel(tag)}
              className={`mm-tap min-h-9 rounded border px-3.5 text-xs font-semibold ${
                label === tag
                  ? "border-[#FF1E2D] bg-[#FF1E2D]/18 text-[#F8F8FA]"
                  : "border-[#353545] bg-[#070709] text-[#A2A2B2] hover:text-[#F8F8FA]"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <button className="btn-crimson w-full text-sm">+ Save Bill &amp; Deduct Balance</button>
        {error && (
          <p role="alert" className="rounded border border-[#FF1E2D]/60 bg-[#B9101C]/20 px-3 py-2 text-xs text-[#F8F8FA]">
            {error}
          </p>
        )}
      </form>

      {/* Expense Ledger */}
      <section className="ink-panel space-y-2">
        <h3 className="font-hud text-sm font-black uppercase tracking-wider text-[#F8F8FA]">Recent Spend</h3>
        <div className="divide-y divide-[#24242F] text-sm">
          {[...expenses]
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 30)
            .map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#F8F8FA]">{e.label}</p>
                  <p className="font-mono text-xs text-[#767687]">{niceDate(e.date, settings.lang)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono font-bold text-[#FF1E2D]">-₹{e.amount}</span>
                  <button
                    aria-label="delete"
                    className="mm-tap flex h-9 w-9 items-center justify-center rounded border border-[#24242F] text-[#A2A2B2] hover:border-[#FF1E2D] hover:text-[#F8F8FA]"
                    onClick={() => db.expenses.delete(e.id)}
                  >
                    <IconClose size={14} />
                  </button>
                </div>
              </div>
            ))}
          {!expenses.length && <p className="py-3 text-center text-xs text-[#767687]">No expenses recorded yet.</p>}
        </div>
      </section>

      <p className="text-xs text-[#767687]">
        Mess fees are already paid, so they are excluded from these numbers.
      </p>
    </div>
  );
}
