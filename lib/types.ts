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
  socials?: ProfileSocials;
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
  monthlyMoney: number;
  /** First month only: money that stays, and the date of that answer. */
  firstMonth?: { left: number; date: string };
  gymDays: number;
  gymTime: string;
  nightTime: string;
  place: "gym" | "room";
  treatDate?: string;
}
