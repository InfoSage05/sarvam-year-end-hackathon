"use client";
import { useEffect, useRef, useState } from "react";
import { CyberScrambleText } from "@/components/CyberTransition";
import { ExerciseVisual, getFormCue } from "@/components/ExerciseVisual";
import { InkBrushDivider, TornInkBanner } from "@/components/InkPrimitives";
import { WebCoach } from "@/components/WebCoach";
import { subscribeCoachSpeaking } from "@/lib/client/api";
import { SARVAM_LANGUAGES, type RegionalLang } from "@/lib/languages";
import type { ChatMessage, DayGymPlan, Lang } from "@/lib/types";

const STARTERS = [
  "Aaj ka workout dikhao with exercise demos!",
  "Hostel mein cheap protein kaise pura karu?",
  "How do I link PhonePe or GPay bills?",
  "Coach, hype me up before gym!",
];

export function Chat({
  lang,
  regionalLang = "hinglish",
  onChangeRegionalLang,
  todayPlan,
  context,
}: {
  lang: Lang;
  regionalLang?: RegionalLang;
  onChangeRegionalLang?: (next: RegionalLang) => void;
  todayPlan?: DayGymPlan;
  context: {
    proteinLogged: number;
    proteinTarget: number;
    safeToday: number;
    monthLeft: number;
    rank: string;
  };
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hey champ! I am your MessMacro gym trainer and hostel buddy powered by Sarvam-105B. Ask me about meals, workouts, PhonePe/GPay bills, or press Ctrl+V to paste an image.",
      createdAt: Date.now(),
      source: "sarvam",
    },
  ]);
  const [input, setInput] = useState("");
  const [pastedImg, setPastedImg] = useState<{ dataUrl: string; name: string } | null>(null);
  const [showExerciseDemos, setShowExerciseDemos] = useState(true);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => subscribeCoachSpeaking(setSpeaking), []);

  function attachImageFile(file: File) {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPastedImg({ dataUrl: reader.result, name: file.name || "pasted-image.png" });
      }
    };
    reader.readAsDataURL(file);
  }

  function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) {
          e.preventDefault();
          attachImageFile(f);
          return;
        }
      }
    }
  }

  async function sendText(raw: string) {
    const text = raw.trim();
    if ((!text && !pastedImg) || busy) return;
    const attached = pastedImg;
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: text || "Sent an image",
      imageDataUrl: attached?.dataUrl,
      imageName: attached?.name,
      createdAt: Date.now(),
    };
    const nextHistory = [...messages, userMsg].slice(-8);
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setPastedImg(null);
    if (/workout|exercise|gym|demo|split|leg|chest|back/i.test(text)) {
      setShowExerciseDemos(true);
    }
    setBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          hasImage: !!attached,
          imageName: attached?.name,
          history: nextHistory.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
          context: { lang, regionalLang, ...context },
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        message?: string;
        source?: "sarvam" | "offline" | "safety";
      };
      const replyText = data.reply || data.message || "The chat service did not answer. Try again.";
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: replyText,
          createdAt: Date.now(),
          source: data.source ?? "offline",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: "You appear to be offline. Use Today, Money, Gym, or Week tabs directly.",
          createdAt: Date.now(),
          source: "offline",
        },
      ]);
    } finally {
      setBusy(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  }

  return (
    <div className="space-y-4 mm-system-enter">
      <TornInkBanner>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-hud text-[11px] uppercase tracking-[0.18em] text-[#FF1E2D]">
              SARVAM-105B // GYM TRAINER &amp; FRIEND
            </p>
            <h1 className="cyber-title text-3xl text-[#F8F8FA]">
              <CyberScrambleText text="WEB-COACH CHAT" />
            </h1>
            <div className="mt-2">
              <WebCoach
                variant="peek"
                size={96}
                state={busy ? "thinking" : speaking ? "speaking" : "idle"}
                caption={busy ? "Coach is thinking..." : speaking ? "Speaking live..." : "Ready to train — paste an image or ask!"}
              />
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 self-start">
            <span className="ink-badge">
              <span>RANK {context.rank} • ₹{Math.round(context.safeToday)} SAFE</span>
            </span>
            <label className="flex items-center gap-1.5 rounded border border-[#353545] bg-[#070709] px-2 py-1 text-[11px] text-[#A2A2B2]">
              <span className="font-mono text-[10px] uppercase text-[#FF1E2D]">SARVAM LANG</span>
              <select
                value={regionalLang}
                onChange={(e) => onChangeRegionalLang?.(e.target.value as RegionalLang)}
                aria-label="Select Sarvam conversation language"
                className="bg-transparent font-mono text-xs font-bold text-[#F8F8FA] focus:outline-none"
              >
                {SARVAM_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-[#070709] text-[#F8F8FA]">
                    {l.label} ({l.native})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <InkBrushDivider className="mt-2 h-2.5 w-full" />
      </TornInkBanner>

      {/* Today's Suggested Animated Exercise Strip */} 
      {todayPlan && todayPlan.exercises.length > 0 && (
        <section className="ink-panel space-y-2.5 !p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF1E2D]">
                COACH SUGGESTED TODAY · {todayPlan.label}
              </p>
              <p className="font-hud text-xs font-bold text-white">Animated Exercise Demos</p>
            </div>
            <button
              type="button"
              onClick={() => setShowExerciseDemos((v) => !v)}
              className="rounded border border-[#353545] bg-[#070709] px-2.5 py-1 font-mono text-[10px] uppercase text-[#A2A2B2] hover:border-[#FF1E2D] hover:text-white"
            >
              {showExerciseDemos ? "Hide Demos" : "Show Demos"}
            </button>
          </div>
          {showExerciseDemos && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {todayPlan.exercises.slice(0, 4).map((ex) => (
                <div key={ex.id} className="flex items-center gap-2.5 rounded-lg border border-[#24242F] bg-[#070709] p-2">
                  <ExerciseVisual name={ex.name} bodyPart={ex.bodyPart} size={56} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-hud text-xs font-bold text-white">{ex.name}</p>
                    <p className="font-mono text-[10px] text-[#FF1E2D]">{ex.sets} × {ex.reps} · {ex.minutes}m</p>
                    <p className="mt-0.5 line-clamp-2 text-[10px] text-[#A2A2B2]">{getFormCue(ex.name, ex.bodyPart)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        {STARTERS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendText(q)}
            disabled={busy}
            className="mm-tap rounded border border-[#353545] bg-[#111116] px-3 py-1.5 text-left text-xs text-[#F8F8FA] hover:border-[#FF1E2D] hover:bg-[#FF1E2D]/10"
          >
            {q}
          </button>
        ))}
      </div>

      <section className="ink-panel flex h-[52vh] min-h-[320px] flex-col !p-0">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-end gap-2 ${m.role === "user" ? "justify-end" : "justify-start"} mm-ink-slide`}
            >
              {m.role === "assistant" && <WebCoach variant="badge" size={34} state={speaking ? "speaking" : "idle"} />}
              <div
                className={`max-w-[82%] rounded px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "border border-[#FF1E2D] bg-[#B9101C] text-[#F8F8FA] shadow-[3px_3px_0_#000000]"
                    : "border border-[#24242F] bg-[#0A0A0E] text-[#F8F8FA] shadow-[3px_3px_0_#000000]"
                }`}
              >
                {m.imageDataUrl && (
                  <img
                    src={m.imageDataUrl}
                    alt={m.imageName || "Attached image"}
                    className="mb-2 max-h-48 w-auto rounded border border-white/20 object-contain"
                  />
                )}
                <p className="whitespace-pre-wrap">{m.content}</p>
                {m.role === "assistant" && m.source && (
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-[#A2A2B2]">
                    {m.source === "sarvam"
                      ? "Web-Coach · Sarvam-105B"
                      : m.source === "safety"
                        ? "Safety Shield"
                        : "Offline Coach"}
                  </p>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-2">
              <WebCoach variant="badge" size={34} state="thinking" />
              <div className="rounded border border-[#FF1E2D]/50 bg-[#0A0A0E] px-3.5 py-2 text-xs font-mono text-[#FF1E2D]">
                Coach is typing via Sarvam-105B...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {pastedImg && (
          <div className="flex items-center gap-2.5 border-t border-[#24242F] bg-[#111116] px-3 py-2">
            <img src={pastedImg.dataUrl} alt="Pasted preview" className="h-12 w-12 rounded border border-[#FF1E2D] object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-xs text-[#F8F8FA]">{pastedImg.name}</p>
              <p className="text-[10px] text-[#A2A2B2]">Image attached · press Send</p>
            </div>
            <button
              type="button"
              onClick={() => setPastedImg(null)}
              className="rounded border border-[#353545] px-2 py-1 font-mono text-[10px] text-[#A2A2B2] hover:border-[#FF1E2D] hover:text-[#FF1E2D]"
            >
              Remove
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendText(input);
          }}
          onPaste={handlePaste}
          className="flex items-center gap-2 border-t border-[#24242F] bg-[#070709] p-3"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) attachImageFile(f);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            title="Attach or paste image (Ctrl+V)"
            className="mm-tap shrink-0 rounded border border-[#353545] bg-[#111116] px-2.5 py-2.5 font-mono text-[11px] font-bold uppercase text-[#F8F8FA] hover:border-[#FF1E2D] hover:text-[#FF1E2D]"
          >
            + IMG
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPaste={handlePaste}
            placeholder="Ask Web-Coach or press Ctrl+V to paste an image..."
            className="hud-field text-sm"
            disabled={busy}
          />
          <button type="submit" disabled={busy || (!input.trim() && !pastedImg)} className="btn-crimson px-5 text-xs">
            Send
          </button>
        </form>
      </section>
    </div>
  );
}
