"use client";
import { useState } from "react";
import { InkUnderline } from "@/components/InkPrimitives";
import { dispatchLocalNotification, requestBrowserNotificationPermission } from "@/lib/client/notifications";
import { evaluateGoals } from "@/lib/engine/goals";
import type { Expense, GoalConfig, GymSession, MealLog, Profile } from "@/lib/types";

export function GoalsPanel({
  today,
  goals,
  meals,
  sessions,
  expenses,
  profile,
  onSaveGoals,
}: {
  today: string;
  goals: GoalConfig;
  meals: MealLog[];
  sessions: GymSession[];
  expenses: Expense[];
  profile?: Profile;
  onSaveGoals: (next: GoalConfig) => Promise<void>;
}) {
  const [draft, setDraft] = useState<GoalConfig>(goals);
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState("");

  const progress = evaluateGoals({ today, goals, meals, sessions, expenses, profile });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await onSaveGoals(draft);
    setEditing(false);
    setStatus("Weekly and monthly goals saved.");
  }

  async function enableAlerts() {
    const perm = await requestBrowserNotificationPermission();
    if (perm === "granted") {
      await dispatchLocalNotification(
        "MessMacro Alerts Active",
        "You will get reminders when targets are open and at the end of each week and month.",
        "messmacro-test",
      );
      setStatus("Browser notifications enabled.");
    } else {
      setStatus("Browser alerts blocked or unsupported. In-app HUD notifications remain active.");
    }
  }

  return (
    <section className="ink-panel space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-hud text-[11px] uppercase tracking-[0.18em] text-[#FF1E2D]">
            WEEKLY &amp; MONTHLY DIRECTIVES
          </p>
          <h2 className="font-hud text-xl font-black uppercase tracking-wider text-[#F8F8FA]">
            Goal Command
          </h2>
          <InkUnderline className="mt-1 h-2 w-28" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={enableAlerts} className="btn-outline-crimson min-h-[38px] px-3 py-1.5 text-xs">
            Enable Alerts
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft(goals);
              setEditing((v) => !v);
            }}
            className="btn-ghost min-h-[38px] px-3 py-1.5 text-xs"
          >
            {editing ? "Close" : "Edit Goals"}
          </button>
        </div>
      </div>

      {status && <p className="rounded border border-[#FF1E2D]/40 bg-[#0A0A0E] px-3 py-2 text-xs text-[#F8F8FA]">{status}</p>}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded border border-[#24242F] bg-[#0A0A0E] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-hud text-xs font-bold uppercase tracking-wider text-[#FF1E2D]">Weekly Targets</span>
            <span className="font-mono text-[10px] text-[#A2A2B2]">End-of-week alert: {goals.notifyEndOfWeek ? "ON" : "OFF"}</span>
          </div>
          <GoalBar label="Gym sessions" value={progress.weekly.gymDone} max={progress.weekly.gymTarget} unit="sessions" />
          <GoalBar label="Protein target days" value={progress.weekly.proteinDays} max={progress.weekly.proteinDaysTarget} unit="days" />
          <GoalBar
            label="Spend cap"
            value={progress.weekly.spent}
            max={progress.weekly.spendCap}
            unit="₹"
            invertWarning
          />
        </div>

        <div className="rounded border border-[#24242F] bg-[#0A0A0E] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-hud text-xs font-bold uppercase tracking-wider text-[#F8F8FA]">Monthly Targets</span>
            <span className="font-mono text-[10px] text-[#A2A2B2]">End-of-month alert: {goals.notifyEndOfMonth ? "ON" : "OFF"}</span>
          </div>
          <GoalBar label="Gym sessions" value={progress.monthly.gymDone} max={progress.monthly.gymTarget} unit="sessions" />
          <GoalBar label="Protein target days" value={progress.monthly.proteinDays} max={progress.monthly.proteinDaysTarget} unit="days" />
          <GoalBar
            label="Spend cap"
            value={progress.monthly.spent}
            max={progress.monthly.spendCap}
            unit="₹"
            invertWarning
          />
        </div>
      </div>

      {editing && (
        <form onSubmit={save} className="space-y-3 rounded border border-[#FF1E2D]/40 bg-[#0A0A0E] p-4 mm-system-enter">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs text-[#A2A2B2]">
              Weekly gym target
              <input
                type="number"
                min={1}
                max={7}
                value={draft.weeklyGymTarget}
                onChange={(e) => setDraft({ ...draft, weeklyGymTarget: Number(e.target.value) })}
                className="hud-field mt-1 font-mono text-sm"
              />
            </label>
            <label className="text-xs text-[#A2A2B2]">
              Weekly protein days
              <input
                type="number"
                min={1}
                max={7}
                value={draft.weeklyProteinDaysTarget}
                onChange={(e) => setDraft({ ...draft, weeklyProteinDaysTarget: Number(e.target.value) })}
                className="hud-field mt-1 font-mono text-sm"
              />
            </label>
            <label className="text-xs text-[#A2A2B2]">
              Weekly spend cap (₹)
              <input
                type="number"
                min={100}
                max={100000}
                value={draft.weeklySpendCap}
                onChange={(e) => setDraft({ ...draft, weeklySpendCap: Number(e.target.value) })}
                className="hud-field mt-1 font-mono text-sm"
              />
            </label>
            <label className="text-xs text-[#A2A2B2]">
              Monthly gym target
              <input
                type="number"
                min={1}
                max={31}
                value={draft.monthlyGymTarget}
                onChange={(e) => setDraft({ ...draft, monthlyGymTarget: Number(e.target.value) })}
                className="hud-field mt-1 font-mono text-sm"
              />
            </label>
            <label className="text-xs text-[#A2A2B2]">
              Monthly protein days
              <input
                type="number"
                min={1}
                max={31}
                value={draft.monthlyProteinDaysTarget}
                onChange={(e) => setDraft({ ...draft, monthlyProteinDaysTarget: Number(e.target.value) })}
                className="hud-field mt-1 font-mono text-sm"
              />
            </label>
            <label className="text-xs text-[#A2A2B2]">
              Monthly spend cap (₹)
              <input
                type="number"
                min={300}
                max={500000}
                value={draft.monthlySpendCap}
                onChange={(e) => setDraft({ ...draft, monthlySpendCap: Number(e.target.value) })}
                className="hud-field mt-1 font-mono text-sm"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#F8F8FA]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.notifyMissedDaily}
                onChange={(e) => setDraft({ ...draft, notifyMissedDaily: e.target.checked })}
                className="h-4 w-4 accent-[#FF1E2D]"
              />
              Alert when daily target is open
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.notifyEndOfWeek}
                onChange={(e) => setDraft({ ...draft, notifyEndOfWeek: e.target.checked })}
                className="h-4 w-4 accent-[#FF1E2D]"
              />
              End-of-week reminder (Sunday)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.notifyEndOfMonth}
                onChange={(e) => setDraft({ ...draft, notifyEndOfMonth: e.target.checked })}
                className="h-4 w-4 accent-[#FF1E2D]"
              />
              End-of-month reminder
            </label>
          </div>

          <button type="submit" className="btn-crimson w-full sm:w-auto text-xs">
            Save Goal Targets
          </button>
        </form>
      )}
    </section>
  );
}

function GoalBar({
  label,
  value,
  max,
  unit,
  invertWarning,
}: {
  label: string;
  value: number;
  max: number;
  unit: string;
  invertWarning?: boolean;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const over = invertWarning && value > max;
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="text-[#A2A2B2]">{label}</span>
        <span className={`font-mono font-semibold ${over ? "text-[#FF1E2D]" : "text-[#F8F8FA]"}`}>
          {unit === "₹" ? `₹${value} / ₹${max}` : `${value} / ${max} ${unit}`}
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-sm bg-[#17171F]">
        <div
          className={`h-full transition-all duration-500 ${over ? "bg-[#FF1E2D]" : "mm-xp-bar-fill"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
