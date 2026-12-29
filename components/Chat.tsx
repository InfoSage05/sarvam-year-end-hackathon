"use client";
import { useEffect, useRef, useState } from "react";
import { CyberScrambleText } from "@/components/CyberTransition";
import { InkBrushDivider, TornInkBanner } from "@/components/InkPrimitives";
import { WebCoach } from "@/components/WebCoach";
import { subscribeCoachSpeaking } from "@/lib/client/api";
import type { ChatMessage, Lang } from "@/lib/types";

const STARTERS = [
  "How do I link PhonePe or GPay bills?",
  "How can I hit my protein target cheaply in hostel?",
  "Give me a quick 20-minute room workout.",
  "Coach, hype me up before leg day!",
];

export function Chat({
  lang,
  context,
}: {
  lang: Lang;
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
        "Hey champ! I am your MessMacro gym trainer and hostel buddy powered by Sarvam-105B. Ask me about meals, workouts, PhonePe/GPay bills, or just talk.",
      createdAt: Date.now(),
      source: "sarvam",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => subscribeCoachSpeaking(setSpeaking), []);

  async function sendText(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: text,
      createdAt: Date.now(),
    };
    const nextHistory = [...messages, userMsg].slice(-8);
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: nextHistory.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
          context: { lang, ...context },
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
                caption={busy ? "Coach is thinking..." : speaking ? "Speaking live..." : "Ready to train — ask anything!"}
              />
            </div>
          </div>
          <span className="ink-badge self-start">
            <span>RANK {context.rank} • ₹{Math.round(context.safeToday)} SAFE</span>
          </span>
        </div>
        <InkBrushDivider className="mt-2 h-2.5 w-full" />
      </TornInkBanner>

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

      <section className="ink-panel flex h-[50vh] min-h-[300px] flex-col p-0">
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendText(input);
          }}
          className="flex gap-2 border-t border-[#24242F] bg-[#070709] p-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Talk to your Web-Coach about gym, meals, bills, or life..."
            className="hud-field text-sm"
            disabled={busy}
          />
          <button type="submit" disabled={busy || !input.trim()} className="btn-crimson px-5 text-xs">
            Send
          </button>
        </form>
      </section>
    </div>
  );
}
