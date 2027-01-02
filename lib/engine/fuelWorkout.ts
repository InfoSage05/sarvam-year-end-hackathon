import type { DayGymPlan } from "@/lib/types";

export type FuelTier = "low" | "moderate" | "high";

export interface FuelPlanGuidance {
  tier: FuelTier;
  badge: string;
  headline: string;
  reason: string;
  fuelTip: string;
  setAdjust: (sets: number) => number;
  repHint: (reps: string) => string;
  minAdjust: (mins: number) => number;
}

export function resolveFuelPlan(
  kcalLogged: number,
  proteinLogged: number,
  proteinTarget: number,
  mealsCount: number,
  plan: Pick<DayGymPlan, "label">,
): FuelPlanGuidance {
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
