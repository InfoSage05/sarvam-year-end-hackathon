export type Diet = "veg" | "egg" | "nonveg" | "vegan" | "jain";
export type Goal = "health" | "strength" | "lose" | "gain";
export type Activity = "low" | "light" | "moderate" | "high";
export type Equipment = "none" | "kettle" | "stove";
export type Slot = "breakfast" | "lunch" | "snack" | "dinner";
export type Lang = "en" | "hi";
export const SLOTS: Slot[] = ["breakfast", "lunch", "snack", "dinner"];

export interface Range { lo: number; hi: number }
export interface Nutrients { kcal: number; protein: number; fibre: number; iron: number; calcium: number }
export interface NutrientRange { kcal: Range; protein: Range; fibre: Range; iron: Range; calcium: Range }

export interface ProfileSocials {
  instagram?: string;
  x?: string;
  discord?: string;
}

export interface Profile {
  adult: boolean;
  sex: "male" | "female";
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: Goal;
  diet: Diet;
  allergies: string[];
  blocked: string[];
  equipment: Equipment;
  /** Pregnant, kidney disease, diabetes, medical diet or past eating disorder. */
  condition: boolean;
  /** Optional personalization fields for the Profile & Progression HUD. */
  displayName?: string;
  handle?: string;
  college?: string;
  hostel?: string;
  avatarId?: string;
  avatarDataUrl?: string;
  socials?: ProfileSocials;
}

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  displayName: string;
  passwordHash: string;
  salt: string;
  rememberMe: boolean;
  createdAt: number;
  lastLoginAt: number;
}

export interface GoalConfig {
  weeklyGymTarget: number;
  weeklyProteinDaysTarget: number;
  weeklySpendCap: number;
  monthlyGymTarget: number;
  monthlyProteinDaysTarget: number;
  monthlySpendCap: number;
  notifyMissedDaily: boolean;
  notifyEndOfWeek: boolean;
  notifyEndOfMonth: boolean;
}

export type UpiProvider = "phonepe" | "gpay" | "any";

export interface UpiConfig {
  enabled: boolean;
  provider: UpiProvider;
  defaultVpa?: string;
  autoAskBillOnReturn: boolean;
}

export interface PendingUpiPayment {
  id: string;
  provider: UpiProvider;
  merchant: string;
  amount?: number;
  startedAt: number;
  note?: string;
}

export interface AppNotification {
  id: string;
  kind: "target_missed" | "weekly_goal" | "monthly_goal" | "upi_bill" | "balance_update" | "gym_crosscheck";
  title: string;
  body: string;
  date: string;
  actionTab?: "today" | "gym" | "money" | "week" | "chat" | "profile";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageDataUrl?: string;
  imageName?: string;
  createdAt: number;
  source?: "sarvam" | "offline" | "safety";
}

export type Allergen = "milk" | "egg" | "peanut" | "soy" | "gluten" | "fish" | "nuts";
export const ALLERGENS: Allergen[] = ["milk", "egg", "peanut", "soy", "gluten", "fish", "nuts"];

export interface Ingredient {
  id: string;
  name: string;
  /** Search words for the USDA check. */
  fdcQuery: string;
  per100g: Nutrients;
  diet: "vegan" | "dairy" | "egg" | "meat";
  jain: boolean;
  allergens: Allergen[];
}

export interface Dish {
  id: string;
  name: string;
  nameHi: string;
  aliases: string[];
  unit: string;
  /** Usual number of units in one meal. */
  usualQty: number;
  cooking: "fried" | "medium" | "light";
  kind: "mess" | "outside" | "addon" | "fruit";
  ingredients: [string, number][];
  /** Typical price in rupees for one unit. An estimate that the user can change. */
  price?: number;
  /** Price of the smallest pack that the user must buy. */
  packPrice?: number;
  needs?: Equipment;
}

export interface LogItem { dishId: string; qty: number; kcalOverride?: number }
export interface MealLog {
  id: string;
  date: string;
  slot: Slot;
  items: LogItem[];
  skipped?: boolean;
  outside?: boolean;
  createdAt: number;
}
export interface Expense { id: string; date: string; amount: number; label: string }
export type SessionType = "upper" | "legs" | "full" | "arms";
export type BodyPart = "chest" | "back" | "legs" | "shoulders" | "arms" | "core" | "cardio";

export interface ScheduledExercise {
  id: string;
  name: string;
  bodyPart: BodyPart;
  sets: number;
  reps: string;
  minutes: number;
}

export interface DayGymPlan {
  day: number;
  label: string;
  focus: BodyPart[];
  isRest?: boolean;
  exercises: ScheduledExercise[];
}

export interface WeeklyGymSchedule {
  customized: boolean;
  updatedAt?: number;
  days: Record<number, DayGymPlan>;
}

export interface GymCrossCheck {
  date: string;
  checkedIds: string[];
  status: "done" | "partial" | "skipped";
  completedAt: number;
}

export interface GymSession {
  id: string;
  date: string;
  type: SessionType;
  status: "planned" | "done" | "skipped";
  startedAt?: number;
  minutes?: number;
  setsDone?: number;
}
export type Menu = Record<number, Partial<Record<Slot, string[]>>>;

export interface Settings {
  lang: Lang;
  regionalLang?: import("@/lib/languages").RegionalLang;
  monthlyMoney: number;
  /** First month only: money that stays, and the date of that answer. */
  firstMonth?: { left: number; date: string };
  gymDays: number;
  gymTime: string;
  nightTime: string;
  place: "gym" | "room";
  treatDate?: string;
}
