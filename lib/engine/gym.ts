import type { GymSession, Range, SessionType } from "@/lib/types";
import { addDays, weekStart } from "@/lib/date";

export const MUSCLES: Record<SessionType, string[]> = { upper: ["upper"], legs: ["legs"], full: ["upper", "legs"], arms: ["upper"] };
const PLAN: Record<number, [number, SessionType][]> = {
  2: [[0, "full"], [3, "full"]],
  3: [[0, "upper"], [2, "legs"], [4, "full"]],
  4: [[0, "upper"], [1, "legs"], [3, "upper"], [4, "legs"]],
};

export function weekPlan(days: number, date: string): GymSession[] {
  const monday = weekStart(date);
  return (PLAN[days] ?? PLAN[3]!).map(([offset, type]) => ({ id: `${addDays(monday, offset)}-${type}`, date: addDays(monday, offset), type, status: "planned" }));
}

const overlaps = (a: SessionType, b: SessionType) => MUSCLES[a].some((m) => MUSCLES[b].includes(m));

function free(date: string, type: SessionType, others: GymSession[]): boolean {
  const live = others.filter((s) => s.status !== "skipped");
  if (live.some((s) => s.date === date)) return false;
  return !live.some((s) => (s.date === addDays(date, -1) || s.date === addDays(date, 1)) && overlaps(s.type, type));
}

/**
 * Moves a missed session to the next possible day. Later planned sessions move also.
 * Never two sessions on one day. A session that has no room in the week is dropped.
 * The week is the week of the first day that is possible, so a Friday session that the
 * user answers on Monday goes into the new week.
 * Other past sessions do not move: the app must ask about each one.
 */
export function moveMissed(sessions: GymSession[], id: string, today: string): GymSession[] {
  const missed = sessions.find((s) => s.id === id);
  if (!missed || missed.status !== "planned") return sessions;
  let earliest = today > missed.date ? today : addDays(missed.date, 1);
  const end = addDays(weekStart(earliest), 6);
  const later = sessions.filter((s) => s.id !== id && s.status === "planned" && s.date > missed.date && s.date >= today && s.date <= end);
  const movable = [missed, ...later.sort((a, b) => a.date.localeCompare(b.date))];
  const placed = sessions.filter((s) => !movable.includes(s));
  for (const s of movable) {
    let date = s.id !== id && s.date > earliest ? s.date : earliest;
    while (date <= end && !free(date, s.type, placed)) date = addDays(date, 1);
    if (date > end) { placed.push({ ...s, status: "skipped" }); continue; }
    placed.push({ ...s, date });
    earliest = addDays(date, 1);
  }
  return placed.sort((a, b) => a.date.localeCompare(b.date));
}

/** A moved session keeps its old ID, so a new session must not use that ID again. */
export function newSessionId(sessions: GymSession[], date: string, type: SessionType): string {
  let id = `${date}-${type}`;
  for (let n = 2; sessions.some((s) => s.id === id); n++) id = `${date}-${type}-${n}`;
  return id;
}

export const MET: Record<SessionType, number> = { upper: 3.5, legs: 5.0, full: 3.5, arms: 3.5 };

/** Calories above rest, as an approximate range (our estimate of ±30%). */
export function burned(type: SessionType, weightKg: number, minutes: number, place: "gym" | "room"): Range {
  const met = place === "room" ? 3.0 : MET[type];
  const kcal = (met - 1) * weightKg * (minutes / 60);
  return { lo: Math.round(kcal * 0.7), hi: Math.round(kcal * 1.3) };
}
