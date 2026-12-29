"use client";
import { useState } from "react";
import { DISH } from "@/data";
import { calendarFile, stopPush, syncPush, ensureSessions } from "@/lib/client/reminders";
import { call } from "@/lib/client/api";
import { db, exportAll, setKv, wipe } from "@/lib/db";
import { addDays } from "@/lib/date";
import { ALLERGENS, SLOTS, type Menu, type Profile, type Slot } from "@/lib/types";
import type { AppData } from "./App";
import { IconScan, IconUser } from "./Icons";

const download = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const BLANK: Profile = {
  adult: false,
  sex: "male",
  age: 20,
  heightCm: 170,
  weightKg: 65,
  activity: "light",
  goal: "health",
  diet: "veg",
  allergies: [],
  blocked: [],
  equipment: "none",
  condition: false,
};

export default function Settings({ data, go }: { data: AppData; go: (v: string) => void }) {
  const { settings, t } = data;
  const [p, setP] = useState<Profile>(data.profile ?? BLANK);
  const [note, setNote] = useState("");
  const [usual, setUsual] = useState<Partial<Record<Slot, string>>>({});
  const [code, setCode] = useState("");

  const set = (patch: Partial<Profile>) => setP({ ...p, ...patch });
  const setS = (patch: Partial<typeof settings>) => setKv("settings", { ...settings, ...patch });

  const num = (label: string, key: "age" | "heightCm" | "weightKg", min: number, max: number) => (
    <label className="text-xs text-[var(--mm-text-secondary)]">
      {label}
      <input className="hud-field mt-1 font-mono" type="number" min={min} max={max} value={p[key]} onChange={(e) => set({ [key]: Number(e.target.value) })} />
    </label>
  );

  const select = <K extends keyof Profile>(label: string, key: K, values: string[]) => (
    <label className="text-xs text-[var(--mm-text-secondary)]">
      {label}
      <select className="hud-field mt-1" value={String(p[key])} onChange={(e) => set({ [key]: e.target.value } as Partial<Profile>)}>
        {values.map((v) => <option key={v}>{v}</option>)}
      </select>
    </label>
  );

  async function saveUsual() {
    const unknown: string[] = [];
    const typed: Partial<Record<Slot, string[]>> = {};
    for (const s of SLOTS) {
      const ids = (usual[s] ?? "").split(",").map((x) => x.trim()).filter(Boolean).flatMap((x) => {
        const q = x.toLowerCase();
        const dish = DISH.get(q) ?? [...DISH.values()].find((d) => d.name.toLowerCase() === q || d.nameHi === x);
        if (!dish) unknown.push(x);
        return dish ? [dish.id] : [];
      });
      if (ids.length) typed[s] = ids;
    }
    const missing = unknown.length ? ` Not in the food table: ${unknown.join(", ")}.` : "";
    if (!Object.keys(typed).length) return setNote(`Write at least one dish.${missing}`);
    await setKv("menu", Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, { ...data.menu?.[d], ...typed }])) as Menu);
    setNote(`Your usual meals are saved.${missing}`);
  }

  return (
    <div className="mm-system-enter space-y-4">
      <section className="hud-card flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-hud text-sm font-bold uppercase tracking-wider text-white">Hunter Profile & Avatar</p>
          <p className="text-xs text-[var(--mm-text-secondary)]">Customize name, anime avatar, college, and view your Rank & Streaks.</p>
        </div>
        <button className="btn-outline-lime min-h-11 px-4 text-xs" onClick={() => go("profile")}>
          <IconUser size={16} /> Open Profile
        </button>
      </section>

      <section className="hud-card grid grid-cols-2 gap-3">
        <h2 className="col-span-2 font-hud text-sm font-bold uppercase tracking-wider text-[var(--mm-cyan)]">
          Nutrition Targets & Safety
        </h2>
        <label className="col-span-2 flex min-h-10 items-center gap-2.5 text-sm text-white">
          <input type="checkbox" className="h-4 w-4 accent-[var(--mm-lime)]" checked={p.adult} onChange={(e) => set({ adult: e.target.checked })} />
          I am 18 or older
        </label>
        {select("Sex", "sex", ["male", "female"])}
        {num("Age", "age", 18, 90)}
        {num("Height (cm)", "heightCm", 120, 220)}
        {num("Weight (kg)", "weightKg", 35, 200)}
        {select("Activity", "activity", ["low", "light", "moderate", "high"])}
        {select("Goal", "goal", ["health", "strength", "lose", "gain"])}
        {select("Diet", "diet", ["veg", "egg", "nonveg", "vegan", "jain"])}
        {select("Equipment", "equipment", ["none", "kettle", "stove"])}

        <div className="col-span-2 space-y-1.5">
          <p className="text-xs text-[var(--mm-text-secondary)]">Strict Allergies</p>
          <div className="flex flex-wrap gap-2">
            {ALLERGENS.map((a) => {
              const on = p.allergies.includes(a);
              return (
                <label
                  key={a}
                  className={`mm-tap inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold uppercase ${
                    on ? "border-[var(--mm-amber)] bg-[var(--mm-amber)]/15 text-[var(--mm-amber)]" : "border-[var(--mm-border-subtle)] text-[var(--mm-text-secondary)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={(e) => set({ allergies: e.target.checked ? [...p.allergies, a] : p.allergies.filter((x) => x !== a) })}
                  />
                  {a}
                </label>
              );
            })}
          </div>
        </div>

        <label className="col-span-2 flex min-h-10 items-start gap-2.5 text-xs text-[var(--mm-text-secondary)]">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--mm-violet)]" checked={p.condition} onChange={(e) => set({ condition: e.target.checked })} />
          One of these applies: pregnant or breastfeeding, kidney disease, diabetes, a medical diet, or a past eating disorder
        </label>

        <button
          className="btn-lime col-span-2"
          disabled={!p.adult || p.age < 18}
          onClick={async () => {
            await setKv("profile", p);
            setNote(p.condition ? "Saved. Speak to a doctor or dietitian. The app shows food values only." : "Saved.");
          }}
        >
          {t.save}
        </button>
      </section>

      <section className="hud-card grid grid-cols-2 gap-3 text-xs text-[var(--mm-text-secondary)]">
        <h2 className="col-span-2 font-hud text-sm font-bold uppercase tracking-wider text-[var(--mm-cyan)]">
          Plan & Reminders
        </h2>
        <label>
          Language
          <select className="hud-field mt-1" value={settings.lang} onChange={(e) => setS({ lang: e.target.value as "en" | "hi" })}>
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
        </label>
        <label>
          Food money a month (₹)
          <input className="hud-field mt-1 font-mono" type="number" min={0} value={settings.monthlyMoney} onChange={(e) => setS({ monthlyMoney: Math.max(0, Number(e.target.value)) })} />
        </label>
        <label>
          Stays for this month (₹)
          <input className="hud-field mt-1 font-mono" type="number" min={0} placeholder="optional" defaultValue={settings.firstMonth?.left} onBlur={(e) => e.target.value && setS({ firstMonth: { left: Math.max(0, Number(e.target.value)), date: data.today } })} />
        </label>
        <label>
          Gym days a week
          <select
            className="hud-field mt-1"
            value={settings.gymDays}
            onChange={async (e) => {
              await setS({ gymDays: Number(e.target.value) });
              await db.sessions.where("date").aboveOrEqual(addDays(data.today, 1)).delete();
              await ensureSessions();
            }}
          >
            {[2, 3, 4].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label>
          Place
          <select className="hud-field mt-1" value={settings.place} onChange={(e) => setS({ place: e.target.value as "gym" | "room" })}>
            <option value="gym">gym</option>
            <option value="room">room</option>
          </select>
        </label>
        <label>
          Gym time
          <input className="hud-field mt-1 font-mono" type="time" value={settings.gymTime} onChange={(e) => setS({ gymTime: e.target.value })} />
        </label>
        <label className="col-span-2 sm:col-span-1">
          Night summary
          <input className="hud-field mt-1 font-mono" type="time" value={settings.nightTime} onChange={(e) => setS({ nightTime: e.target.value })} />
        </label>
        <div className="col-span-2 flex flex-wrap gap-2 pt-1">
          <button className="btn-ghost flex-1 text-xs" onClick={async () => setNote(await syncPush(true))}>{t.remindOn}</button>
          <button className="btn-ghost flex-1 text-xs" onClick={async () => { await stopPush(); setNote("Reminders are off."); }}>{t.remindOff}</button>
          <button className="btn-ghost flex-1 text-xs" onClick={async () => download(await calendarFile(), "gym.ics")}>{t.calendar}</button>
        </div>
      </section>

      <section className="hud-card space-y-3 text-sm">
        <h2 className="font-hud text-sm font-bold uppercase tracking-wider text-[var(--mm-cyan)]">Mess Menu & Hostel Code</h2>
        <button className="btn-outline-lime w-full text-xs" onClick={() => go("scan")}>
          <IconScan size={16} /> {t.scanMenu}
        </button>
        <p className="text-xs text-[var(--mm-text-secondary)]">No mess? Enter your usual dish IDs separated by commas:</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SLOTS.map((s) => (
            <input key={s} className="hud-field text-xs" aria-label={t[s]} placeholder={`${t[s]}: roti, dal`} value={usual[s] ?? ""} onChange={(e) => setUsual({ ...usual, [s]: e.target.value })} />
          ))}
        </div>
        <p className="font-mono text-[11px] leading-relaxed text-[var(--mm-text-muted)]">
          {[...DISH.values()].filter((d) => d.kind === "mess").map((d) => d.id).join(", ")}
        </p>
        <button className="btn-ghost w-full text-xs" onClick={saveUsual}>{t.saveUsual}</button>
        <div className="flex gap-2">
          <input className="hud-field font-mono uppercase" placeholder="Hostel code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          <button
            className="btn-ghost shrink-0 text-xs"
            onClick={async () => {
              try {
                await setKv("menu", await call<Menu>(`/api/menu/${code}`));
                setNote("Menu loaded.");
              } catch (e) {
                setNote((e as Error).message);
              }
            }}
          >
            {t.get}
          </button>
          <button
            className="btn-ghost shrink-0 text-xs"
            disabled={!data.menu}
            onClick={async () => {
              try {
                const r = await call<{ code: string }>("/api/menu/share", { method: "POST", body: JSON.stringify(data.menu) });
                setNote(`Your hostel code: ${r.code}`);
              } catch (e) {
                setNote((e as Error).message);
              }
            }}
          >
            {t.share}
          </button>
        </div>
      </section>

      <section className="hud-card flex flex-wrap gap-2">
        <button
          className="btn-ghost flex-1 text-xs"
          onClick={async () => download(new Blob([JSON.stringify(await exportAll(), null, 2)], { type: "application/json" }), "messmacro.json")}
        >
          {t.exportData}
        </button>
        <button
          className="btn-ghost flex-1 border-[var(--mm-amber)]/50 text-xs text-[var(--mm-amber)]"
          onClick={async () => {
            if (confirm("Delete all data on this phone?")) {
              await stopPush().catch(() => {});
              await wipe();
              location.href = "/";
            }
          }}
        >
          {t.deleteData}
        </button>
      </section>

      <p className="text-xs text-[var(--mm-text-muted)]">
        Most food values are from USDA FoodData Central. A few are estimates. Prices are typical values. This app is not medical advice.
      </p>

      {note && (
        <p role="status" className="hud-card sticky bottom-24 z-10 border-[var(--mm-lime)]/60 text-xs text-[var(--mm-lime)] md:bottom-6">
          {note}
        </p>
      )}
    </div>
  );
}
