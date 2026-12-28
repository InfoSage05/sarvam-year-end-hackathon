import { z } from "zod";
import { DISH } from "@/data";
import { addDays } from "@/lib/date";

export const ACTION_TYPES = ["log_meal", "change_portion", "skip_meal", "log_order", "add_expense", "plan_treat", "start_session", "finish_session", "skip_session", "move_session", "set_reminder", "suggest_food", "show_summary", "ask_user", "out_of_scope"] as const;
export type ActionType = (typeof ACTION_TYPES)[number];

const text = z.string().max(200).nullable();
/** One flat shape, so that the strict JSON schema of the model stays simple. */
export const actionSchema = z.object({
  type: z.enum(ACTION_TYPES),
  day: z.enum(["today", "yesterday", "tomorrow"]).nullable(),
  slot: z.enum(["breakfast", "lunch", "snack", "dinner"]).nullable(),
  dishId: text,
  /** Food units, or minutes for a gym session. */
  qty: z.number().min(0).max(240).nullable(),
  mode: z.enum(["add", "remove", "set"]).nullable(),
  amount: z.number().min(0).max(5000).nullable(),
  label: text,
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  sessionType: z.enum(["upper", "legs", "full", "arms"]).nullable(),
});
export type Action = z.infer<typeof actionSchema>;
export const actionsSchema = z.object({ actions: z.array(actionSchema).max(10), question: z.string().max(200).nullable() });
export type Actions = z.infer<typeof actionsSchema>;

/** The same shape as JSON schema, for the model. */
export const actionsJsonSchema = (() => {
  const nullable = (s: Record<string, unknown>) => ({ anyOf: [s, { type: "null" }] });
  const str = { type: "string" };
  const en = (v: readonly string[]) => ({ type: "string", enum: [...v] });
  const props = {
    type: en(ACTION_TYPES), day: nullable(en(["today", "yesterday", "tomorrow"])), slot: nullable(en(["breakfast", "lunch", "snack", "dinner"])),
    dishId: nullable(str), qty: nullable({ type: "number" }), mode: nullable(en(["add", "remove", "set"])), amount: nullable({ type: "number" }),
    label: nullable(str), time: nullable(str), sessionType: nullable(en(["upper", "legs", "full", "arms"])),
  };
  return {
    type: "object", additionalProperties: false, required: ["actions", "question"],
    properties: { actions: { type: "array", items: { type: "object", additionalProperties: false, required: Object.keys(props), properties: props } }, question: nullable(str) },
  };
})();

const FOOD: ActionType[] = ["log_meal", "change_portion", "log_order"];

/** Removes actions that use unknown dishes. An order can have an unknown dish with a name. */
export function checkActions(a: Actions): { actions: Action[]; rejected: number } {
  const actions = a.actions.map((x) => ({ ...x, dishId: x.dishId || null })).filter((x) => {
    if (x.dishId && !DISH.has(x.dishId)) return false;
    if (["log_meal", "change_portion"].includes(x.type) && !x.dishId) return false;
    if (x.type === "log_order" && !x.dishId && !x.label) return false;
    if (FOOD.includes(x.type) && (x.qty ?? 0) > 12) return false;
    if (x.type === "add_expense" && !x.amount) return false;
    return true;
  });
  return { actions, rejected: a.actions.length - actions.length };
}

/**
 * "Kal" is resolved by the model into yesterday or tomorrow. Code makes the date.
 * A log cannot be in the future and a plan cannot be in the past, so code corrects a wrong "kal".
 */
export function actionDate(a: Action, today: string): string {
  let day = a.day;
  if (day === "tomorrow" && [...FOOD, "add_expense", "finish_session"].includes(a.type)) day = "yesterday";
  else if (day === "yesterday" && ["plan_treat", "move_session"].includes(a.type)) day = "tomorrow";
  return day === "yesterday" ? addDays(today, -1) : day === "tomorrow" ? addDays(today, 1) : today;
}
