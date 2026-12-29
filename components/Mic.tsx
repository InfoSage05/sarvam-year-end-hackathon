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
import { IconCheck, IconClose, IconMic } from "./Icons";

const blank = { day: null, slot: null, dishId: null, qty: null, mode: null, amount: null, label: null, time: null, sessionType: null };

/** Sentences to tap in the sample, so no microphone is necessary. The tap uses the live model. */
const EXAMPLES: { text: string; saved: Action[] }[] = [
  { text: "teen roti, dal nahi li", saved: [{ ...blank, type: "change_portion", dishId: "roti", qty: 3, mode: "set" }, { ...blank, type: "change_portion", dishId: "dal", mode: "remove" }] },
  { text: "aaj gym nahi gaya", saved: [{ ...blank, type: "skip_session", day: "today" }] },
  { text: "egg biryani order ki, 160 rupaye", saved: [{ ...blank, type: "log_order", dishId: "egg-biryani", qty: 1 }, { ...blank, type: "add_expense", amount: 160 }] },
];

type Reply = { transcript: string; safe: boolean; actions: Action[]; question: string | null };

export default function Mic({
  open,
  setOpen,
  t,
  lang,
  menu,
  sample,
  onDone,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  t: Messages;
  lang: Lang;
  menu?: Menu;
  sample?: boolean;
  onDone: (a: Applied) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState<Applied | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  async function send(input: { audio?: Blob; text?: string }, saved?: Action[]) {
    setBusy(true);
    setNote("");
    setResult(null);
    const slot = currentSlot();
    const form = new FormData();
    form.set("meta", JSON.stringify({ slot, today: menuItems(menu, isoDate(), slot, []).map((i) => i.dishId), text: input.text }));
    if (input.audio) form.set("audio", input.audio, "clip");
    try {
      const reply = await call<Reply>("/api/assist", { method: "POST", body: form, headers: sampleHeaders(sample) });
      if (!reply.safe) return setNote(SAFE_REPLY[lang]);
      const applied = await applyActions(reply.actions);
      setResult(applied);
      setNote(`"${reply.transcript}"${reply.question ? ` — ${reply.question === "unclear" ? "Check the result. A part was not clear." : reply.question}` : ""}`);
      onDone(applied);
    } catch (e) {
      if (saved) {
        const applied = await applyActions(saved);
        setResult(applied);
        setNote("Saved example (the live service did not answer).");
        onDone(applied);
      } else {
        setNote((e as Error).message);
      }
    } finally {
      setBusy(false);
    }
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
      r.onstop = () => {
        clearTimeout(timer);
        stream.getTracks().forEach((x) => x.stop());
        setRecording(false);
        void send({ audio: new Blob(parts, { type: r.mimeType }) });
      };
      recorder.current = r;
      r.start();
      setRecording(true);
    } catch {
      setNote("The microphone is not available. Type your message.");
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/65 p-3 pb-24 backdrop-blur-sm md:items-center md:pb-6">
      <div className="mm-border-beam mm-system-enter w-full max-w-md">
        <div className="max-h-[75dvh] space-y-3.5 overflow-y-auto p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-hud text-sm font-bold uppercase tracking-wider text-[var(--mm-lime)]">
                Sarvam Voice Command
              </p>
              <p className="text-xs text-[var(--mm-text-secondary)]">Speak or type in English / Hindi</p>
            </div>
            <button
              className="mm-tap flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mm-border-strong)] text-[var(--mm-text-secondary)]"
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              <IconClose />
            </button>
          </div>

          <button
            className={`w-full ${recording ? "btn-outline-lime border-[var(--mm-magenta)] text-[var(--mm-magenta)]" : "btn-lime"}`}
            onClick={toggle}
            disabled={busy}
          >
            <IconMic size={18} />
            {recording ? `${t.stop} Recording` : t.speak}
          </button>

          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) {
                void send({ text });
                setText("");
              }
            }}
          >
            <input
              className="hud-field"
              value={text}
              maxLength={400}
              onChange={(e) => setText(e.target.value)}
              placeholder={t.type}
            />
            <button className="btn-ghost shrink-0 px-4" disabled={busy}>
              {t.send}
            </button>
          </form>

          {sample && (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--mm-text-muted)]">
                Quick Test Prompts
              </p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((x) => (
                  <button
                    key={x.text}
                    disabled={busy}
                    className="mm-tap min-h-10 rounded-full border border-[var(--mm-border-strong)] bg-[var(--mm-bg-void)] px-3 py-1.5 text-xs text-[var(--mm-text-primary)] hover:border-[var(--mm-cyan)]"
                    onClick={() => send({ text: x.text }, x.saved)}
                  >
                    {x.text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {busy && (
            <div className="flex items-center gap-2 text-xs text-[var(--mm-cyan)]">
              <span className="h-2 w-2 animate-ping rounded-full bg-[var(--mm-cyan)]" />
              Processing with Sarvam AI...
            </div>
          )}

          {note && (
            <p className="rounded-xl border border-[var(--mm-amber)]/35 bg-[var(--mm-amber)]/10 p-3 text-xs text-[var(--mm-text-primary)]">
              {note}
            </p>
          )}

          {result && result.lines.length > 0 && (
            <div className="space-y-2 rounded-xl border border-[var(--mm-lime)]/40 bg-[var(--mm-lime)]/10 p-3">
              <ul className="space-y-1 text-xs font-medium text-white">
                {result.lines.map((l, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <IconCheck size={14} className="shrink-0 text-[var(--mm-lime)]" />
                    <span>{niceDates(l, lang)}</span>
                  </li>
                ))}
              </ul>
              <button
                className="btn-ghost min-h-10 w-full text-xs"
                onClick={async () => {
                  await result.undo();
                  setResult(null);
                  setNote("Undone.");
                }}
              >
                {t.undo}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
