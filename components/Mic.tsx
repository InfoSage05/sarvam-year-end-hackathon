"use client";
import { useRef, useState } from "react";
import { applyActions, type Applied } from "@/lib/actions/apply";
import type { Action } from "@/lib/actions/schema";
import { call, sampleHeaders } from "@/lib/client/api";
import { niceDates } from "@/lib/client/format";
import { currentSlot, menuItems } from "@/lib/client/state";
import { isoDate } from "@/lib/date";
import { SAFE_REPLY } from "@/lib/guard/safety";
import type { Messages } from "@/messages";
import type { Lang, Menu } from "@/lib/types";

const blank = { day: null, slot: null, dishId: null, qty: null, mode: null, amount: null, label: null, time: null, sessionType: null };
/** Sentences to tap in the sample, so no microphone is necessary. The tap uses the live model. */
const EXAMPLES: { text: string; saved: Action[] }[] = [
  { text: "teen roti, dal nahi li", saved: [{ ...blank, type: "change_portion", dishId: "roti", qty: 3, mode: "set" }, { ...blank, type: "change_portion", dishId: "dal", mode: "remove" }] },
  { text: "aaj gym nahi gaya", saved: [{ ...blank, type: "skip_session", day: "today" }] },
  { text: "egg biryani order ki, 160 rupaye", saved: [{ ...blank, type: "log_order", dishId: "egg-biryani", qty: 1 }, { ...blank, type: "add_expense", amount: 160 }] },
];

type Reply = { transcript: string; safe: boolean; actions: Action[]; question: string | null };

export default function Mic({ t, lang, menu, sample, onDone }: { t: Messages; lang: Lang; menu?: Menu; sample?: boolean; onDone: (a: Applied) => void }) {
  const [open, setOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState<Applied | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  async function send(input: { audio?: Blob; text?: string }, saved?: Action[]) {
    setBusy(true); setNote(""); setResult(null);
    const slot = currentSlot();
    const form = new FormData();
    form.set("meta", JSON.stringify({ slot, today: menuItems(menu, isoDate(), slot, []).map((i) => i.dishId), text: input.text }));
    if (input.audio) form.set("audio", input.audio, "clip");
    try {
      const reply = await call<Reply>("/api/assist", { method: "POST", body: form, headers: sampleHeaders(sample) });
      if (!reply.safe) return setNote(SAFE_REPLY[lang]);
      const applied = await applyActions(reply.actions);
      setResult(applied);
      setNote(`“${reply.transcript}”${reply.question ? ` — ${reply.question === "unclear" ? "Check the result. A part was not clear." : reply.question}` : ""}`);
      onDone(applied);
    } catch (e) {
      if (saved) { const applied = await applyActions(saved); setResult(applied); setNote("Saved example (the live service did not answer)."); onDone(applied); }
      else setNote((e as Error).message);
    } finally { setBusy(false); }
  }

  async function toggle() {
    if (recording) return recorder.current?.stop();
    if (!localStorage.getItem("notice") && !confirm("Your recording goes to Sarvam AI for processing. We do not store it. Continue?")) return;
    localStorage.setItem("notice", "1");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      const timer = setTimeout(() => r.state === "recording" && r.stop(), 25_000);
      r.onstop = () => { clearTimeout(timer); stream.getTracks().forEach((x) => x.stop()); setRecording(false); void send({ audio: new Blob(parts, { type: r.mimeType }) }); };
      recorder.current = r; r.start(); setRecording(true);
    } catch { setNote("The microphone is not available. Type your message."); }
  }

  if (!open) return <button aria-label={t.speak} onClick={() => setOpen(true)} className="fixed bottom-20 right-4 z-20 h-16 w-16 rounded-full bg-orange-600 text-3xl text-white shadow-lg">🎙</button>;
  return (
    <div className="card fixed inset-x-2 bottom-20 z-20 mx-auto max-h-[65vh] max-w-md space-y-3 overflow-y-auto border border-orange-500">
      <div className="flex gap-2">
        <button className="btn flex-1" onClick={toggle} disabled={busy}>{recording ? `■ ${t.stop}` : `🎙 ${t.speak}`}</button>
        <button className="btn2" onClick={() => setOpen(false)} aria-label="Close">✕</button>
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { void send({ text }); setText(""); } }}>
        <input className="field" value={text} maxLength={400} onChange={(e) => setText(e.target.value)} placeholder={t.type} />
        <button className="btn2" disabled={busy}>{t.send}</button>
      </form>
      {sample && <div className="flex flex-wrap gap-2">{EXAMPLES.map((x) => <button key={x.text} disabled={busy} className="rounded-full border px-3 py-1 text-sm" onClick={() => send({ text: x.text }, x.saved)}>{x.text}</button>)}</div>}
      {busy && <p className="muted">…</p>}
      {note && <p className="text-sm">{note}</p>}
      {result && result.lines.length > 0 && (
        <div>
          <ul className="text-sm font-medium">{result.lines.map((l, i) => <li key={i}>✓ {niceDates(l, lang)}</li>)}</ul>
          <button className="btn2 mt-2" onClick={async () => { await result.undo(); setResult(null); setNote("Undone."); }}>{t.undo}</button>
        </div>
      )}
    </div>
  );
}
