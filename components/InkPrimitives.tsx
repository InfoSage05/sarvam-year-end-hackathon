"use client";

import type { ReactNode } from "react";

export function InkBrushDivider({ className = "w-full h-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 18" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path
        d="M0 10 C75 4, 145 14, 240 8 C330 2, 430 15, 520 7 C555 4, 580 10, 600 8 L600 13 C510 17, 420 7, 315 13 C210 18, 110 8, 0 14 Z"
        fill="#FF1E2D"
      />
      <path d="M22 14 C140 12, 260 16, 410 11 L430 14 C280 18, 140 15, 22 16 Z" fill="#F8F8FA" opacity="0.55" />
    </svg>
  );
}

export function InkUnderline({ className = "w-36 h-2.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 14" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path
        d="M2 9 C42 3, 110 2, 216 7 C175 11, 90 12, 6 12 Z"
        fill="#FF1E2D"
      />
    </svg>
  );
}

export function TornInkBanner({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden border-l-4 border-[#FF1E2D] bg-[#111116] px-4 py-3 shadow-[4px_4px_0_#000000] ink-crosshatch ${className}`}
    >
      <svg
        viewBox="0 0 320 24"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -top-1 right-0 h-5 w-48 opacity-30"
        aria-hidden="true"
      >
        <path d="M0 0 L320 0 L320 14 L270 10 L235 20 L185 8 L140 18 L85 9 L35 16 Z" fill="#FF1E2D" />
      </svg>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function DrippingSkyline({ className = "w-full h-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 800 140" preserveAspectRatio="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="mmSkyRed" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF1E2D" stopOpacity="0.9" />
          <stop offset="68%" stopColor="#B9101C" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#070709" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="800" height="140" fill="url(#mmSkyRed)" />
      {/* Ink splatter streaks */}
      <path d="M40 18 L185 11 L170 16 L44 23 Z" fill="#070709" opacity="0.55" />
      <path d="M510 22 L735 12 L722 18 L516 27 Z" fill="#070709" opacity="0.45" />
      {/* Graphic-novel black skyline silhouette */}
      <path
        d="M0 140 L0 86 L34 86 L34 52 L68 52 L68 94 L94 94 L94 34 L148 34 L148 92 L176 92 L176 64 L224 64 L224 22 L280 22 L280 76 L316 76 L316 48 L368 48 L368 88 L412 88 L412 38 L470 38 L470 84 L512 84 L512 26 L568 26 L568 74 L610 74 L610 46 L666 46 L666 90 L706 90 L706 32 L762 32 L762 82 L800 82 L800 140 Z"
        fill="#070709"
      />
      {/* Animated pulsing neon cyberpunk building windows */}
      <g className="mm-skyline-glow">
        <rect x="116" y="42" width="4" height="58" fill="#FF1E2D" opacity="0.65" />
        <rect x="132" y="54" width="6" height="4" fill="#F8F8FA" opacity="0.7" />
        <rect x="252" y="30" width="5" height="64" fill="#FF1E2D" opacity="0.55" />
        <rect x="236" y="46" width="8" height="4" fill="#FF1E2D" opacity="0.75" />
        <rect x="434" y="50" width="12" height="4" fill="#F8F8FA" opacity="0.55" />
        <rect x="536" y="34" width="4" height="56" fill="#FF1E2D" opacity="0.65" />
        <rect x="548" y="48" width="10" height="4" fill="#F8F8FA" opacity="0.65" />
        <rect x="734" y="40" width="4" height="52" fill="#F8F8FA" opacity="0.5" />
      </g>
    </svg>
  );
}
