"use client";
import { useMemo, useState } from "react";
import { BODY_PART_EXERCISES, DEFAULT_WEEKLY_GYM_SCHEDULE, planTotalMinutes } from "@/data/exercises";
import { DEFAULT_SETTINGS } from "@/data/sample";
import { targets } from "@/lib/engine/nutrition";
import { ALLERGENS, type Activity, type Diet, type Equipment, type Goal, type Profile, type Settings, type WeeklyGymSchedule } from "@/lib/types";
import { IconBolt, IconCheck, IconDumbbell, IconFlame } from "./Icons";
import { DrippingSkyline, InkBrushDivider } from "./InkPrimitives";
import { WebCoach } from "./WebCoach";

function buildPersonalizedSchedule(goal: Goal, gymDays: number): WeeklyGymSchedule {
  const base = DEFAULT_WEEKLY_GYM_SCHEDULE.days;
  const days = { ...base };

  if (goal === "lose") {
    // Lean Cut: add extra conditioning on Wed/Sat
    days[3] = {
      day: 3,
      label: "Legs + Fat-Burn Conditioning",
      focus: ["legs", "cardio", "core"],
      exercises: [
        BODY_PART_EXERCISES.legs[0]!,
        BODY_PART_EXERCISES.legs[3]!,
        BODY_PART_EXERCISES.core[0]!,
        BODY_PART_EXERCISES.cardio[0]!,
        BODY_PART_EXERCISES.cardio[2]!,
      ],
    };
  } else if (goal === "gain") {
    // Lean Bulk: heavier hypertrophy focus
    days[5] = {
      day: 5,
      label: "Hypertrophy // Chest & Back Volume",
      focus: ["chest", "back", "arms"],
      exercises: [
        BODY_PART_EXERCISES.chest[0]!,
        BODY_PART_EXERCISES.chest[1]!,
        BODY_PART_EXERCISES.back[0]!,
        BODY_PART_EXERCISES.back[2]!,
        BODY_PART_EXERCISES.arms[0]!,
      ],
    };
  }

  if (gymDays <= 3) {
    days[2] = { ...base[0]!, day: 2, label: "Active Recovery & Walk", isRest: true };
    days[4] = { ...base[0]!, day: 4, label: "Active Recovery & Mobility", isRest: true };
    days[6] = { ...base[0]!, day: 6, label: "Rest & Stretching", isRest: true };
  }

  return { customized: true, updatedAt: Date.now(), days };
}

function buildDietRoadmap(diet: Diet, allergies: string[], goal: Goal): { headline: string; staples: string[]; rule: string } {
  const noDairy = diet === "vegan" || allergies.includes("milk");
  const noEgg = diet === "veg" || diet === "vegan" || diet === "jain" || allergies.includes("egg");
  const noSoy = allergies.includes("soy");

  const staples: string[] = [];
  if (!noEgg) staples.push("3–4 boiled eggs or egg bhurji post-workout");
  if (!noDairy) staples.push("100g paneer, 1 cup curd (dahi), or milk daily");
  if (!noSoy) staples.push("50g soya chunks or tofu 3–4 times/week");
  staples.push("Double dal / chana / rajma serving at mess lunch & dinner");
  staples.push("1 seasonal fruit (banana, guava, or orange) for vitamins & fibre");

  const headline =
    goal === "lose"
      ? "High-Protein Calorie Deficit (Mess Smart-Portioning)"
      : goal === "gain"
        ? "Clean Lean-Bulk Surplus (Extra Dal + Complex Carbs)"
        : goal === "strength"
          ? "Strength & Recovery Fuel (Steady Protein Every Meal)"
          : "Balanced Daily Hostel Nutrition";

  const rule =
    goal === "lose"
      ? "Keep roti/rice portions steady, skip fried evening snacks, and hit your protein target first."
      : goal === "gain"
        ? "Add 1 extra roti or banana-peanut snack around training and never skip breakfast."
        : "Spread protein evenly across breakfast, lunch, post-gym, and dinner.";

  return { headline, staples: staples.slice(0, 4), rule };
}

