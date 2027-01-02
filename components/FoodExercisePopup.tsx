"use client";
import { BODY_PART_LABELS } from "@/data/exercises";
import type { DayGymPlan } from "@/lib/types";
import { ExerciseVisual, getFormCue } from "./ExerciseVisual";
import { IconBolt, IconClose, IconDumbbell, IconFlame } from "./Icons";
import { WebCoach } from "./WebCoach";

export interface FoodExercisePopupProps {
  plan: DayGymPlan;
  kcalLogged: number;
  proteinLogged: number;
  proteinTarget: number;
  mealsCount: number;
  onStartGym: () => void;
  onClose: () => void;
}

type FuelTier = "low" | "moderate" | "high";

function resolveFuelPlan(
  kcalLogged: number,
  proteinLogged: number,
  proteinTarget: number,
  mealsCount: number,
  plan: DayGymPlan,
): {
  tier: FuelTier;
  badge: string;
  headline: string;
  reason: string;
  fuelTip: string;
  setAdjust: (sets: number) => number;
  repHint: (reps: string) => string;
  minAdjust: (mins: number) => number;
} {
  const ratio = proteinTarget > 0 ? proteinLogged / proteinTarget : 0;

  if (mealsCount === 0 || (kcalLogged < 600 && proteinLogged < 25)) {
    return {
      tier: "low",
      badge: "LIGHT FUEL MODE",
      headline: "Keep it smart & controlled today",
      reason: `You have logged ~${Math.round(kcalLogged)} kcal and ~${Math.round(proteinLogged)}g protein so far. Heavy max-out sets on low fuel can leave you drained.`,
      fuelTip: "Quick pre-workout boost: 1 banana + roasted chana, or 2 boiled eggs / curd before stepping into the gym.",
      setAdjust: (s) => Math.max(2, s - 1),
      repHint: (r) => `${r} (easy)`,
      minAdjust: (m) => Math.max(4, Math.round(m * 0.75)),
    };
  }

  if (kcalLogged >= 1350 || ratio >= 0.6) {
    return {
      tier: "high",
      badge: "PEAK FUEL MODE",
      headline: `Full power ${plan.label} session!`,
      reason: `Great fueling — ~${Math.round(kcalLogged)} kcal and ~${Math.round(proteinLogged)}g protein (${Math.round(ratio * 100)}% of target) are already in the tank.`,
      fuelTip: "Post-workout: grab 20–30g protein within 2 hours (paneer, eggs, dal + curd, or soya) and hydrate well.",
      setAdjust: (s) => Math.min(5, s + 1),
      repHint: (r) => `${r} (+focus)`,
      minAdjust: (m) => m,
    };
  }

  return {
    tier: "moderate",
    badge: "BALANCED FUEL MODE",
    headline: `Steady ${plan.label} workout`,
    reason: `You have ~${Math.round(kcalLogged)} kcal and ~${Math.round(proteinLogged)}g protein logged today — plenty for a focused, clean session.`,
    fuelTip: "Top up protein after training with eggs, milk, paneer, or dal so your muscles recover well.",
    setAdjust: (s) => s,
    repHint: (r) => r,
    minAdjust: (m) => m,
  };
}

export function FoodExercisePopup({
  plan,
  kcalLogged,
  proteinLogged,
  proteinTarget,
  mealsCount,
  onStartGym,
  onClose,
}: FoodExercisePopupProps) {
  const fuel = resolveFuelPlan(kcalLogged, proteinLogged, proteinTarget, mealsCount, plan);
  const shownExercises = plan.exercises.slice(0, 4);
  const totalMins = shownExercises.reduce((sum, ex) => sum + fuel.minAdjust(ex.minutes), 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Food-matched workout suggestion"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5 mm-system-enter"
      onClick={onClose}
    >
      <div
        className="mm-border-beam relative max-h-[90dvh] w-full max-w-lg overflow-y-auto bg-[#070709]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hud-scanlines space-y-4 p-4 sm:p-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <WebCoach variant="badge" size={48} className="mm-icon-bob shrink-0" />
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF1E2D]">
                  {fuel.badge} · FUEL-MATCHED COACH
                </p>
                <h2 className="cyber-title text-xl text-white sm:text-2xl">{fuel.headline}</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close popup"
              className="mm-tap flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#353545] bg-[#111116] text-[#A2A2B2] hover:border-[#FF1E2D] hover:text-white"
            >
              <IconClose size={16} />
            </button>
          </div>

          {/* Fuel Summary Strip */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#24242F] bg-[#0B0B10] p-2.5 text-center">
            <div>
              <p className="font-mono text-sm font-bold text-[#F8F8FA]">~{Math.round(kcalLogged)}</p>
              <p className="font-hud text-[9px] uppercase tracking-wider text-[#A2A2B2]">kcal eaten</p>
            </div>
            <div>
              <p className="font-mono text-sm font-bold text-[#FF1E2D]">
                {Math.round(proteinLogged)}g / {Math.round(proteinTarget)}g
              </p>
              <p className="font-hud text-[9px] uppercase tracking-wider text-[#A2A2B2]">protein</p>
            </div>
            <div>
              <p className="font-mono text-sm font-bold text-[#F8F8FA]">~{totalMins}m</p>
              <p className="font-hud text-[9px] uppercase tracking-wider text-[#A2A2B2]">target time</p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#D4D4DF]">{fuel.reason}</p>

          {/* Suggested Animated Exercises */}
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 font-hud text-xs font-bold uppercase tracking-wider text-[#FF1E2D]">
              <IconDumbbell size={14} /> Suggested Exercises for Today
            </p>
            {shownExercises.length > 0 ? (
              <div className="space-y-2">
                {shownExercises.map((ex) => {
                  const sets = fuel.setAdjust(ex.sets);
                  const mins = fuel.minAdjust(ex.minutes);
                  return (
                    <div
                      key={ex.id}
                      className="flex items-center gap-3 rounded-xl border border-[#24242F] bg-[#111116]/90 p-2.5"
                    >
                      <ExerciseVisual name={ex.name} bodyPart={ex.bodyPart} size={58} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <p className="truncate font-hud text-sm font-bold text-white">{ex.name}</p>
                          <span className="rounded border border-[#FF1E2D]/50 bg-[#FF1E2D]/12 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF1E2D]">
                            {sets} × {fuel.repHint(ex.reps)} · {mins}m
                          </span>
                        </div>
                        <p className="font-mono text-[10px] uppercase text-[#A2A2B2]">
                          {BODY_PART_LABELS[ex.bodyPart]}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[#A2A2B2]">
                          {getFormCue(ex.name, ex.bodyPart)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-[#24242F] bg-[#111116] p-3 text-xs text-[#A2A2B2]">
                Today is a recovery day! Try a 20-minute brisk walk and light stretching to stay loose.
              </div>
            )}
          </div>

          {/* Fuel Tip */}
          <div className="flex items-start gap-2 rounded-xl border border-[#FF1E2D]/40 bg-[#FF1E2D]/10 px-3 py-2.5 text-xs text-[#F8F8FA]">
            <IconFlame size={15} className="mt-0.5 shrink-0 text-[#FF1E2D]" />
            <p>{fuel.fuelTip}</p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartGym();
              }}
              className="btn-crimson flex-1 text-xs"
            >
              <IconBolt size={15} /> Open Gym Plan
            </button>
            <button type="button" onClick={onClose} className="btn-ghost px-4 text-xs">
              Got It
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
