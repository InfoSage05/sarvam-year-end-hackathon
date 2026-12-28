"use client";
import { useState } from "react";
import { DISH } from "@/data";
import { calendarFile, stopPush, syncPush, ensureSessions } from "@/lib/client/reminders";
import { call } from "@/lib/client/api";
import { db, exportAll, setKv, wipe } from "@/lib/db";
import { addDays } from "@/lib/date";
import { SLOTS, type Menu, type Profile, type Slot } from "@/lib/types";
import type { AppData } from "./App";

const download = (blob: Blob, name: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); };
const BLANK: Profile = { adult: false, sex: "male", age: 20, heightCm: 170, weightKg: 65, activity: "light", goal: "health", diet: "veg", allergies: [], blocked: [], equipment: "none", condition: false };

export default function Settings({ data, go }: { data: AppData; go: (v: string) => void }) {
  const { settings, t } = data;
  const [p, setP] = useState<Profile>(data.profile ?? BLANK);
  const [note, setNote] = useState("");
  const [usual, setUsual] = useState<Partial<Record<Slot, string>>>({});
  const [code, setCode] = useState("");
  const set = (patch: Partial<Profile>) => setP({ ...p, ...patch });
  const setS = (patch: Partial<typeof settings>) => setKv("settings", { ...settings, ...patch });
  const num = (label: string, key: "age" | "heightCm" | "weightKg", min: number, max: number) => <label className="text-sm">{label}<input className="field" type="number" min={min} max={max} value={p[key]} onChange={(e) => set({ [key]: Number(e.target.value) })} /></label>;
  const select = <K extends keyof Profile>(label: string, key: K, values: string[]) => <label className="text-sm">{label}<select className="field" value={String(p[key])} onChange={(e) => set({ [key]: e.target.value } as Partial<Profile>)}>{values.map((v) => <option key={v}>{v}</option>)}</select></label>;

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
    // An empty box keeps the meal that is saved now.
    if (!Object.keys(typed).length) return setNote(`Write at least one dish.${missing}`);
    await setKv("menu", Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, { ...data.menu?.[d], ...typed }])) as Menu);
    setNote(`Your usual meals are saved.${missing}`);
  }

  return (
    <div className="space-y-3">
      <section className="card grid grid-cols-2 gap-2">
        <h2 className="col-span-2 font-semibold">Your details (for targets)</h2>
        <label className="col-span-2 flex gap-2"><input type="checkbox" checked={p.adult} onChange={(e) => set({ adult: e.target.checked })} />I am 18 or older</label>
        {select("Sex", "sex", ["male", "female"])}{num("Age", "age", 18, 90)}{num("Height (cm)", "heightCm", 120, 220)}{num("Weight (kg)", "weightKg", 35, 200)}
        {select("Activity", "activity", ["low", "light", "moderate", "high"])}{select("Goal", "goal", ["health", "strength", "lose", "gain"])}
        {select("Diet", "diet", ["veg", "egg", "nonveg", "vegan", "jain"])}{select("Equipment", "equipment", ["none", "kettle", "stove"])}
        <div className="col-span-2 flex flex-wrap gap-3 text-sm">Allergies:{["milk", "egg", "peanut", "soy", "gluten", "nuts"].map((a) => <label key={a}><input type="checkbox" checked={p.allergies.includes(a)} onChange={(e) => set({ allergies: e.target.checked ? [...p.allergies, a] : p.allergies.filter((x) => x !== a) })} /> {a}</label>)}</div>
        <label className="col-span-2 flex gap-2 text-sm"><input type="checkbox" checked={p.condition} onChange={(e) => set({ condition: e.target.checked })} />One of these applies: pregnant or breastfeeding, kidney disease, diabetes, a medical diet, or a past eating disorder</label>
        <button className="btn col-span-2" disabled={!p.adult || p.age < 18} onClick={async () => { await setKv("profile", p); setNote(p.condition ? "Saved. Speak to a doctor or dietitian. The app shows food values only." : "Saved."); }}>{t.save}</button>
      </section>

      <section className="card grid grid-cols-2 gap-2 text-sm">
        <h2 className="col-span-2 text-base font-semibold">Plan</h2>
        <label>Language<select className="field" value={settings.lang} onChange={(e) => setS({ lang: e.target.value as "en" | "hi" })}><option value="en">English</option><option value="hi">हिन्दी</option></select></label>
        <label>Food money a month (₹)<input className="field" type="number" value={settings.monthlyMoney} onChange={(e) => setS({ monthlyMoney: Number(e.target.value) })} /></label>
        <label>Stays for this month (₹)<input className="field" type="number" placeholder="optional" defaultValue={settings.firstMonth?.left} onBlur={(e) => e.target.value && setS({ firstMonth: { left: Number(e.target.value), date: data.today } })} /></label>
        <label>Gym days a week<select className="field" value={settings.gymDays} onChange={async (e) => { await setS({ gymDays: Number(e.target.value) }); await db.sessions.where("date").aboveOrEqual(addDays(data.today, 1)).delete(); await ensureSessions(); }}>{[2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label>Place<select className="field" value={settings.place} onChange={(e) => setS({ place: e.target.value as "gym" | "room" })}><option value="gym">gym</option><option value="room">room</option></select></label>
        <label>Gym time<input className="field" type="time" value={settings.gymTime} onChange={(e) => setS({ gymTime: e.target.value })} /></label>
        <label>Night summary<input className="field" type="time" value={settings.nightTime} onChange={(e) => setS({ nightTime: e.target.value })} /></label>
        <button className="btn2" onClick={async () => setNote(await syncPush(true))}>{t.remindOn}</button>
        <button className="btn2" onClick={async () => { await stopPush(); setNote("Reminders are off."); }}>{t.remindOff}</button>
        <button className="btn2" onClick={async () => download(await calendarFile(), "gym.ics")}>{t.calendar}</button>
      </section>

      <section className="card space-y-2 text-sm">
        <h2 className="text-base font-semibold">Menu</h2>
        <button className="btn2 w-full" onClick={() => go("scan")}>📷 {t.scanMenu}</button>
        <p>No mess? Write your usual meals with these dish IDs, separated with commas.</p>
        {SLOTS.map((s) => <input key={s} className="field" aria-label={t[s]} placeholder={`${t[s]}: roti, dal`} value={usual[s] ?? ""} onChange={(e) => setUsual({ ...usual, [s]: e.target.value })} />)}
        <p className="muted">{[...DISH.values()].filter((d) => d.kind === "mess").map((d) => d.id).join(", ")}</p>
        <button className="btn2" onClick={saveUsual}>{t.saveUsual}</button>
        <div className="flex gap-2">
          <input className="field" placeholder="Hostel code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          <button className="btn2" onClick={async () => { try { await setKv("menu", await call<Menu>(`/api/menu/${code}`)); setNote("Menu loaded."); } catch (e) { setNote((e as Error).message); } }}>{t.get}</button>
          <button className="btn2" disabled={!data.menu} onClick={async () => { try { const r = await call<{ code: string }>("/api/menu/share", { method: "POST", body: JSON.stringify(data.menu) }); setNote(`Your hostel code: ${r.code}`); } catch (e) { setNote((e as Error).message); } }}>{t.share}</button>
        </div>
      </section>

      <section className="card flex flex-wrap gap-2">
        <button className="btn2" onClick={async () => download(new Blob([JSON.stringify(await exportAll(), null, 2)], { type: "application/json" }), "messmacro.json")}>{t.exportData}</button>
        <button className="btn2 text-red-600" onClick={async () => { if (confirm("Delete all data on this phone?")) { await stopPush().catch(() => {}); await wipe(); location.href = "/"; } }}>{t.deleteData}</button>
      </section>
      <p className="muted">Most food values are from USDA data. A few are estimates. Prices are typical values. This app is not medical advice.</p>
      {note && <p role="status" className="card sticky bottom-20 z-10 mr-20 border border-orange-500">{note}</p>}
    </div>
  );
}
