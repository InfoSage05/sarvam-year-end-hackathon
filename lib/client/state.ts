import { DISH, TABLE } from "@/data";
import { DEFAULT_SETTINGS } from "@/data/sample";
import { addDays, isoDate, weekday } from "@/lib/date";
import { habit, type DayRecord } from "@/lib/engine/habit";
import { burned } from "@/lib/engine/gym";
import { money } from "@/lib/engine/money";
import { allowed } from "@/lib/engine/planner";
import { add, mid, sumItems, targets, zero } from "@/lib/engine/nutrition";
import { SLOTS, type Expense, type GymSession, type LogItem, type MealLog, type Menu, type Profile, type Settings, type Slot } from "@/lib/types";

export const currentSlot = (d = new Date()): Slot => { const h = d.getHours(); return h < 11 ? "breakfast" : h < 16 ? "lunch" : h < 19 ? "snack" : "dinner"; };

/** The default portion is the middle value of the last 5 logs of that dish. */
export function usualQty(dishId: string, meals: MealLog[]): number {
  const last = [...meals].sort((a, b) => b.createdAt - a.createdAt).flatMap((m) => m.items.filter((i) => i.dishId === dishId)).slice(0, 5).map((i) => i.qty).sort((a, b) => a - b);
  return last.length ? last[Math.floor(last.length / 2)]! : (DISH.get(dishId)?.usualQty ?? 1);
}
export const menuItems = (menu: Menu | undefined, date: string, slot: Slot, meals: MealLog[]): LogItem[] =>
  (menu?.[weekday(date)]?.[slot] ?? []).map((dishId) => ({ dishId, qty: usualQty(dishId, meals) }));

/** The user does not eat a menu dish that is against the diet, an allergy or the block list. */
function willEat(dishId: string, profile?: Profile): boolean {
  const dish = DISH.get(dishId);
  // A Jain mess cooks without onion and potato, so our recipe cannot remove a menu dish for that.
  return !!dish && (!profile || allowed(dish, { ...profile, diet: profile.diet === "jain" ? "veg" : profile.diet }, TABLE));
}

export const mealId = (date: string, slot: Slot) => `${date}-${slot}`;

export function daySummary(date: string, data: { meals: MealLog[]; menu?: Menu; profile?: Profile; sessions: GymSession[]; expenses: Expense[]; settings?: Settings }) {
  const settings = data.settings ?? DEFAULT_SETTINGS;
  const logged = data.meals.filter((m) => m.date === date && !m.skipped);
  const eaten = logged.reduce((acc, m) => add(acc, sumItems(m.items, DISH, TABLE)), zero());
  // Meals that are not logged yet, as the menu says. An outside meal replaced the slot already.
  const done = new Set(data.meals.filter((m) => m.date === date).map((m) => m.slot));
  const expected = SLOTS.filter((s) => !done.has(s)).reduce((acc, s) => add(acc, sumItems(menuItems(data.menu, date, s, data.meals).filter((i) => willEat(i.dishId, data.profile)), DISH, TABLE)), zero());
  const t = data.profile ? targets(data.profile) : null;
  const gap = t ? Math.max(0, Math.round(t.protein - mid(eaten.protein) - mid(expected.protein))) : 0;
  const kcalRoom = t ? Math.max(0, t.kcal.hi - mid(eaten.kcal) - mid(expected.kcal)) : 900;
  const today = data.sessions.filter((s) => s.date === date && s.status === "done");
  const minutes = today.reduce((s, x) => s + (x.minutes ?? 0), 0);
  const burn = today.reduce((acc, x) => { const b = burned(x.type, data.profile?.weightKg ?? 65, x.minutes ?? 0, settings.place); return acc + (b.lo + b.hi) / 2; }, 0);
  const cash = money(data.expenses, settings, date);
  return { eaten, expected, targets: t, gap, kcalRoom, minutes, burn: Math.round(burn), money: cash, loggedSlots: done };
}

export function weekHabit(today: string, data: Parameters<typeof daySummary>[1]) {
  const days: DayRecord[] = Array.from({ length: 7 }, (_, i) => addDays(today, -i)).map((date) => {
    const meals = data.meals.filter((m) => m.date === date);
    const n = meals.filter((m) => !m.skipped).reduce((acc, m) => add(acc, sumItems(m.items, DISH, TABLE)), zero());
    const slots = new Set(meals.map((m) => m.slot));
    return {
      date,
      full: ["breakfast", "lunch", "dinner"].every((s) => slots.has(s as Slot)),
      protein: mid(n.protein), kcal: mid(n.kcal),
      produce: meals.some((m) => !m.skipped && m.items.some((i) => {
        const d = DISH.get(i.dishId);
        if (!d) return false;
        return d.kind === "fruit" || i.dishId === "salad" || /dal|sambar|chole|rajma/.test(i.dishId) || d.ingredients.some(([x]) => ["banana", "guava", "apple", "papaya", "orange", "watermelon", "amla", "mixed-veg", "spinach", "cauliflower", "dal", "chana", "rajma"].includes(x));
      })),
    };
  });
  const settings = data.settings ?? DEFAULT_SETTINGS;
  const sessionsDone = data.sessions.filter((s) => s.status === "done" && s.date > addDays(today, -7) && s.date <= today).length;
  const weekSpent = data.expenses.filter((e) => e.date > addDays(today, -7) && e.date <= today).reduce((s, e) => s + e.amount, 0);
  return habit({ days, targets: data.profile ? targets(data.profile) : null, sessionsDone, treatDate: settings.treatDate, money: settings.monthlyMoney ? { spent: weekSpent, plan: (settings.monthlyMoney * 7) / 30 } : undefined });
}
export { isoDate };
