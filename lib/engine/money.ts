import type { Expense, Settings } from "@/lib/types";
import { daysInMonth, parseDate } from "@/lib/date";

export interface Money { spent: number; spentToday: number; stays: number; safeToday: number }

export function money(expenses: Expense[], settings: Settings, today: string): Money {
  const month = today.slice(0, 7);
  const first = settings.firstMonth?.date.slice(0, 7) === month ? settings.firstMonth : undefined;
  const budget = Math.max(0, first ? first.left : settings.monthlyMoney);
  const from = first ? first.date : `${month}-01`;
  const inRange = expenses.filter((e) => e.date >= from && e.date <= today);
  const spent = inRange.reduce((s, e) => s + e.amount, 0);
  const spentToday = inRange.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);
  const daysLeft = Math.max(1, daysInMonth(today) - parseDate(today).getDate() + 1);
  const safeToday = Math.max(0, (budget - (spent - spentToday)) / daysLeft - spentToday);
  return { spent, spentToday, stays: budget - spent, safeToday: Math.floor(safeToday) };
}
