"use client";
import { useState } from "react";
import { DISH, TABLE } from "@/data";
import { ALLERGENS, type Profile as ProfileType } from "@/lib/types";
import { computeProgression } from "@/lib/engine/progression";
import { setKv } from "@/lib/db";
import type { AppData } from "./App";
import {
  AVATARS,
  AnimeAvatar,
  IconBolt,
  IconCheck,
  IconClose,
  IconFlame,
  IconShield,
  IconTrophy,
  RankEmblem,
} from "./Icons";

const BLANK_PROFILE: ProfileType = {
  adult: false,
  sex: "male",
  age: 20,
  heightCm: 170,
  weightKg: 65,
  activity: "light",
  goal: "strength",
  diet: "veg",
  allergies: [],
  blocked: [],
  equipment: "none",
  condition: false,
  displayName: "Hostel Athlete",
  handle: "MESS_PLAYER",
  college: "",
  hostel: "",
  avatarId: "monarch",
  socials: {},
};

const GOAL_LABEL: Record<ProfileType["goal"], string> = {
  health: "General Health",
  strength: "Strength",
  lose: "Lean Cut",
  gain: "Lean Bulk",
};

const DIET_LABEL: Record<ProfileType["diet"], string> = {
  veg: "Vegetarian",
  egg: "Eggetarian",
  nonveg: "Non-Veg",
  vegan: "Vegan",
  jain: "Jain",
};

const ACCENT_RING = {
  lime: "border-[var(--mm-lime)]/50 text-[var(--mm-lime)] bg-[var(--mm-lime)]/10",
  cyan: "border-[var(--mm-cyan)]/50 text-[var(--mm-cyan)] bg-[var(--mm-cyan)]/10",
  amber: "border-[var(--mm-amber)]/50 text-[var(--mm-amber)] bg-[var(--mm-amber)]/10",
  magenta: "border-[var(--mm-magenta)]/50 text-[var(--mm-magenta)] bg-[var(--mm-magenta)]/10",
  violet: "border-[var(--mm-violet)]/50 text-[var(--mm-violet)] bg-[var(--mm-violet)]/10",
} as const;

