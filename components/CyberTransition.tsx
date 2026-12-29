"use client";
import { useEffect, useState } from "react";

const CODE_CHARS = "01X/#$%<>@!79_";

/**
 * Fires a fast non-blocking Spider Web-Strike + Cyberpunk Coded Blast overlay
 * every time `triggerKey` (active tab/view) changes.
 */
export function TabWebStrikeOverlay({ triggerKey }: { triggerKey: string }) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(true);
    const id = window.setTimeout(() => setActive(false), 460);
    return () => window.clearTimeout(id);
  }, [triggerKey]);

  if (!active) return null;

  return (
    <div
      key={triggerKey}
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {/* Crimson Cyber-Blast Shockwave Ring */}
      <div className="mm-blast-ring absolute left-1/2 top-1/3 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#FF1E2D]" />

      {/* Diagonal Spider Web-Strike Slash SVG */}
      <svg
        viewBox="0 0 1000 600"
        preserveAspectRatio="none"
        className="mm-web-strike absolute inset-0 h-full w-full"
        fill="none"
      >
        {/* Main razor crimson energy slash */}
        <path
          d="M-40 520 L1040 80 L1040 116 L-40 548 Z"
          fill="#FF1E2D"
          fillOpacity="0.88"
        />
        {/* Crisp white silk web core lines */}
        <path
          d="M-20 532 L1020 94"
          stroke="#F8F8FA"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M120 470 L280 280 M420 345 L610 155 M690 230 L870 60"
          stroke="#F8F8FA"
          strokeWidth="2.5"
          opacity="0.85"
        />
        {/* Comic web cross-strands */}
        <path
          d="M210 385 Q260 405 315 390 M515 260 Q575 280 630 255 M760 155 Q815 170 865 145"
          stroke="#F8F8FA"
          strokeWidth="1.8"
          opacity="0.75"
        />
      </svg>

      {/* Brief Cyberpunk Coded Blast Strip */}
      <div className="mm-code-flash absolute right-6 top-20 font-mono text-[11px] font-bold tracking-[0.25em] text-[#F8F8FA]">
        // SYNC::{triggerKey.toUpperCase()} [0xFF1E2D]
      </div>
    </div>
  );
}

/**
 * Cyberpunk Coded-Blast Heading Decoder:
 * Scrambles through cyber code glyphs on mount or text change, then locks cleanly into the real title.
 */
export function CyberScrambleText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplay(text);
      return;
    }

    let frame = 0;
    const totalFrames = 10;
    const timer = window.setInterval(() => {
      frame++;
      if (frame >= totalFrames) {
        setDisplay(text);
        window.clearInterval(timer);
        return;
      }
      const locked = Math.floor((frame / totalFrames) * text.length);
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " " || idx < locked) return ch;
          return CODE_CHARS[(idx + frame * 3) % CODE_CHARS.length];
        })
        .join("");
      setDisplay(next);
    }, 32);

    return () => window.clearInterval(timer);
  }, [text]);

  return <span className={className}>{display}</span>;
}
