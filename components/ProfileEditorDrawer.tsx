"use client";
import { useRef } from "react";
import { ALLERGENS, type Profile as ProfileType } from "@/lib/types";
import { AVATARS, AnimeAvatar, IconClose } from "./Icons";

export interface ProfileEditorDrawerProps {
  draft: ProfileType;
  editError: string;
  onPatch: (p: Partial<ProfileType>) => void;
  onPickPhoto: (file?: File) => Promise<void>;
  onSave: () => Promise<void>;
  onClose: () => void;
}

export function ProfileEditorDrawer({
  draft,
  editError,
  onPatch,
  onPickPhoto,
  onSave,
  onClose,
}: ProfileEditorDrawerProps) {
  const editorPhotoInput = useRef<HTMLInputElement | null>(null);
  const under18 = draft.age < 18;

  return (
    <section className="mm-border-beam mm-system-enter">
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-hud text-base font-bold uppercase tracking-wider text-[var(--mm-cyan)]">
            System // Edit Profile &amp; Details
          </h3>
          <button
            onClick={onClose}
            aria-label="Close editor"
            className="mm-tap flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mm-border-strong)] text-[var(--mm-text-secondary)]"
          >
            <IconClose />
          </button>
        </div>

        {/* Custom Gallery Photo + Optional Emblems */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--mm-text-secondary)]">
            Profile Photo (Your Gallery)
          </p>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#24242F] bg-[#070709] p-3">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#FF1E2D]/60 bg-[#111116]">
              <AnimeAvatar avatarId={draft.avatarId} photoUrl={draft.avatarDataUrl} size={60} />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-xs text-[#F8F8FA]">
                {draft.avatarDataUrl ? "Using your gallery photo" : "Choose a photo from your device gallery"}
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={editorPhotoInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void onPickPhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => editorPhotoInput.current?.click()}
                  className="btn-crimson min-h-9 px-3 py-1.5 text-xs"
                >
                  Upload from Gallery
                </button>
                {draft.avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => onPatch({ avatarDataUrl: undefined })}
                    className="btn-ghost min-h-9 px-3 py-1.5 text-xs"
                  >
                    Remove Photo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--mm-text-muted)]">
              Or Pick a Built-In Emblem
            </p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {AVATARS.map((av) => {
                const active = !draft.avatarDataUrl && (draft.avatarId ?? "monarch") === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => onPatch({ avatarId: av.id, avatarDataUrl: undefined })}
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
        </div>

        {/* Identity Fields */}
        {editError && (
          <p className="rounded-lg border border-[#FF1E2D] bg-[#FF1E2D]/15 px-3 py-2 text-xs font-medium text-[#F8F8FA]">
            {editError}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Display Name
            <input
              className="hud-field mt-1"
              maxLength={32}
              value={draft.displayName ?? ""}
              onChange={(e) => onPatch({ displayName: e.target.value })}
              placeholder="Your Name"
            />
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Username / Handle
            <input
              className="hud-field mt-1 font-mono uppercase"
              maxLength={20}
              value={draft.handle ?? ""}
              onChange={(e) => onPatch({ handle: e.target.value })}
              placeholder="USERNAME"
            />
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            College / Campus
            <input
              className="hud-field mt-1"
              maxLength={40}
              value={draft.college ?? ""}
              onChange={(e) => onPatch({ college: e.target.value })}
              placeholder="IIT / NIT / University"
            />
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Hostel / PG
            <input
              className="hud-field mt-1"
              maxLength={40}
              value={draft.hostel ?? ""}
              onChange={(e) => onPatch({ hostel: e.target.value })}
              placeholder="Hostel 4 · Mess B"
            />
          </label>
        </div>

        {/* Body & Target Specs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Sex
            <select
              className="hud-field mt-1"
              value={draft.sex}
              onChange={(e) => onPatch({ sex: e.target.value as ProfileType["sex"] })}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Age
            <input
              className="hud-field mt-1 font-mono"
              type="number"
              min={13}
              max={90}
              value={draft.age}
              onChange={(e) => {
                const nextAge = Number(e.target.value);
                onPatch({ age: nextAge, adult: nextAge >= 18 });
              }}
            />
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Height (cm)
            <input
              className="hud-field mt-1 font-mono"
              type="number"
              min={120}
              max={220}
              value={draft.heightCm}
              onChange={(e) => onPatch({ heightCm: Number(e.target.value) })}
            />
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Weight (kg)
            <input
              className="hud-field mt-1 font-mono"
              type="number"
              min={35}
              max={200}
              value={draft.weightKg}
              onChange={(e) => onPatch({ weightKg: Number(e.target.value) })}
            />
          </label>
        </div>

        {under18 && (
          <p className="rounded-lg border border-[#FF1E2D]/50 bg-[#FF1E2D]/10 px-3 py-2 text-xs text-[#F8F8FA]">
            Users under 18 see food nutrition values only (adult calorie/protein targets are paused for safety).
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Goal
            <select
              className="hud-field mt-1"
              value={draft.goal}
              onChange={(e) => onPatch({ goal: e.target.value as ProfileType["goal"] })}
            >
              <option value="strength">Strength</option>
              <option value="health">Health</option>
              <option value="lose">Fat Loss</option>
              <option value="gain">Muscle Gain</option>
            </select>
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Activity
            <select
              className="hud-field mt-1"
              value={draft.activity}
              onChange={(e) => onPatch({ activity: e.target.value as ProfileType["activity"] })}
            >
              <option value="low">Low</option>
              <option value="light">Light</option>
              <option value="moderate">Moderate</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Diet
            <select
              className="hud-field mt-1"
              value={draft.diet}
              onChange={(e) => onPatch({ diet: e.target.value as ProfileType["diet"] })}
            >
              <option value="veg">Veg</option>
              <option value="egg">Egg</option>
              <option value="nonveg">Non-Veg</option>
              <option value="vegan">Vegan</option>
              <option value="jain">Jain</option>
            </select>
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Equipment
            <select
              className="hud-field mt-1"
              value={draft.equipment}
              onChange={(e) => onPatch({ equipment: e.target.value as ProfileType["equipment"] })}
            >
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
            <input
              className="hud-field mt-1 font-mono"
              maxLength={30}
              value={draft.socials?.instagram ?? ""}
              onChange={(e) => onPatch({ socials: { ...draft.socials, instagram: e.target.value } })}
              placeholder="@handle"
            />
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            X / Twitter
            <input
              className="hud-field mt-1 font-mono"
              maxLength={30}
              value={draft.socials?.x ?? ""}
              onChange={(e) => onPatch({ socials: { ...draft.socials, x: e.target.value } })}
              placeholder="@handle"
            />
          </label>
          <label className="text-xs text-[var(--mm-text-secondary)]">
            Discord
            <input
              className="hud-field mt-1 font-mono"
              maxLength={30}
              value={draft.socials?.discord ?? ""}
              onChange={(e) => onPatch({ socials: { ...draft.socials, discord: e.target.value } })}
              placeholder="username"
            />
          </label>
        </div>

        {/* Strict Allergens */}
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
                  onClick={() =>
                    onPatch({ allergies: on ? draft.allergies.filter((x) => x !== a) : [...draft.allergies, a] })
                  }
                  className={`mm-tap min-h-11 rounded-lg border px-3 text-xs font-semibold uppercase tracking-wide ${
                    on
                      ? "border-[var(--mm-amber)] bg-[var(--mm-amber)]/15 text-[var(--mm-amber)]"
                      : "border-[var(--mm-border-subtle)] text-[var(--mm-text-secondary)]"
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
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--mm-lime)]"
              checked={draft.adult}
              disabled={under18}
              onChange={(e) => onPatch({ adult: e.target.checked })}
            />
            I confirm I am 18 or older
          </label>
          <label className="flex min-h-9 items-start gap-2.5 text-[var(--mm-text-secondary)]">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-[var(--mm-violet)]"
              checked={draft.condition}
              onChange={(e) => onPatch({ condition: e.target.checked })}
            />
            Pregnant/breastfeeding, kidney disease, diabetes, medical diet, or past eating disorder (shows food values only)
          </label>
        </div>

        <div className="flex gap-2">
          <button className="btn-lime flex-1" onClick={onSave}>
            Save Profile
          </button>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </section>
  );
}
