"use client";
import { useState } from "react";
import { providerLabel } from "@/lib/client/upi";
import type { PendingUpiPayment } from "@/lib/types";

export function UpiBillModal({
  payment,
  currentBalance,
  onSaveBill,
  onOpenScan,
  onClose,
}: {
  payment: PendingUpiPayment;
  currentBalance: number;
  onSaveBill: (amount: number, label: string) => Promise<void>;
  onOpenScan: () => void;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(payment.amount ? String(payment.amount) : "");
  const [label, setLabel] = useState(payment.merchant || "Food vendor");
  const [busy, setBusy] = useState(false);

  const numericAmount = Math.max(0, Number(amount) || 0);
  const projectedBalance = Math.max(0, Math.round(currentBalance - numericAmount));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (numericAmount <= 0) return;
    setBusy(true);
    try {
      await onSaveBill(numericAmount, label.trim() || "UPI Food Bill");
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Log UPI food bill"
    >
      <div className="ink-panel-crimson w-full max-w-md space-y-4 mm-system-enter">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="ink-badge">
              <span>{providerLabel(payment.provider)} FOOD PAYMENT DETECTED</span>
            </span>
            <h2 className="mt-2 font-hud text-xl font-black uppercase tracking-wider text-[#F8F8FA]">
              Add Bill &amp; Update Balance
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost min-h-[36px] px-2.5 py-1 text-xs"
            aria-label="Close UPI bill popup"
          >
            ✕
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#A2A2B2]">
          Confirm the food bill from {providerLabel(payment.provider)}. Saving this bill deducts the amount from your remaining monthly balance automatically.
        </p>

        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <label className="text-xs text-[#A2A2B2]">
              Bill Amount (₹)
              <input
                type="number"
                inputMode="numeric"
                min={1}
                step="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="140"
                className="hud-field mt-1 font-mono text-base font-bold"
              />
            </label>
            <label className="text-xs text-[#A2A2B2]">
              Vendor / Restaurant
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Night Canteen"
                className="hud-field mt-1 text-sm"
              />
            </label>
          </div>

          <div className="flex items-center justify-between rounded border border-[#24242F] bg-[#070709] px-3 py-2.5 text-xs">
            <span className="text-[#A2A2B2]">Balance after deduction</span>
            <span className="font-mono text-sm font-bold text-[#F8F8FA]">
              ₹{Math.round(currentBalance)} → <span className="text-[#FF1E2D]">₹{projectedBalance}</span>
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy || numericAmount <= 0} className="btn-crimson flex-1 text-xs">
              {busy ? "Saving..." : "Save & Deduct Balance"}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenScan();
              }}
              className="btn-outline-crimson text-xs"
            >
              Scan Receipt
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
