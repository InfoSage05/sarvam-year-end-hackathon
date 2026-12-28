import type { SessionType } from "@/lib/types";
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
