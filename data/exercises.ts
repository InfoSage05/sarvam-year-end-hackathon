import type { BodyPart, DayGymPlan, ScheduledExercise, SessionType, WeeklyGymSchedule } from "@/lib/types";
export interface Exercise { name: string; sets: number; reps: string }
const e = (name: string, sets = 3, reps = "8 to 12"): Exercise => ({ name, sets, reps });
export const WORKOUTS: Record<"gym" | "room", Record<SessionType, Exercise[]>> = {
  gym: {
    upper: [e("Bench press"), e("Lat pulldown"), e("Seated shoulder press"), e("Cable row"), e("Biceps curl", 2), e("Triceps pushdown", 2)],
    legs: [e("Squat"), e("Romanian deadlift"), e("Leg press"), e("Leg curl", 2), e("Calf raise", 2, "12 to 15")],
    full: [e("Squat"), e("Bench press"), e("Lat pulldown"), e("Shoulder press", 2), e("Plank", 2, "30 seconds")],
    arms: [e("Biceps curl"), e("Hammer curl", 2), e("Triceps pushdown"), e("Overhead triceps extension", 2)],
  },
  room: {
    upper: [e("Push-up"), e("Backpack row"), e("Pike push-up", 2), e("Chair dip", 2), e("Plank", 2, "30 seconds")],
    legs: [e("Body weight squat", 3, "12 to 20"), e("Lunge"), e("Glute bridge", 3, "12 to 15"), e("Calf raise", 2, "15 to 20")],
    full: [e("Body weight squat", 3, "12 to 20"), e("Push-up"), e("Backpack row"), e("Glute bridge", 2), e("Plank", 2, "30 seconds")],
    arms: [e("Close-grip push-up"), e("Backpack curl"), e("Chair dip"), e("Plank", 2, "30 seconds")],
  },
};

export const BODY_PART_LABELS: Record<BodyPart, string> = {
  chest: "Chest",
  back: "Back",
  legs: "Legs",
  shoulders: "Shoulders",
  arms: "Arms",
  core: "Core",
  cardio: "Cardio & Mobility",
};

const se = (
  id: string,
  name: string,
  bodyPart: BodyPart,
  sets: number,
  reps: string,
  minutes: number,
): ScheduledExercise => ({ id, name, bodyPart, sets, reps, minutes });

export const BODY_PART_EXERCISES: Record<BodyPart, ScheduledExercise[]> = {
  chest: [
    se("ch_bench", "Barbell Bench Press", "chest", 4, "8-10", 12),
    se("ch_incline", "Incline Dumbbell Press", "chest", 3, "10-12", 10),
    se("ch_fly", "Cable / Pec Deck Fly", "chest", 3, "12-15", 8),
    se("ch_pushup", "Weighted / Decline Push-Ups", "chest", 3, "12-18", 8),
    se("ch_dips", "Chest Dips", "chest", 3, "8-12", 8),
  ],
  back: [
    se("bk_lat", "Lat Pulldown", "back", 4, "8-12", 10),
    se("bk_row", "Seated Cable Row", "back", 3, "10-12", 10),
    se("bk_dbrow", "One-Arm Dumbbell Row", "back", 3, "10-12", 10),
    se("bk_pullup", "Assisted / Bodyweight Pull-Ups", "back", 3, "6-10", 8),
    se("bk_face", "Face Pulls", "back", 3, "12-15", 7),
  ],
  legs: [
    se("lg_squat", "Barbell / Goblet Squat", "legs", 4, "8-10", 14),
    se("lg_rdl", "Romanian Deadlift", "legs", 3, "8-12", 12),
    se("lg_press", "Leg Press", "legs", 3, "10-12", 10),
    se("lg_lunge", "Walking Lunges", "legs", 3, "12 each", 9),
    se("lg_curl", "Hamstring Curl + Calf Raise", "legs", 3, "12-15", 10),
  ],
  shoulders: [
    se("sh_ohp", "Seated Overhead Dumbbell Press", "shoulders", 4, "8-12", 10),
    se("sh_lat", "Lateral Raises", "shoulders", 4, "12-15", 8),
    se("sh_rear", "Rear Delt Fly", "shoulders", 3, "12-15", 8),
    se("sh_arnold", "Arnold Press", "shoulders", 3, "10-12", 9),
    se("sh_shrug", "Dumbbell Shrugs", "shoulders", 3, "12-15", 7),
  ],
  arms: [
    se("ar_bicep", "Barbell / EZ-Bar Biceps Curl", "arms", 3, "10-12", 8),
    se("ar_hammer", "Hammer Curl", "arms", 3, "10-12", 8),
    se("ar_tri_push", "Rope Triceps Pushdown", "arms", 3, "10-14", 8),
    se("ar_tri_oh", "Overhead Triceps Extension", "arms", 3, "10-12", 8),
    se("ar_preacher", "Incline Dumbbell Curl", "arms", 3, "10-12", 8),
  ],
  core: [
    se("cr_plank", "Weighted / Forearm Plank", "core", 3, "45-60 sec", 6),
    se("cr_legraise", "Hanging / Lying Leg Raises", "core", 3, "12-15", 7),
    se("cr_crunch", "Cable Crunch", "core", 3, "12-15", 7),
    se("cr_russian", "Russian Twists", "core", 3, "20 total", 6),
  ],
  cardio: [
    se("cd_incline", "Incline Treadmill Walk", "cardio", 1, "15 min", 15),
    se("cd_cycle", "Stationary Bike Intervals", "cardio", 1, "12 min", 12),
    se("cd_jump", "Jump Rope / Shadow Boxing", "cardio", 4, "2 min", 10),
    se("cd_stretch", "Full Body Mobility & Stretching", "cardio", 1, "15 min", 15),
  ],
};

