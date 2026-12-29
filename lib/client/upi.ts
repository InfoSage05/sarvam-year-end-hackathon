import type { PendingUpiPayment, UpiConfig, UpiProvider } from "@/lib/types";

const STORAGE_KEY = "messmacro_pending_upi_v1";

export const DEFAULT_UPI_CONFIG: UpiConfig = {
  enabled: true,
  provider: "phonepe",
  defaultVpa: "",
  autoAskBillOnReturn: true,
};

export function providerLabel(provider: UpiProvider): string {
  if (provider === "phonepe") return "PhonePe";
  if (provider === "gpay") return "Google Pay";
  return "UPI App";
}

export function normalizeRupees(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount * 100) / 100;
}

export function buildUpiUri(input: {
  vpa: string;
  merchantName: string;
  amount?: number;
  note?: string;
  provider?: UpiProvider;
}): string {
  const pa = input.vpa.trim();
  const pn = input.merchantName.trim() || "Food Vendor";
  const params = new URLSearchParams();
  if (pa) params.set("pa", pa);
  params.set("pn", pn);
  const cleanAmount = input.amount ? normalizeRupees(input.amount) : 0;
  if (cleanAmount > 0) params.set("am", cleanAmount.toFixed(2));
  params.set("cu", "INR");
  params.set("tn", (input.note?.trim() || "Hostel food payment").slice(0, 60));

  const query = params.toString();
  if (input.provider === "phonepe") return `phonepe://pay?${query}`;
  if (input.provider === "gpay") return `tez://upi/pay?${query}`;
  return `upi://pay?${query}`;
}

export function markPendingUpiPayment(payment: PendingUpiPayment): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payment));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function readPendingUpiPayment(minElapsedMs = 1500, now = Date.now()): PendingUpiPayment | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingUpiPayment;
    if (!parsed || typeof parsed.startedAt !== "number") return null;
    if (now - parsed.startedAt < minElapsedMs) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingUpiPayment(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function createDemoUpiPayment(provider: UpiProvider): PendingUpiPayment {
  return {
    id: `upi_demo_${Date.now()}`,
    provider,
    merchant: provider === "gpay" ? "Campus Night Canteen" : "Hostel Juice & Roll Corner",
    amount: 140,
    startedAt: Date.now() - 3000,
    note: "Food order payment",
  };
}
