"use client";
import { useState } from "react";
import { BODY_PART_LABELS, planTotalMinutes } from "@/data/exercises";
import type { DayGymPlan, GymCrossCheck } from "@/lib/types";
import { IconCheck, IconClose, IconDumbbell } from "./Icons";
import { WebCoach } from "./WebCoach";

export function GymCrossCheckModal({
  today,
  plan,
  existing,
  onSave,
  onClose,
}: {
  today: string;
  plan: DayGymPlan;
  existing?: GymCrossCheck;
  onSave: (check: GymCrossCheck) => Promise<void> | void;
  onClose: () => void;
}) {
  const [checked, setChecked] = useState<string[]>(existing?.checkedIds ?? []);
  const [busy, setBusy] = useState(false);

  function toggle(id: string) {
    setChecked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function submit(mode: "done" | "partial" | "skipped") {
    setBusy(true);
    const ids = mode === "done" ? plan.exercises.map((e) => e.id) : mode === "skipped" ? [] : checked;
    const status: GymCrossCheck["status"] =
      mode === "skipped"
        ? "skipped"
        : ids.length >= plan.exercises.length && plan.exercises.length > 0
          ? "done"
          : ids.length > 0
            ? "partial"
            : "skipped";
    await onSave({
      date: today,
      checkedIds: ids,
      status,
      completedAt: Date.now(),
    });
    setBusy(false);
    onClose();
  }

  const totalMin = planTotalMinutes(plan);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="End-of-day gym cross-check"
    >
      <div className="mm-border-beam mm-system-enter w-full max-w-md">
        <div className="hud-scanlines max-h-[88dvh] space-y-4 overflow-y-auto p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <WebCoach variant="badge" size={40} state="speaking" />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF1E2D]">
                  END-OF-DAY CROSS-CHECK // {today}
                </p>
                <h2 className="cyber-title text-xl text-[#F8F8FA]">{plan.label}</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded border border-[#353545] text-[#A2A2B2] hover:border-[#FF1E2D] hover:text-[#F8F8FA]"
            >
              <IconClose size={16} />
            </button>
          </div>

          <p className="text-xs text-[#A2A2B2]">
            Did you finish today&apos;s scheduled exercises ({totalMin} min total)? Check each movement you completed.
          </p>

          <div className="space-y-2">
            {plan.exercises.map((ex) => {
              const on = checked.includes(ex.id);
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => toggle(ex.id)}
                  className={`mm-tap flex w-full items-center justify-between gap-2 rounded border px-3 py-2.5 text-left transition ${
                    on
                      ? "border-[#FF1E2D] bg-[#FF1E2D]/15 text-[#F8F8FA]"
                      : "border-[#24242F] bg-[#070709] text-[#A2A2B2] hover:border-[#353545]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        on ? "border-[#FF1E2D] bg-[#FF1E2D] text-[#070709]" : "border-[#353545]"
                      }`}
                    >
                      {on && <IconCheck size={13} />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#F8F8FA]">{ex.name}</p>
                      <p className="font-mono text-[10px] uppercase text-[#A2A2B2]">
                        {BODY_PART_LABELS[ex.bodyPart]} · {ex.sets} × {ex.reps} · {ex.minutes}m
                      </p>
                    </div>
                  </div>
                  <IconDumbbell size={15} className={on ? "text-[#FF1E2D]" : "text-[#353545]"} />
                </button>
              );
            })}
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => submit("done")}
              className="btn-crimson w-full text-xs"
            >
              <IconCheck size={16} /> Yes, Completed All ({plan.exercises.length}/{plan.exercises.length})
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy || checked.length === 0}
                onClick={() => submit("partial")}
                className="btn-outline-crimson text-xs disabled:opacity-45"
              >
                Save Checked ({checked.length})
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => submit("skipped")}
                className="btn-ghost text-xs"
              >
                Rest / Skip Today
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