export const DEFAULT_WEEKLY_GYM_SCHEDULE: WeeklyGymSchedule = {
  customized: false,
  days: {
    0: {
      day: 0,
      label: "Active Recovery & Mobility",
      focus: ["cardio", "core"],
      isRest: true,
      exercises: [BODY_PART_EXERCISES.cardio[3]!, BODY_PART_EXERCISES.core[0]!],
    },
    1: {
      day: 1,
      label: "Push // Chest & Triceps",
      focus: ["chest", "arms"],
      exercises: [
        BODY_PART_EXERCISES.chest[0]!,
        BODY_PART_EXERCISES.chest[1]!,
        BODY_PART_EXERCISES.chest[2]!,
        BODY_PART_EXERCISES.arms[2]!,
        BODY_PART_EXERCISES.arms[3]!,
      ],
    },
    2: {
      day: 2,
      label: "Pull // Back & Biceps",
      focus: ["back", "arms"],
      exercises: [
        BODY_PART_EXERCISES.back[0]!,
        BODY_PART_EXERCISES.back[1]!,
        BODY_PART_EXERCISES.back[4]!,
        BODY_PART_EXERCISES.arms[0]!,
        BODY_PART_EXERCISES.arms[1]!,
      ],
    },
    3: {
      day: 3,
      label: "Legs & Core Power",
      focus: ["legs", "core"],
      exercises: [
        BODY_PART_EXERCISES.legs[0]!,
        BODY_PART_EXERCISES.legs[1]!,
        BODY_PART_EXERCISES.legs[2]!,
        BODY_PART_EXERCISES.legs[4]!,
        BODY_PART_EXERCISES.core[1]!,
      ],
    },
    4: {
      day: 4,
      label: "Shoulders & Arms Sculpt",
      focus: ["shoulders", "arms"],
      exercises: [
        BODY_PART_EXERCISES.shoulders[0]!,
        BODY_PART_EXERCISES.shoulders[1]!,
        BODY_PART_EXERCISES.shoulders[2]!,
        BODY_PART_EXERCISES.arms[0]!,
        BODY_PART_EXERCISES.arms[2]!,
      ],
    },
    5: {
      day: 5,
      label: "Upper Strength & Core",
      focus: ["chest", "back", "core"],
      exercises: [
        BODY_PART_EXERCISES.chest[3]!,
        BODY_PART_EXERCISES.back[2]!,
        BODY_PART_EXERCISES.shoulders[3]!,
        BODY_PART_EXERCISES.core[0]!,
        BODY_PART_EXERCISES.core[2]!,
      ],
    },
    6: {
      day: 6,
      label: "Legs & Conditioning",
      focus: ["legs", "cardio"],
      exercises: [
        BODY_PART_EXERCISES.legs[3]!,
        BODY_PART_EXERCISES.legs[0]!,
        BODY_PART_EXERCISES.core[3]!,
        BODY_PART_EXERCISES.cardio[0]!,
      ],
    },
  },
};

export function getWeeklyGymSchedule(saved?: WeeklyGymSchedule): WeeklyGymSchedule {
  if (!saved || !saved.days) return DEFAULT_WEEKLY_GYM_SCHEDULE;
  const merged: Record<number, DayGymPlan> = {};
  for (let d = 0; d <= 6; d++) {
    merged[d] = saved.days[d] ?? DEFAULT_WEEKLY_GYM_SCHEDULE.days[d]!;
  }
  return { ...saved, days: merged };
}

export function getDayGymPlan(saved: WeeklyGymSchedule | undefined, weekdayIndex: number): DayGymPlan {
  const sched = getWeeklyGymSchedule(saved);
  return sched.days[weekdayIndex] ?? DEFAULT_WEEKLY_GYM_SCHEDULE.days[1]!;
}

export function planTotalMinutes(plan: DayGymPlan): number {
  return plan.exercises.reduce((sum, ex) => sum + (ex.minutes || 0), 0);
}
