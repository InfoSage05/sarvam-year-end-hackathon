import type { Menu, Profile, Settings } from "@/lib/types";

const breakfast = ["poha-plate", "idli", "paratha", "upma", "poori", "bread-butter", "dosa"];
const lunch = [["dal", "veg-sabzi"], ["rajma-curry", "aloo-sabzi"], ["sambar", "aloo-gobi"], ["chole", "veg-sabzi"], ["dal", "palak-paneer"], ["khichdi", "aloo-sabzi"], ["dal-makhani", "paneer-curry"]];
const dinner = [["dal", "aloo-gobi"], ["sambar", "veg-sabzi"], ["dal", "paneer-curry"], ["dal", "aloo-sabzi"], ["chole", "veg-sabzi"], ["dal", "egg-curry"], ["veg-pulao", "curd-mess"]];

export const SAMPLE_MENU: Menu = Object.fromEntries(
  [0, 1, 2, 3, 4, 5, 6].map((day) => [day, {
    breakfast: [breakfast[day]!, "tea"],
    lunch: ["roti", "rice", ...lunch[day]!],
    dinner: ["roti", "rice", ...dinner[day]!],
  }]),
);
export const SAMPLE_PROFILE: Profile = {
  adult: true,
  sex: "male",
  age: 20,
  heightCm: 172,
  weightKg: 68,
  activity: "moderate",
  goal: "strength",
  diet: "egg",
  allergies: [],
  blocked: [],
  equipment: "kettle",
  condition: false,
  displayName: "Aarav Sharma",
  handle: "HOSTEL_VANGUARD",
  college: "Campus Engineering",
  hostel: "Block C · Room 204",
  avatarId: "monarch",
};
export const DEFAULT_SETTINGS: Settings = { lang: "en", monthlyMoney: 3000, gymDays: 3, gymTime: "18:00", nightTime: "21:30", place: "gym" };