export default function Profile({ data, go }: { data: AppData; go: (view: string) => void }) {
  const { profile, settings, meals, sessions, expenses, today } = data;
  const current = profile ?? BLANK_PROFILE;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileType>(current);
  const [tab, setTab] = useState<"details" | "quests">("details");
  const [savedMsg, setSavedMsg] = useState("");

  const prog = computeProgression({
    today,
    meals,
    sessions,
    expenses,
    profile,
    settings,
    dishes: DISH,
    table: TABLE,
  });

  const patch = (p: Partial<ProfileType>) => setDraft((prev) => ({ ...prev, ...p }));
  const openEditor = () => {
    setDraft(profile ?? BLANK_PROFILE);
    setSavedMsg("");
    setEditing(true);
  };

  async function saveProfile() {
    const cleaned: ProfileType = {
      ...draft,
      displayName: draft.displayName?.trim() || "Hostel Athlete",
      handle: (draft.handle?.trim() || "MESS_PLAYER").toUpperCase().replace(/[^A-Z0-9_]/g, "_").slice(0, 20),
      college: draft.college?.trim() || "",
      hostel: draft.hostel?.trim() || "",
      socials: {
        instagram: draft.socials?.instagram?.trim() || "",
        x: draft.socials?.x?.trim() || "",
        discord: draft.socials?.discord?.trim() || "",
      },
    };
    await setKv("profile", cleaned);
    setEditing(false);
    setSavedMsg(cleaned.condition ? "Saved. Food values only (speak to a doctor for targets)." : "Profile loadout updated.");
  }

  const displayName = (current.displayName || "Hostel Athlete").toUpperCase();
  const handle = (current.handle || "MESS_PLAYER").toUpperCase();

  return (
    <div className="mm-system-enter space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* LEFT / MAIN COLUMN — Matiks Profile Card + Achievements + 4-Card Ratings */}
        <div className="min-w-0 space-y-4">
          <section className="hud-card overflow-hidden p-0">
            {/* Cyber-Magenta × Obsidian Banner */}
            <div className="hud-scanlines relative h-28 w-full overflow-hidden bg-gradient-to-r from-[#280D2B] via-[#8E1C6B] to-[#112336] sm:h-32">
              <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-[var(--mm-magenta)]/30 blur-2xl" />
              <div className="absolute left-1/3 top-4 h-28 w-28 rounded-full bg-[var(--mm-cyan)]/20 blur-2xl" />
              <div className="absolute bottom-3 right-3 rounded-md border border-white/15 bg-black/45 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-[var(--mm-lime)] backdrop-blur-sm">
                {prog.rank.tier}-RANK · {prog.rank.title.toUpperCase()}
              </div>
            </div>

            {/* Avatar + Identity + Quick Chips */}
            <div className="px-4 pb-5 pt-0 sm:px-5">
              <div className="-mt-11 flex items-end justify-between gap-3">
                <div className="rounded-full border-4 border-[var(--mm-bg-surface)] bg-[var(--mm-bg-void)] shadow-xl">
                  <AnimeAvatar avatarId={current.avatarId} size={82} />
                </div>
                <button
                  onClick={() => go("settings")}
                  className="btn-ghost min-h-11 px-3 py-1.5 text-xs uppercase tracking-wider"
                >
                  App Settings
                </button>
              </div>

              <div className="mt-3">
                <h2 className="font-hud text-2xl font-bold tracking-wide text-white">{displayName}</h2>
                <p className="font-mono text-xs tracking-widest text-[var(--mm-text-muted)]">@{handle}</p>
              </div>

              {/* Quick Counter Strip */}
              <div className="mt-3 flex flex-wrap items-center gap-5 text-sm">
                <div>
                  <span className="font-mono text-base font-bold text-white">{prog.activeDays}</span>
                  <span className="ml-1.5 text-xs text-[var(--mm-text-secondary)]">Active Days</span>
                </div>
                <div>
                  <span className="font-mono text-base font-bold text-white">{prog.totalMeals}</span>
                  <span className="ml-1.5 text-xs text-[var(--mm-text-secondary)]">Meals Logged</span>
                </div>
                <div>
                  <span className="font-mono text-base font-bold text-white">{prog.totalSessions}</span>
                  <span className="ml-1.5 text-xs text-[var(--mm-text-secondary)]">Gym Sessions</span>
                </div>
              </div>

              {/* Context Chips (Matiks "+ ADD COLLEGE" / "+ ADD SOCIALS" style) */}
              <div className="mt-3.5 flex flex-wrap gap-2">
                <button
                  onClick={openEditor}
                  className="mm-tap inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--mm-border-strong)] bg-[var(--mm-bg-void)]/70 px-3.5 py-1.5 text-xs font-medium text-[var(--mm-text-secondary)] hover:border-[var(--mm-lime)] hover:text-white"
                >
                  {current.college ? `${current.college}${current.hostel ? ` · ${current.hostel}` : ""}` : "+ ADD COLLEGE / HOSTEL"}
                </button>
                <span className="inline-flex min-h-10 items-center rounded-full border border-[var(--mm-cyan)]/35 bg-[var(--mm-cyan)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--mm-cyan)]">
                  {DIET_LABEL[current.diet]}
                </span>
                <span className="inline-flex min-h-10 items-center rounded-full border border-[var(--mm-magenta)]/35 bg-[var(--mm-magenta)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--mm-magenta)]">
                  {GOAL_LABEL[current.goal]}
                </span>
                {current.socials?.instagram && (
                  <span className="inline-flex min-h-10 items-center rounded-full border border-[var(--mm-border-strong)] px-3 py-1.5 font-mono text-xs text-[var(--mm-text-secondary)]">
                    IG: {current.socials.instagram}
                  </span>
                )}
              </div>

              {/* Primary Glowing Lime Outline CTA (Matiks style) */}
              <button onClick={openEditor} className="btn-outline-lime mt-4 w-full">
                {editing ? "Editing Profile..." : "Edit Profile & Loadout"}
              </button>
              {savedMsg && <p className="mt-2 text-xs font-medium text-[var(--mm-lime)]">{savedMsg}</p>}
            </div>
          </section>

          {/* INLINE PROFILE EDITOR DRAWER */}
          {editing && (
            <section className="mm-border-beam mm-system-enter">
              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-hud text-base font-bold uppercase tracking-wider text-[var(--mm-cyan)]">
                    System // Edit Hunter Loadout
                  </h3>
                  <button
                    onClick={() => setEditing(false)}
                    aria-label="Close editor"
                    className="mm-tap flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mm-border-strong)] text-[var(--mm-text-secondary)]"
                  >
                    <IconClose />
                  </button>
                </div>

                {/* Anime Avatar Picker */}
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--mm-text-secondary)]">
                    Select Avatar Emblem
                  </p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                    {AVATARS.map((av) => {
                      const active = (draft.avatarId ?? "monarch") === av.id;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => patch({ avatarId: av.id })}
                          className={`mm-tap flex flex-col items-center rounded-xl border p-1.5 ${
                            active ? "border-[var(--mm-lime)] bg-[var(--mm-lime)]/12" : "border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/60"
                          }`}
                          title={av.name}
                        >
                          <AnimeAvatar avatarId={av.id} size={42} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Identity Fields */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Display Name
                    <input className="hud-field mt-1" maxLength={32} value={draft.displayName ?? ""} onChange={(e) => patch({ displayName: e.target.value })} placeholder="Ayushman Paul" />
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Hunter Handle
                    <input className="hud-field mt-1 font-mono uppercase" maxLength={20} value={draft.handle ?? ""} onChange={(e) => patch({ handle: e.target.value })} placeholder="INFOSAGE05" />
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    College / Campus
                    <input className="hud-field mt-1" maxLength={40} value={draft.college ?? ""} onChange={(e) => patch({ college: e.target.value })} placeholder="IIT / NIT / University" />
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Hostel / PG
                    <input className="hud-field mt-1" maxLength={40} value={draft.hostel ?? ""} onChange={(e) => patch({ hostel: e.target.value })} placeholder="Hostel 4 · Mess B" />
                  </label>
                </div>

                {/* Body & Target Specs */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Sex
                    <select className="hud-field mt-1" value={draft.sex} onChange={(e) => patch({ sex: e.target.value as ProfileType["sex"] })}>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Age
                    <input className="hud-field mt-1 font-mono" type="number" min={18} max={90} value={draft.age} onChange={(e) => patch({ age: Number(e.target.value) })} />
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Height (cm)
                    <input className="hud-field mt-1 font-mono" type="number" min={120} max={220} value={draft.heightCm} onChange={(e) => patch({ heightCm: Number(e.target.value) })} />
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Weight (kg)
                    <input className="hud-field mt-1 font-mono" type="number" min={35} max={200} value={draft.weightKg} onChange={(e) => patch({ weightKg: Number(e.target.value) })} />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Goal
                    <select className="hud-field mt-1" value={draft.goal} onChange={(e) => patch({ goal: e.target.value as ProfileType["goal"] })}>
                      <option value="strength">Strength</option>
                      <option value="health">Health</option>
                      <option value="lose">Fat Loss</option>
                      <option value="gain">Muscle Gain</option>
                    </select>
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Activity
                    <select className="hud-field mt-1" value={draft.activity} onChange={(e) => patch({ activity: e.target.value as ProfileType["activity"] })}>
                      <option value="low">Low</option>
                      <option value="light">Light</option>
                      <option value="moderate">Moderate</option>
                      <option value="high">High</option>
                    </select>
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Diet
                    <select className="hud-field mt-1" value={draft.diet} onChange={(e) => patch({ diet: e.target.value as ProfileType["diet"] })}>
                      <option value="veg">Veg</option>
                      <option value="egg">Egg</option>
                      <option value="nonveg">Non-Veg</option>
                      <option value="vegan">Vegan</option>
                      <option value="jain">Jain</option>
                    </select>
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Equipment
                    <select className="hud-field mt-1" value={draft.equipment} onChange={(e) => patch({ equipment: e.target.value as ProfileType["equipment"] })}>
                      <option value="none">None</option>
                      <option value="kettle">Kettle</option>
                      <option value="stove">Stove</option>
                    </select>
                  </label>
                </div>

                {/* Socials */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Instagram
                    <input className="hud-field mt-1 font-mono" maxLength={30} value={draft.socials?.instagram ?? ""} onChange={(e) => patch({ socials: { ...draft.socials, instagram: e.target.value } })} placeholder="@handle" />
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    X / Twitter
                    <input className="hud-field mt-1 font-mono" maxLength={30} value={draft.socials?.x ?? ""} onChange={(e) => patch({ socials: { ...draft.socials, x: e.target.value } })} placeholder="@handle" />
                  </label>
                  <label className="text-xs text-[var(--mm-text-secondary)]">
                    Discord
                    <input className="hud-field mt-1 font-mono" maxLength={30} value={draft.socials?.discord ?? ""} onChange={(e) => patch({ socials: { ...draft.socials, discord: e.target.value } })} placeholder="username" />
                  </label>
                </div>

                {/* Strict Allergens (all 7 including fish) */}
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--mm-text-secondary)]">
                    Strict Allergy Filters
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ALLERGENS.map((a) => {
                      const on = draft.allergies.includes(a);
                      return (
                        <button
                          key={a}
                          type="button"
                          onClick={() => patch({ allergies: on ? draft.allergies.filter((x) => x !== a) : [...draft.allergies, a] })}
                          className={`mm-tap min-h-11 rounded-lg border px-3 text-xs font-semibold uppercase tracking-wide ${
                            on ? "border-[var(--mm-amber)] bg-[var(--mm-amber)]/15 text-[var(--mm-amber)]" : "border-[var(--mm-border-subtle)] text-[var(--mm-text-secondary)]"
                          }`}
                        >
                          {a}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Health & 18+ Confirmations */}
                <div className="space-y-2 rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/60 p-3 text-xs">
                  <label className="flex min-h-9 items-center gap-2.5 text-[var(--mm-text-primary)]">
                    <input type="checkbox" className="h-4 w-4 accent-[var(--mm-lime)]" checked={draft.adult} onChange={(e) => patch({ adult: e.target.checked })} />
                    I confirm I am 18 or older
                  </label>
                  <label className="flex min-h-9 items-start gap-2.5 text-[var(--mm-text-secondary)]">
                    <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--mm-violet)]" checked={draft.condition} onChange={(e) => patch({ condition: e.target.checked })} />
                    Pregnant/breastfeeding, kidney disease, diabetes, medical diet, or past eating disorder (shows food values only)
                  </label>
                </div>

                <div className="flex gap-2">
                  <button className="btn-lime flex-1" disabled={!draft.adult || draft.age < 18} onClick={saveProfile}>
                    Save Profile
                  </button>
                  <button className="btn-ghost" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* TABS: Profile Details vs Daily Quests (Matiks style) */}
          <div className="flex border-b border-[var(--mm-border-subtle)]">
            <button
              onClick={() => setTab("details")}
              className={`min-h-12 flex-1 border-b-2 font-hud text-sm font-semibold uppercase tracking-wider transition ${
                tab === "details" ? "border-[var(--mm-lime)] text-[var(--mm-lime)]" : "border-transparent text-[var(--mm-text-secondary)]"
              }`}
            >
              Profile Details
            </button>
            <button
              onClick={() => setTab("quests")}
              className={`min-h-12 flex-1 border-b-2 font-hud text-sm font-semibold uppercase tracking-wider transition ${
                tab === "quests" ? "border-[var(--mm-lime)] text-[var(--mm-lime)]" : "border-transparent text-[var(--mm-text-secondary)]"
              }`}
            >
              Daily Quests ({prog.dailyQuests.filter((q) => q.done).length}/{prog.dailyQuests.length})
            </button>
          </div>

          {tab === "details" ? (
            <>
              {/* Recent Achievements */}
              <section className="hud-card space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-hud text-base font-bold uppercase tracking-wider text-white">Achievements</h3>
                  <span className="font-mono text-xs text-[var(--mm-text-secondary)]">
                    {prog.achievements.filter((a) => a.unlocked).length}/{prog.achievements.length} UNLOCKED
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {prog.achievements.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-xl border p-3 transition ${
                        a.unlocked
                          ? ACCENT_RING[a.accent]
                          : "border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/50 opacity-55"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <IconTrophy size={16} />
                        {a.unlocked && <IconCheck size={14} />}
                      </div>
                      <p className="mt-2 font-hud text-xs font-bold uppercase tracking-wide text-white">{a.title}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--mm-text-secondary)]">{a.desc}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Matiks 4-Card Ratings Grid with Floating HIGHEST Badge */}
              <section className="hud-card space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-hud text-base font-bold uppercase tracking-wider text-white">14-Day Ratings</h3>
                  <span className="font-mono text-[11px] text-[var(--mm-cyan)]">CONSISTENCY INDEX</span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                  {prog.ratings.map((r) => (
                    <div
                      key={r.id}
                      className={`relative rounded-xl border p-3.5 text-center transition ${
                        r.isHighest
                          ? "border-[var(--mm-amber)] bg-[var(--mm-amber)]/10 shadow-[0_0_20px_rgba(245,158,11,0.16)]"
                          : "border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75"
                      }`}
                    >
                      {r.isHighest && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded bg-[var(--mm-amber)] px-2 py-0.5 font-hud text-[10px] font-bold tracking-widest text-[#07090C]">
                          HIGHEST
                        </span>
                      )}
                      <p className="font-mono text-2xl font-bold text-white">{r.score}</p>
                      <p className="mt-1 font-hud text-[11px] font-bold tracking-widest text-[var(--mm-text-secondary)]">
                        {r.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--mm-text-muted)]">{r.detail}</p>
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <section className="hud-card space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-hud text-base font-bold uppercase tracking-wider text-white">Daily Quests</h3>
                <span className="font-mono text-xs text-[var(--mm-lime)]">RESETS 00:00</span>
              </div>
              <div className="space-y-2.5">
                {prog.dailyQuests.map((q) => {
                  const pct = Math.min(100, Math.round((q.current / Math.max(1, q.target)) * 100));
                  return (
                    <div key={q.id} className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/75 p-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white">{q.title}</p>
                          <p className="mt-0.5 font-mono text-xs text-[var(--mm-text-secondary)]">
                            {q.current}/{q.target} {q.unit} · <span className="text-[var(--mm-lime)]">+{q.xp} XP</span>
                          </p>
                        </div>
                        {q.done ? (
                          <span className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg border border-[var(--mm-lime)]/50 bg-[var(--mm-lime)]/15 px-3 text-xs font-bold text-[var(--mm-lime)]">
                            <IconCheck size={14} /> CLEARED
                          </span>
                        ) : (
                          <button
                            onClick={() => go(q.actionView)}
                            className="mm-tap min-h-11 shrink-0 rounded-lg border border-[var(--mm-amber)] bg-[var(--mm-amber)]/10 px-3.5 font-hud text-xs font-bold uppercase tracking-wider text-[var(--mm-amber)]"
                          >
                            Go Now
                          </button>
                        )}
                      </div>
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--mm-border-subtle)]">
                        <div className="mm-xp-bar-fill h-full rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT RAIL — Matiks Hunter Ranking Shield + 2x2 Stats Overview */}
        <div className="min-w-0 space-y-4">
          {/* Hunter Rank Card */}
          <section className="mm-border-beam">
            <div className="space-y-4 p-5 text-center">
              <div className="flex items-center justify-between text-xs">
                <span className="font-hud font-bold uppercase tracking-wider text-white">Hunter Ranking</span>
                <span className="font-mono text-[var(--mm-cyan)]">SEASON 1</span>
              </div>

              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full mm-rank-aura">
                <RankEmblem tier={prog.rank.tier} size={84} />
              </div>

              <div>
                <p className="font-hud text-xl font-bold uppercase tracking-wider text-[var(--mm-lime)]">
                  {prog.rank.tier}-RANK · {prog.rank.title}
                </p>
                <p className="mt-1 font-mono text-xs text-[var(--mm-text-secondary)]">
                  {prog.rank.nextXp !== null
                    ? `${prog.rank.nextXp - prog.totalXp} XP TO NEXT RANK`
                    : "MAX RANK ACHIEVED"}
                </p>
              </div>

              <div className="space-y-1.5 text-left">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--mm-bg-void)]">
                  <div className="mm-xp-bar-fill h-full rounded-full" style={{ width: `${Math.max(6, prog.rank.progressPct)}%` }} />
                </div>
                <div className="flex justify-between font-mono text-[11px] text-[var(--mm-text-secondary)]">
                  <span>XP PROGRESS</span>
                  <span className="text-[var(--mm-lime)]">
                    {prog.totalXp}{prog.rank.nextXp ? ` / ${prog.rank.nextXp}` : " MAX"}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 2x2 Stats Overview (Matiks right rail) */}
          <section className="hud-card space-y-3">
            <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-white">Stats Overview</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/80 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-white">{prog.bestStreak}</span>
                  <IconFlame size={20} className="mm-flame-pulse text-[var(--mm-amber)]" />
                </div>
                <p className="mt-1 font-hud text-[11px] uppercase tracking-wider text-[var(--mm-text-secondary)]">
                  Max Streak
                </p>
              </div>

              <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/80 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-white">{prog.currentRhythm}</span>
                  <IconFlame size={20} className="text-[var(--mm-lime)]" />
                </div>
                <p className="mt-1 font-hud text-[11px] uppercase tracking-wider text-[var(--mm-text-secondary)]">
                  Current Rhythm
                </p>
              </div>

              <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/80 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-[var(--mm-violet)]">{prog.shieldsRemaining}/2</span>
                  <IconShield size={20} className="text-[var(--mm-violet)]" />
                </div>
                <p className="mt-1 font-hud text-[11px] uppercase tracking-wider text-[var(--mm-text-secondary)]">
                  Grace Shields
                </p>
              </div>

              <div className="rounded-xl border border-[var(--mm-border-subtle)] bg-[var(--mm-bg-void)]/80 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-[var(--mm-lime)]">{prog.totalXp}</span>
                  <IconBolt size={20} className="text-[var(--mm-lime)]" />
                </div>
                <p className="mt-1 font-hud text-[11px] uppercase tracking-wider text-[var(--mm-text-secondary)]">
                  Total XP
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--mm-violet)]/30 bg-[var(--mm-violet)]/8 p-3 text-xs text-[var(--mm-text-secondary)]">
              <span className="font-semibold text-[var(--mm-violet)]">No-Shame Rhythm:</span> 2 weekly Grace Shields automatically protect your rhythm on exam or travel days. Active days never reset.
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
