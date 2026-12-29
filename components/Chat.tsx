"use client";
import { useRef, useState } from "react";
import { InkBrushDivider, TornInkBanner } from "@/components/InkPrimitives";
import type { ChatMessage, Lang } from "@/lib/types";

const STARTERS = [
  "How do I link PhonePe or GPay bills?",
  "How can I hit my protein target cheaply in hostel?",
  "How do weekly and monthly goal alerts work?",
  "Give me a quick 20-minute room workout.",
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
        "I am MessMacro AI powered by Sarvam-105B. Ask me for app help, hostel nutrition tips, budget planning, or a normal chat.",
      createdAt: Date.now(),
      source: "sarvam",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-hud text-[11px] uppercase tracking-[0.18em] text-[#FF1E2D]">
              SARVAM-105B // NEURAL SUPPORT LINK
            </p>
            <h1 className="font-hud text-2xl font-black uppercase tracking-wider text-[#F8F8FA]">
              AI Support &amp; Chat
            </h1>
          </div>
          <span className="ink-badge">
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

      <section className="ink-panel flex h-[52vh] min-h-[320px] flex-col p-0">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"} mm-ink-slide`}
            >
              <div
                className={`max-w-[85%] rounded px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "border border-[#FF1E2D] bg-[#B9101C] text-[#F8F8FA] shadow-[3px_3px_0_#000000]"
                    : "border border-[#24242F] bg-[#0A0A0E] text-[#F8F8FA] shadow-[3px_3px_0_#000000]"
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
                {m.role === "assistant" && m.source && (
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-[#A2A2B2]">
                    {m.source === "sarvam"
                      ? "Sarvam-105B"
                      : m.source === "safety"
                        ? "Safety Shield"
                        : "Offline Helper"}
                  </p>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex justify-start">
              <div className="rounded border border-[#FF1E2D]/50 bg-[#0A0A0E] px-3.5 py-2 text-xs font-mono text-[#FF1E2D]">
                Thinking via Sarvam-105B...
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
            placeholder="Ask about MessMacro, hostel meals, UPI bills, or chat..."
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