export function OnboardingWizard({
  initialName,
  initialHandle,
  onComplete,
  onSkipSample,
}: {
  initialName?: string;
  initialHandle?: string;
  onComplete: (payload: { profile: Profile; settings: Settings; schedule: WeeklyGymSchedule }) => Promise<void> | void;
  onSkipSample?: () => Promise<void> | void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [busy, setBusy] = useState(false);

  // Step 1: Body details
  const [displayName, setDisplayName] = useState(initialName || "");
  const [sex, setSex] = useState<"male" | "female">("male");
  const [age, setAge] = useState(20);
  const [heightCm, setHeightCm] = useState(173);
  const [weightKg, setWeightKg] = useState(66);

  // Step 2: Goal & training
  const [goal, setGoal] = useState<Goal>("strength");
  const [activity, setActivity] = useState<Activity>("moderate");
  const [place, setPlace] = useState<"gym" | "room">("gym");
  const [gymDays, setGymDays] = useState(5);
  const [equipment, setEquipment] = useState<Equipment>("none");

  // Step 3: Diet & budget
  const [diet, setDiet] = useState<Diet>("egg");
  const [allergies, setAllergies] = useState<string[]>([]);
  const [monthlyMoney, setMonthlyMoney] = useState(3500);
  const [college, setCollege] = useState("");

  const draftProfile: Profile = useMemo(
    () => ({
      adult: true,
      sex,
      age,
      heightCm,
      weightKg,
      activity,
      goal,
      diet,
      allergies,
      blocked: [],
      equipment,
      condition: false,
      displayName: displayName.trim() || "Hostel Athlete",
      handle: (initialHandle || displayName.trim() || "MESS_PLAYER").toUpperCase().replace(/[^A-Z0-9_]/g, "_").slice(0, 18),
      college: college.trim(),
      hostel: "",
      avatarId: "monarch",
    }),
    [sex, age, heightCm, weightKg, activity, goal, diet, allergies, equipment, displayName, initialHandle, college],
  );

  const calc = useMemo(
    () =>
      targets(draftProfile) ?? {
        protein: Math.round(Math.max(40, weightKg) * 1.6),
        kcal: { lo: 2000, hi: 2400 },
      },
    [draftProfile, weightKg],
  );
  const bmi = useMemo(() => +(weightKg / Math.pow(heightCm / 100, 2)).toFixed(1), [weightKg, heightCm]);
  const safeDaily = Math.max(40, Math.round(monthlyMoney / 30));
  const schedule = useMemo(() => buildPersonalizedSchedule(goal, gymDays), [goal, gymDays]);
  const dietPlan = useMemo(() => buildDietRoadmap(diet, allergies, goal), [diet, allergies, goal]);

  async function finish() {
    setBusy(true);
    const settings: Settings = {
      ...DEFAULT_SETTINGS,
      monthlyMoney,
      gymDays,
      place,
    };
    await onComplete({ profile: draftProfile, settings, schedule });
    setBusy(false);
  }

  return (
    <main className="relative mx-auto flex min-h-[100dvh] max-w-2xl flex-col justify-center px-4 py-8 ink-halftone">
      <div className="pointer-events-none fixed inset-x-0 top-0 opacity-75">
        <DrippingSkyline className="h-24 w-full" />
      </div>

      <div className="mm-border-beam mm-system-enter relative z-10">
        <div className="hud-scanlines space-y-5 p-5 sm:p-7">
          {/* Header + Progress Bar */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF1E2D]">
                STEP {step} OF 4 // PERSONAL JOURNEY SETUP
              </p>
              <h1 className="cyber-title text-2xl text-[#F8F8FA] sm:text-3xl">
                {step === 1 && "Tell Web-Coach Your Body Stats"}
                {step === 2 && "Pick Your Goal & Training Style"}
                {step === 3 && "Set Diet, Allergies & Budget"}
                {step === 4 && "Your AI Fitness & Diet Roadmap"}
              </h1>
            </div>
            <WebCoach variant="badge" size={44} state={step === 4 ? "speaking" : "idle"} />
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-1.5 rounded-full transition ${s <= step ? "bg-[#FF1E2D]" : "bg-[#24242F]"}`}
              />
            ))}
          </div>

          <InkBrushDivider className="h-2 w-full" />

          {/* STEP 1: Body Metrics */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-xs text-[#A2A2B2]">
                Enter your height, weight, age, and sex so MessMacro calculates your safe daily protein, calorie range, and starting workout intensity.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs text-[#A2A2B2]">
                  Your Name
                  <input
                    className="hud-field mt-1"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ayushman"
                  />
                </label>
                <label className="text-xs text-[#A2A2B2]">
                  Biological Sex (for BMR calculation)
                  <select className="hud-field mt-1" value={sex} onChange={(e) => setSex(e.target.value as "male" | "female")}>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className="text-xs text-[#A2A2B2]">
                  Age (18+)
                  <input
                    type="number"
                    min={18}
                    max={80}
                    className="hud-field mt-1 font-mono"
                    value={age}
                    onChange={(e) => setAge(Math.max(18, Number(e.target.value)))}
                  />
                </label>
                <label className="text-xs text-[#A2A2B2]">
                  Height (cm)
                  <input
                    type="number"
                    min={130}
                    max={220}
                    className="hud-field mt-1 font-mono"
                    value={heightCm}
                    onChange={(e) => setHeightCm(Math.max(130, Number(e.target.value)))}
                  />
                </label>
                <label className="text-xs text-[#A2A2B2]">
                  Weight (kg)
                  <input
                    type="number"
                    min={35}
                    max={180}
                    className="hud-field mt-1 font-mono"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Math.max(35, Number(e.target.value)))}
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#24242F] bg-[#070709] p-3 text-center">
                <div>
                  <p className="font-mono text-lg font-bold text-[#F8F8FA]">{bmi}</p>
                  <p className="font-hud text-[10px] uppercase text-[#A2A2B2]">BMI</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-[#FF1E2D]">{calc.protein}g</p>
                  <p className="font-hud text-[10px] uppercase text-[#A2A2B2]">Daily Protein</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-[#F8F8FA]">
                    {calc.kcal.lo}–{calc.kcal.hi}
                  </p>
                  <p className="font-hud text-[10px] uppercase text-[#A2A2B2]">Kcal Range</p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Goal & Training */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: "strength", title: "Strength & Power", desc: "Lift heavier & build dense muscle" },
                  { id: "gain", title: "Lean Bulk", desc: "Add clean mass on hostel food" },
                  { id: "lose", title: "Lean Cut / Fat Loss", desc: "Drop fat while keeping muscle" },
                  { id: "health", title: "General Fitness", desc: "Daily energy & consistency" },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoal(g.id as Goal)}
                    className={`mm-tap rounded-lg border p-3 text-left transition ${
                      goal === g.id ? "border-[#FF1E2D] bg-[#FF1E2D]/15" : "border-[#24242F] bg-[#070709]"
                    }`}
                  >
                    <p className="font-hud text-sm font-bold uppercase text-[#F8F8FA]">{g.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#A2A2B2]">{g.desc}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="text-xs text-[#A2A2B2]">
                  Activity Level
                  <select className="hud-field mt-1" value={activity} onChange={(e) => setActivity(e.target.value as Activity)}>
                    <option value="low">Low (Mostly desk)</option>
                    <option value="light">Light (Walking)</option>
                    <option value="moderate">Moderate (Active)</option>
                    <option value="high">High (Sports/Heavy)</option>
                  </select>
                </label>
                <label className="text-xs text-[#A2A2B2]">
                  Training Place
                  <select className="hud-field mt-1" value={place} onChange={(e) => setPlace(e.target.value as "gym" | "room")}>
                    <option value="gym">Campus / Local Gym</option>
                    <option value="room">Hostel Room</option>
                  </select>
                </label>
                <label className="text-xs text-[#A2A2B2]">
                  Gym Days / Week
                  <select className="hud-field mt-1 font-mono" value={gymDays} onChange={(e) => setGymDays(Number(e.target.value))}>
                    <option value={3}>3 days / week</option>
                    <option value={4}>4 days / week</option>
                    <option value={5}>5 days / week</option>
                    <option value={6}>6 days / week</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {/* STEP 3: Diet, Allergies & Budget */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs text-[#A2A2B2]">
                  Diet Preference
                  <select className="hud-field mt-1" value={diet} onChange={(e) => setDiet(e.target.value as Diet)}>
                    <option value="veg">Vegetarian</option>
                    <option value="egg">Eggetarian</option>
                    <option value="nonveg">Non-Vegetarian</option>
                    <option value="vegan">Vegan</option>
                    <option value="jain">Jain</option>
                  </select>
                </label>
                <label className="text-xs text-[#A2A2B2]">
                  Monthly Outside Food Budget (₹)
                  <input
                    type="number"
                    min={500}
                    max={50000}
                    step={100}
                    className="hud-field mt-1 font-mono"
                    value={monthlyMoney}
                    onChange={(e) => setMonthlyMoney(Math.max(500, Number(e.target.value)))}
                  />
                </label>
                <label className="text-xs text-[#A2A2B2]">
                  Room Cooking Equipment
                  <select className="hud-field mt-1" value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment)}>
                    <option value="none">None (Mess + Ready snacks)</option>
                    <option value="kettle">Electric Kettle</option>
                    <option value="stove">Induction / Stove</option>
                  </select>
                </label>
                <label className="text-xs text-[#A2A2B2]">
                  College / Campus (Optional)
                  <input
                    className="hud-field mt-1"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="IIT / NIT / University"
                  />
                </label>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#A2A2B2]">
                  Strict Allergies (Never Suggested)
                </p>
                <div className="flex flex-wrap gap-2">
                  {ALLERGENS.map((a) => {
                    const on = allergies.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAllergies(on ? allergies.filter((x) => x !== a) : [...allergies, a])}
                        className={`mm-tap rounded border px-3 py-1.5 font-mono text-xs uppercase ${
                          on ? "border-[#FF1E2D] bg-[#FF1E2D]/20 text-[#FF1E2D]" : "border-[#24242F] bg-[#070709] text-[#A2A2B2]"
                        }`}
                      >
                        {a}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Interactive Web-Coach AI Journey Roadmap */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="rounded-lg border border-[#FF1E2D]/60 bg-[#070709] p-3.5">
                <WebCoach
                  variant="peek"
                  size={84}
                  state="speaking"
                  caption={`Hey ${draftProfile.displayName}! I built your complete ${gymDays}-day gym split & ${diet} nutrition roadmap.`}
                />
              </div>

              {/* Targets Row */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-[#FF1E2D]/40 bg-[#070709] p-2.5">
                  <p className="font-mono text-lg font-bold text-[#FF1E2D]">{calc.protein}g/day</p>
                  <p className="font-hud text-[10px] uppercase text-[#A2A2B2]">Protein Target</p>
                </div>
                <div className="rounded-lg border border-[#24242F] bg-[#070709] p-2.5">
                  <p className="font-mono text-sm font-bold text-[#F8F8FA]">{calc.kcal.lo}–{calc.kcal.hi}</p>
                  <p className="font-hud text-[10px] uppercase text-[#A2A2B2]">Daily Kcal</p>
                </div>
                <div className="rounded-lg border border-[#24242F] bg-[#070709] p-2.5">
                  <p className="font-mono text-lg font-bold text-[#F8F8FA]">₹{safeDaily}/day</p>
                  <p className="font-hud text-[10px] uppercase text-[#A2A2B2]">Safe Spend</p>
                </div>
              </div>

              {/* Suggested Weekly Gym Schedule */}
              <div className="rounded-lg border border-[#24242F] bg-[#070709] p-3.5">
                <p className="flex items-center gap-1.5 font-hud text-xs font-bold uppercase tracking-wider text-[#FF1E2D]">
                  <IconDumbbell size={15} /> Recommended Weekly Gym Split (Auto-Saved)
                </p>
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                    const p = schedule.days[d]!;
                    const dName = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d];
                    return (
                      <div key={d} className="flex items-center justify-between rounded border border-[#1E1E28] bg-[#111116] px-2.5 py-1.5 text-xs">
                        <span className="font-mono font-bold text-[#FF1E2D]">{dName}</span>
                        <span className="mx-2 flex-1 truncate text-[#F8F8FA]">{p.label}</span>
                        <span className="font-mono text-[10px] text-[#A2A2B2]">{planTotalMinutes(p)}m</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Diet Blueprint */}
              <div className="rounded-lg border border-[#24242F] bg-[#070709] p-3.5">
                <p className="flex items-center gap-1.5 font-hud text-xs font-bold uppercase tracking-wider text-[#FF1E2D]">
                  <IconFlame size={15} /> Diet Blueprint: {dietPlan.headline}
                </p>
                <ul className="mt-2 space-y-1 text-xs text-[#F8F8FA]">
                  {dietPlan.staples.map((s) => (
                    <li key={s} className="flex items-start gap-1.5">
                      <IconCheck size={13} className="mt-0.5 shrink-0 text-[#FF1E2D]" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 font-mono text-[11px] text-[#A2A2B2]">{dietPlan.rule}</p>
              </div>

              {/* Start-to-Finish 3-Phase Journey */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  { phase: "WEEKS 1–2", title: "Habit Lock", desc: "Upload mess menu PDF, log meals daily, hit 80% protein target." },
                  { phase: "WEEKS 3–6", title: "Progressive Overload", desc: "Add reps/weight weekly, confirm 8 PM gym cross-checks." },
                  { phase: "WEEKS 7–12", title: "Peak Rank", desc: "Reach A/S Rank, hold budget discipline, reassess body weight." },
                ].map((ph) => (
                  <div key={ph.phase} className="rounded-lg border border-[#24242F] bg-[#070709] p-2.5">
                    <p className="font-mono text-[10px] font-bold text-[#FF1E2D]">{ph.phase}</p>
                    <p className="font-hud text-xs font-bold uppercase text-[#F8F8FA]">{ph.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#A2A2B2]">{ph.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Navigation Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {step > 1 ? (
              <button type="button" onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)} className="btn-ghost text-xs">
                ← Back
              </button>
            ) : onSkipSample ? (
              <button type="button" onClick={onSkipSample} className="btn-ghost text-xs">
                Try Sample Athlete
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                className="btn-crimson px-6 text-xs"
              >
                <IconBolt size={15} /> {step === 3 ? "Generate My AI Roadmap →" : "Next Step →"}
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={finish} className="btn-crimson px-6 text-xs">
                <IconCheck size={16} /> {busy ? "Saving Journey..." : "Start My Journey"}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
