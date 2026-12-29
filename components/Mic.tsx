"use client";
import { useEffect, useRef, useState } from "react";
import { applyActions, type Applied } from "@/lib/actions/apply";
import type { Action } from "@/lib/actions/schema";
import { call, sampleHeaders, say, subscribeCoachSpeaking } from "@/lib/client/api";
import { niceDates } from "@/lib/client/format";
import { currentSlot, menuItems } from "@/lib/client/state";
import { isoDate } from "@/lib/date";
import { SAFE_REPLY } from "@/lib/guard/safety";
import type { Lang, Menu } from "@/lib/types";
import type { Messages } from "@/messages";
import { IconCheck, IconClose, IconMic, IconVolume } from "./Icons";
import { WebCoach, type CoachState } from "./WebCoach";

const blank = {
  day: null,
  slot: null,
  dishId: null,
  qty: null,
  mode: null,
  amount: null,
  label: null,
  time: null,
  sessionType: null,
};

/** Sentences to tap in the sample, so no microphone is necessary. The tap uses the live model. */
const EXAMPLES: { text: string; saved: Action[] }[] = [
  {
    text: "teen roti, dal nahi li",
    saved: [
      { ...blank, type: "change_portion", dishId: "roti", qty: 3, mode: "set" },
      { ...blank, type: "change_portion", dishId: "dal", mode: "remove" },
    ],
  },
  { text: "aaj gym nahi gaya", saved: [{ ...blank, type: "skip_session", day: "today" }] },
  {
    text: "egg biryani order ki, 160 rupaye",
    saved: [
      { ...blank, type: "log_order", dishId: "egg-biryani", qty: 1 },
      { ...blank, type: "add_expense", amount: 160 },
    ],
  },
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
  const [speaking, setSpeaking] = useState(false);
  const [note, setNote] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState<Applied | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  useEffect(() => subscribeCoachSpeaking(setSpeaking), []);

  const coachState: CoachState = recording ? "listening" : busy ? "thinking" : speaking ? "speaking" : "idle";
  const coachCaption = recording
    ? "I'm all ears — speak now!"
    : busy
      ? "Running Sarvam AI..."
      : speaking
        ? "Coach talking (synced to audio)..."
        : "Swung in! Tap Speak or type.";

  async function send(input: { audio?: Blob; text?: string }, saved?: Action[]) {
    setBusy(true);
    setNote("");
    setResult(null);
    const slot = currentSlot();
    const form = new FormData();
    form.set(
      "meta",
      JSON.stringify({ slot, today: menuItems(menu, isoDate(), slot, []).map((i) => i.dishId), text: input.text }),
    );
    if (input.audio) form.set("audio", input.audio, "clip");
    try {
      const reply = await call<Reply>("/api/assist", { method: "POST", body: form, headers: sampleHeaders(sample) });
      if (!reply.safe) return setNote(SAFE_REPLY[lang]);
      const applied = await applyActions(reply.actions);
      setResult(applied);
      setNote(
        `"${reply.transcript}"${
          reply.question
            ? ` — ${reply.question === "unclear" ? "Check the result. A part was not clear." : reply.question}`
            : ""
        }`,
      );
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
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 p-3 pb-24 backdrop-blur-sm md:items-center md:pb-6">
      <div className="mm-border-beam mm-system-enter w-full max-w-md">
        <div className="max-h-[82dvh] space-y-3.5 overflow-y-auto p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-hud text-sm font-black uppercase tracking-wider text-[#FF1E2D]">
                Web-Coach // Voice Channel
              </p>
              <p className="text-xs text-[#A2A2B2]">Speak or type in English / Hindi</p>
            </div>
            <button
              className="mm-tap flex h-10 w-10 items-center justify-center rounded border border-[#353545] text-[#A2A2B2] hover:border-[#FF1E2D] hover:text-[#F8F8FA]"
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              <IconClose />
            </button>
          </div>

          {/* Center-stage upside-down swinging Web-Coach character */}
          <div className="relative flex justify-center overflow-hidden rounded border border-[#24242F] bg-[#070709] pb-3 pt-0 ink-crosshatch">
            <WebCoach state={coachState} variant="hang" size={146} caption={coachCaption} />
          </div>

          <div className="flex gap-2">
            <button
              className={`flex-1 ${recording ? "btn-outline-crimson" : "btn-crimson"}`}
              onClick={toggle}
              disabled={busy}
            >
              <IconMic size={18} />
              {recording ? `${t.stop} Recording` : t.speak}
            </button>
            <button
              type="button"
              title="Test Coach Voice Sync"
              className="btn-ghost shrink-0 px-3 text-xs"
              disabled={busy || speaking}
              onClick={() => void say({ id: "logged", protein: 45, left: 35 }, lang, sample)}
            >
              <IconVolume size={16} className="text-[#FF1E2D]" />
            </button>
          </div>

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
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#767687]">Quick Test Prompts</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((x) => (
                  <button
                    key={x.text}
                    disabled={busy}
                    className="mm-tap min-h-9 rounded border border-[#353545] bg-[#070709] px-3 py-1.5 text-xs text-[#F8F8FA] hover:border-[#FF1E2D]"
                    onClick={() => send({ text: x.text }, x.saved)}
                  >
                    {x.text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {busy && (
            <div className="flex items-center gap-2 text-xs text-[#FF1E2D]">
              <span className="h-2 w-2 animate-ping rounded-full bg-[#FF1E2D]" />
              Processing with Sarvam AI...
            </div>
          )}

          {note && (
            <p className="rounded border border-[#FF1E2D]/45 bg-[#070709] p-3 text-xs text-[#F8F8FA]">{note}</p>
          )}

          {result && result.lines.length > 0 && (
            <div className="space-y-2 rounded border border-[#FF1E2D]/50 bg-[#B9101C]/15 p-3">
              <ul className="space-y-1 text-xs font-medium text-[#F8F8FA]">
                {result.lines.map((l, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <IconCheck size={14} className="shrink-0 text-[#FF1E2D]" />
                    <span>{niceDates(l, lang)}</span>
                  </li>
                ))}
              </ul>
              <button
                className="btn-ghost min-h-9 w-full text-xs"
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
