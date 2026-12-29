"use client";

export type CoachState = "idle" | "listening" | "thinking" | "speaking";
export type CoachVariant = "hang" | "peek" | "badge" | "swing" | "flex";

const STATE_LABEL: Record<CoachState, string> = {
  idle: "Ready — tap mic or talk!",
  listening: "Listening live...",
  thinking: "Crunching macros & plan...",
  speaking: "Coach speaking...",
};

/**
 * Original graphic-novel masked Web-Coach SVG character rig.
 * - `hang`: drops upside-down on a web line and swings smoothly (Voice Channel / TTS overlay).
 * - `peek`: leans head out from the corner like a comic panel (AI Chat header).
 * - `badge`: compact friendly masked gym-coach icon (chat avatars & nav).
 */
export function WebCoach({
  state = "idle",
  variant = "hang",
  size = 136,
  caption,
  className = "",
}: {
  state?: CoachState;
  variant?: CoachVariant;
  size?: number;
  caption?: string;
  className?: string;
}) {
  if (variant === "badge") {
    return (
      <div
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#FF1E2D] bg-[#070709] shadow-[2px_2px_0_#000000] ${
          state === "speaking" ? "mm-rank-aura" : ""
        } ${className}`}
        style={{ width: size, height: size }}
        aria-label="Web Coach avatar"
      >
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none">
          <rect width="80" height="80" fill="#0A0A0E" />
          {/* Subtle comic halftone glow */}
          <circle cx="40" cy="40" r="34" fill="#B9101C" fillOpacity="0.22" />
          {/* Masked head */}
          <ellipse cx="40" cy="42" rx="22" ry="26" fill="#FF1E2D" stroke="#070709" strokeWidth="3" />
          {/* Ink web lines */}
          <path d="M40 16v52M18 42h44M24 25l32 34M56 25L24 59" stroke="#070709" strokeWidth="1.4" opacity="0.65" />
          <path d="M22 33c10 4 26 4 36 0M22 52c10-4 26-4 36 0" stroke="#070709" strokeWidth="1.2" opacity="0.55" />
          {/* Expressive comic white lenses */}
          <path
            d="M22 36c4-6 12-5 15 2-4 5-12 5-15-2z"
            fill="#F8F8FA"
            stroke="#070709"
            strokeWidth="2.8"
            className="mm-lens-blink"
          />
          <path
            d="M58 36c-4-6-12-5-15 2 4 5 12 5 15-2z"
            fill="#F8F8FA"
            stroke="#070709"
            strokeWidth="2.8"
            className="mm-lens-blink"
          />
          {/* Gym sweatband accent */}
          <path d="M21 28c11-4 27-4 38 0" stroke="#F8F8FA" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
        </svg>
      </div>
    );
  }

  if (variant === "swing") {
    return (
      <div
        className={`pointer-events-none select-none ${className}`}
        style={{ width: size, height: Math.round(size * 1.15) }}
        aria-hidden="true"
      >
        <div className="mm-web-swing h-full w-full origin-top">
          <svg viewBox="0 0 120 138" className="h-full w-full overflow-visible" fill="none">
            {/* Silk web strand from top edge */}
            <line x1="60" y1="0" x2="60" y2="40" stroke="#F8F8FA" strokeWidth="2.2" opacity="0.9" />
            {/* Bent boots & legs gripping web */}
            <path d="M52 34 L60 25 L68 34 L63 44 L57 44 Z" fill="#FF1E2D" stroke="#070709" strokeWidth="2" />
            <path d="M60 40 L44 58 L50 78 L70 78 L76 58 Z" fill="#111116" stroke="#FF1E2D" strokeWidth="2.2" strokeLinejoin="round" />
            {/* Upside-down crimson torso */}
            <path d="M46 76 L74 76 L68 100 L52 100 Z" fill="#FF1E2D" stroke="#070709" strokeWidth="2.4" />
            {/* Relaxed arms */}
            <path d="M46 80 C34 88, 34 100, 46 105" stroke="#FF1E2D" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M74 80 C86 88, 86 100, 74 105" stroke="#FF1E2D" strokeWidth="6.5" strokeLinecap="round" />
            {/* Upside-down Masked Head */}
            <g transform="translate(60, 114) rotate(180)">
              <ellipse cx="0" cy="0" rx="15" ry="17" fill="#FF1E2D" stroke="#070709" strokeWidth="2.5" />
              <path d="M0 -17v34M-15 0h30M-10 -12l20 24M10 -12l-20 24" stroke="#070709" strokeWidth="1.1" opacity="0.6" />
              <path d="M-11 -2c3-5 8-4 9 2-2 4-7 4-9-2z" fill="#F8F8FA" stroke="#070709" strokeWidth="2" className="mm-lens-blink" />
              <path d="M11 -2c-3-5-8-4-9 2 2 4 7 4 9-2z" fill="#F8F8FA" stroke="#070709" strokeWidth="2" className="mm-lens-blink" />
            </g>
            {/* Animated spider-sense sparks */}
            <g className="mm-sense-zap" stroke="#F8F8FA" strokeWidth="1.8" strokeLinecap="round">
              <path d="M30 112 L18 106 L22 115 L12 114" />
              <path d="M90 112 L102 106 L98 115 L108 114" />
            </g>
          </svg>
        </div>
      </div>
    );
  }

  if (variant === "flex") {
    return (
      <div
        className={`relative inline-flex shrink-0 flex-col items-center ${className}`}
        style={{ width: size }}
        aria-label="Web Coach training animation"
      >
        <div className="mm-icon-float w-full">
          <svg viewBox="0 0 130 120" className="h-auto w-full overflow-visible" fill="none">
            {/* Floor shadow */}
            <ellipse cx="65" cy="111" rx="34" ry="7" fill="#FF1E2D" opacity="0.22" />
            {/* Ambient spark stars (Duolingo-style motion accents) */}
            <path d="M18 32l4-8 4 8-8-4h8" stroke="#FF1E2D" strokeWidth="1.8" className="mm-sense-zap" />
            <circle cx="112" cy="26" r="3" fill="#F8F8FA" className="mm-pulse-dot" />
            <circle cx="106" cy="42" r="2" fill="#FF1E2D" className="mm-pulse-dot" />
            {/* Athletic torso */}
            <path d="M42 66 C42 54, 88 54, 88 66 L82 104 L48 104 Z" fill="#111116" stroke="#FF1E2D" strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M50 66 L65 78 L80 66" stroke="#FF1E2D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {/* Left braced arm */}
            <path d="M42 68 C26 74, 24 88, 36 94" stroke="#FF1E2D" strokeWidth="9" strokeLinecap="round" />
            {/* Animated Right Curling Arm + Dumbbell */}
            <g className="mm-curl-arm" style={{ transformOrigin: "86px 72px" }}>
              <path d="M86 70 C102 72, 108 58, 102 44" stroke="#FF1E2D" strokeWidth="9" strokeLinecap="round" />
              {/* Dumbbell */}
              <line x1="90" y1="42" x2="114" y2="42" stroke="#F8F8FA" strokeWidth="3.5" strokeLinecap="round" />
              <rect x="86" y="34" width="6" height="16" rx="2" fill="#FF1E2D" stroke="#070709" strokeWidth="1.8" />
              <rect x="112" y="34" width="6" height="16" rx="2" fill="#FF1E2D" stroke="#070709" strokeWidth="1.8" />
            </g>
            {/* Masked Head */}
            <ellipse cx="65" cy="36" rx="20" ry="23" fill="#FF1E2D" stroke="#070709" strokeWidth="3" />
            <path d="M65 13v46M45 36h40M51 20l28 32M79 20L51 52" stroke="#070709" strokeWidth="1.2" opacity="0.6" />
            {/* Expressive blinking lenses */}
            <path d="M49 32c4-6 11-5 13 2-3 5-10 5-13-2z" fill="#F8F8FA" stroke="#070709" strokeWidth="2.5" className="mm-lens-blink" />
            <path d="M81 32c-4-6-11-5-13 2 3 5 10 5 13-2z" fill="#F8F8FA" stroke="#070709" strokeWidth="2.5" className="mm-lens-blink" />
            {/* White gym headband */}
            <path d="M47 24c10-3 26-3 36 0" stroke="#F8F8FA" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        </div>
        {caption && (
          <span className="mt-1 rounded border border-[#FF1E2D]/50 bg-[#070709]/90 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F8F8FA]">
            {caption}
          </span>
        )}
      </div>
    );
  }

  if (variant === "peek") {
    return (
      <div className={`relative flex items-end gap-3 overflow-hidden ${className}`}>
        <div
          className={`mm-coach-peek shrink-0 ${
            state === "speaking" ? "mm-talk-bob" : state === "thinking" ? "animate-pulse" : ""
          }`}
          style={{ width: size, height: Math.round(size * 0.85) }}
        >
          <svg viewBox="0 0 140 118" className="h-full w-full" fill="none" aria-label="Web Coach peeking in">
            {/* Comic burst lines behind shoulder */}
            <path d="M12 24l18 10M8 46l18 2M24 10l12 16" stroke="#FF1E2D" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
            {/* Leaning shoulder */}
            <path
              d="M4 118c4-32 22-48 54-50 28-2 48 12 62 50H4z"
              fill="#111116"
              stroke="#FF1E2D"
              strokeWidth="3"
            />
            <path d="M38 72l16 14 16-14" stroke="#FF1E2D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {/* Tilted masked head peeking out */}
            <g transform="rotate(10 66 54)">
              <ellipse cx="66" cy="52" rx="30" ry="35" fill="#FF1E2D" stroke="#070709" strokeWidth="3.5" />
              {/* Ink crosshatch web */}
              <path d="M66 17v70M36 52h60M44 27l44 50M88 27L44 77" stroke="#070709" strokeWidth="1.6" opacity="0.65" />
              <path d="M39 40c14 5 40 5 54 0M41 66c13-5 37-5 50 0" stroke="#070709" strokeWidth="1.4" opacity="0.55" />
              {/* Expressive comic lenses */}
              <path
                d={state === "listening" ? "M42 44c6-10 17-8 21 3-6 7-17 7-21-3z" : "M42 46c6-8 16-6 20 3-5 6-16 6-20-3z"}
                fill="#F8F8FA"
                stroke="#070709"
                strokeWidth="3.4"
                className="mm-lens-blink"
              />
              <path
                d={state === "listening" ? "M90 44c-6-10-17-8-21 3 6 7 17 7 21-3z" : "M90 46c-6-8-16-6-20 3 5 6 16 6 20-3z"}
                fill="#F8F8FA"
                stroke="#070709"
                strokeWidth="3.4"
                className="mm-lens-blink"
              />
              {/* Spider-sense zaps when active */}
              {(state === "listening" || state === "speaking") && (
                <g className="mm-sense-zap" stroke="#F8F8FA" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M98 22l12-7-4 11 11-4" />
                  <path d="M26 24l-11-6 4 10-10-3" />
                </g>
              )}
            </g>
          </svg>
        </div>

        <div className="min-w-0 flex-1 pb-1">
          <div className="inline-flex items-center gap-2 rounded border border-[#FF1E2D]/60 bg-[#070709] px-2.5 py-1 text-[11px] font-mono text-[#F8F8FA]">
            <span
              className={`h-2 w-2 rounded-full ${
                state === "speaking" || state === "listening" ? "bg-[#FF1E2D] mm-pulse-dot" : "bg-[#F8F8FA]"
              }`}
            />
            <span className="truncate">{caption || STATE_LABEL[state]}</span>
          </div>
          {state === "speaking" && <AudioBars className="mt-2" />}
        </div>
      </div>
    );
  }

  // Default: `hang` — drops down upside-down on a silk web line like a comic hero trainer!
  return (
    <div className={`relative flex flex-col items-center justify-start ${className}`}>
      <div className="mm-web-drop origin-top">
        <div
          className={`mm-web-swing origin-top ${state === "speaking" ? "mm-talk-bob" : ""}`}
          style={{ width: size, height: Math.round(size * 1.12) }}
        >
          <svg viewBox="0 0 180 200" className="h-full w-full overflow-visible" fill="none" aria-label="Web Coach hanging upside down">
            {/* Anchor silk web line from top */}
            <line x1="90" y1="0" x2="90" y2="54" stroke="#F8F8FA" strokeWidth="2.6" strokeDasharray="none" />
            <path d="M84 12l6 6 6-6M85 28l5 5 5-5" stroke="#F8F8FA" strokeWidth="1.2" opacity="0.6" />

            {/* Bent knees / legs gripping the web line (upside-down acrobatic silhouette) */}
            <path
              d="M90 48 L64 76 L72 108 L108 108 L116 76 Z"
              fill="#111116"
              stroke="#FF1E2D"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Red boots gripping the top web */}
            <path d="M78 46 L90 34 L102 46 L94 58 L86 58 Z" fill="#FF1E2D" stroke="#070709" strokeWidth="2.4" />

            {/* Torso hanging upside down */}
            <path
              d="M66 106 L114 106 L104 146 L76 146 Z"
              fill="#FF1E2D"
              stroke="#070709"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Comic chest emblem (minimalist geometric spider/dumbbell crest) */}
            <path d="M84 122h12M82 117v10M98 117v10M90 116v12" stroke="#070709" strokeWidth="2.4" strokeLinecap="round" />

            {/* Folded/relaxed arms hanging down */}
            <path
              d="M66 110 C48 122, 48 142, 66 150"
              stroke="#FF1E2D"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M114 110 C132 122, 132 142, 114 150"
              stroke="#FF1E2D"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path d="M66 110 C48 122, 48 142, 66 150" stroke="#070709" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            <path d="M114 110 C132 122, 132 142, 114 150" stroke="#070709" strokeWidth="2" strokeLinecap="round" opacity="0.5" />

            {/* Upside-down Masked Head */}
            <g transform="translate(90, 166) rotate(180)">
              <ellipse cx="0" cy="0" rx="22" ry="25" fill="#FF1E2D" stroke="#070709" strokeWidth="3.2" />
              {/* Web ink lines on mask */}
              <path d="M0 -25v50M-22 0h44M-15 -18l30 36M15 -18l-30 36" stroke="#070709" strokeWidth="1.4" opacity="0.65" />
              {/* Expressive comic white lenses */}
              <path
                d={state === "listening" ? "M-16 -4c4-8 11-7 14 2-4 6-11 6-14-2z" : "M-16 -2c4-6 11-5 13 2-3 5-10 5-13-2z"}
                fill="#F8F8FA"
                stroke="#070709"
                strokeWidth="2.8"
                className="mm-lens-blink"
              />
              <path
                d={state === "listening" ? "M16 -4c-4-8-11-7-14 2 4 6 11 6 14-2z" : "M16 -2c-4-6-11-5-13 2 3 5 10 5 13-2z"}
                fill="#F8F8FA"
                stroke="#070709"
                strokeWidth="2.8"
                className="mm-lens-blink"
              />
            </g>

            {/* Spider-sense / Audio zaps around upside-down head */}
            {(state === "listening" || state === "speaking") && (
              <g className="mm-sense-zap" stroke="#F8F8FA" strokeWidth="2.4" strokeLinecap="round">
                <path d="M44 166 L26 158 L32 170 L16 168" />
                <path d="M136 166 L154 158 L148 170 L164 168" />
              </g>
            )}

            {/* Thinking neural dots */}
            {state === "thinking" && (
              <g fill="#F8F8FA">
                <circle cx="132" cy="154" r="3" className="mm-pulse-dot" />
                <circle cx="144" cy="146" r="4" className="mm-pulse-dot" />
                <circle cx="158" cy="138" r="5" className="mm-pulse-dot" />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Comic Speech Status Pill + Live Equalizer */}
      <div className="mt-1 flex flex-col items-center gap-1.5">
        <span className="ink-badge">
          <span>{caption || STATE_LABEL[state]}</span>
        </span>
        {(state === "listening" || state === "speaking") && <AudioBars />}
      </div>
    </div>
  );
}

function AudioBars({ className = "" }: { className?: string }) {
  return (
    <div className={`flex h-4 items-end gap-1 ${className}`} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="mm-eq-bar w-1 rounded-sm bg-[#FF1E2D]"
          style={{ animationDelay: `${i * 110}ms` }}
        />
      ))}
    </div>
  );
}
