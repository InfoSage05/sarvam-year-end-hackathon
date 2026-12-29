"use client";
import type { SVGProps } from "react";
import type { RankTier } from "@/lib/engine/progression";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function IconThali({ size = 20, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="12" cy="12" r="9.5" />
      <circle cx="9.2" cy="9.2" r="2.1" />
      <circle cx="15" cy="9.5" r="1.8" />
      <path d="M8.5 15.2c1.1 1 2.4 1.5 3.8 1.5 1.8 0 3.3-.8 4.2-2.1" />
    </svg>
  );
}

export function IconDumbbell({ size = 20, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M6.5 7.5v9M17.5 7.5v9M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />
    </svg>
  );
}

export function IconRupee({ size = 20, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M6 5h12M6 9.5h12M14.5 5a4.5 4.5 0 0 1 0 9H8l7.5 6" />
    </svg>
  );
}

export function IconChart({ size = 20, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M4 20h16M7 16v-4M12 16V7M17 16v-7" />
    </svg>
  );
}

export function IconUser({ size = 20, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 3l6 3.5v5c0 4-2.5 6.8-6 8.5-3.5-1.7-6-4.5-6-8.5v-5L12 3z" />
      <circle cx="12" cy="10.2" r="2.2" />
      <path d="M8.8 15.5c.8-1.4 2-2.1 3.2-2.1s2.4.7 3.2 2.1" />
    </svg>
  );
}

export function IconSettings({ size = 20, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <polygon points="12 2.5 19.5 6.8 19.5 17.2 12 21.5 4.5 17.2 4.5 6.8" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function IconMic({ size = 22, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M5.5 10.5a6.5 6.5 0 0 0 13 0M12 17v4.5M8.5 21.5h7" />
    </svg>
  );
}

export function IconFlame({ size = 18, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...p}>
      <path d="M13.2 2.3c.4 2.8-1.3 4.8-2.8 6.4-1.2 1.3-2.3 2.7-2.3 4.7a4.9 4.9 0 0 0 9.8 0c0-3.4-2.1-6.5-4.7-11.1zm-.9 15.6a2.3 2.3 0 0 1-2.3-2.4c0-1.1.6-2 1.6-2.9.9.9 1.6 1.8 1.6 3a2.3 2.3 0 0 1-.9 2.3z" />
    </svg>
  );
}

export function IconShield({ size = 18, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 2.5L4.5 6v6c0 5 3.2 8.4 7.5 9.8 4.3-1.4 7.5-4.8 7.5-9.8V6L12 2.5z" />
      <path d="M9.5 12l1.8 1.8 3.6-3.8" />
    </svg>
  );
}

export function IconBolt({ size = 18, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...p}>
      <path d="M13.5 2L4.5 13.5h6.2L9.8 22l9.7-11.8h-6.3L13.5 2z" />
    </svg>
  );
}

export function IconScan({ size = 18, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" />
    </svg>
  );
}

export function IconVolume({ size = 18, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <polygon points="11 5 6 9 2.5 9 2.5 15 6 15 11 19 11 5" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.8 5.8a8.8 8.8 0 0 1 0 12.4" />
    </svg>
  );
}

export function IconCompass({ size = 18, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="12" cy="12" r="9.5" />
      <polygon points="15.8 8.2 13.4 13.4 8.2 15.8 10.6 10.6 15.8 8.2" />
    </svg>
  );
}

export function IconCheck({ size = 16, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M5 13l4.5 4.5L19 7" />
    </svg>
  );
}

export function IconClose({ size = 18, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" {...p}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function IconTrophy({ size = 18, ...p }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v2.5A3.5 3.5 0 0 0 7.5 12M17 6h3v2.5A3.5 3.5 0 0 1 16.5 12M12 14v5M8.5 19h7" />
    </svg>
  );
}

/** Sharp anime-cyber geometric Hunter Rank Emblem (replaces Matiks rank shield). */
const RANK_STYLE: Record<RankTier, { stroke: string; fill: string; glow: string }> = {
  E: { stroke: "#94A3B8", fill: "#1E293B", glow: "rgba(148,163,184,0.28)" },
  D: { stroke: "#22D3EE", fill: "#0F2937", glow: "rgba(34,211,238,0.35)" },
  C: { stroke: "#B8F229", fill: "#1C2A12", glow: "rgba(184,242,41,0.35)" },
  B: { stroke: "#F59E0B", fill: "#2D210B", glow: "rgba(245,158,11,0.4)" },
  A: { stroke: "#E838A5", fill: "#311229", glow: "rgba(232,56,165,0.42)" },
  S: { stroke: "#B8F229", fill: "#121A2B", glow: "rgba(184,242,41,0.55)" },
};

export function RankEmblem({ tier, size = 76 }: { tier: RankTier; size?: number }) {
  const s = RANK_STYLE[tier];
  return (
    <svg width={size} height={size} viewBox="0 0 88 88" fill="none" style={{ filter: `drop-shadow(0 0 14px ${s.glow})` }}>
      <polygon points="44,4 78,22 78,60 44,84 10,60 10,22" fill={s.fill} stroke={s.stroke} strokeWidth="2.5" />
      <polygon points="44,12 70,26 70,56 44,75 18,56 18,26" fill="none" stroke={s.stroke} strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M26 24l18-8 18 8" stroke={s.stroke} strokeWidth="1.6" strokeOpacity="0.7" />
      <text
        x="44"
        y="53"
        textAnchor="middle"
        fill={s.stroke}
        fontSize="30"
        fontWeight="700"
        fontFamily="var(--font-chakra-petch), sans-serif"
      >
        {tier}
      </text>
    </svg>
  );
}

/** 8 sleek anime-cyber geometric Hunter Avatars (zero cartoon clipart or emojis). */
export const AVATARS = [
  { id: "monarch", name: "Shadow Monarch", bg: ["#0F172A", "#22D3EE"], accent: "#22D3EE", secondary: "#B8F229" },
  { id: "vanguard", name: "Crimson Ronin", bg: ["#1F1024", "#E838A5"], accent: "#E838A5", secondary: "#F59E0B" },
  { id: "titan", name: "Titan Crest", bg: ["#141E12", "#B8F229"], accent: "#B8F229", secondary: "#22D3EE" },
  { id: "shinobi", name: "Volt Shinobi", bg: ["#1D180A", "#F59E0B"], accent: "#F59E0B", secondary: "#B8F229" },
  { id: "phantom", name: "Phantom Visor", bg: ["#1A132B", "#A78BFA"], accent: "#A78BFA", secondary: "#22D3EE" },
  { id: "kitsune", name: "Neon Kitsune", bg: ["#24101F", "#FB7185"], accent: "#FB7185", secondary: "#F59E0B" },
  { id: "zenith", name: "Zenith Mech", bg: ["#0C1D24", "#38BDF8"], accent: "#38BDF8", secondary: "#B8F229" },
  { id: "eclipse", name: "Eclipse Blade", bg: ["#161822", "#E2E8F0"], accent: "#E2E8F0", secondary: "#E838A5" },
] as const;

export function AnimeAvatar({ avatarId = "monarch", size = 56, className = "" }: { avatarId?: string; size?: number; className?: string }) {
  const a = AVATARS.find((x) => x.id === avatarId) ?? AVATARS[0]!;
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" className={className} aria-label={a.name}>
      <defs>
        <radialGradient id={`av-${a.id}-${size}`} cx="35%" cy="25%" r="80%">
          <stop offset="0%" stopColor={a.bg[1]} stopOpacity="0.42" />
          <stop offset="100%" stopColor={a.bg[0]} />
        </radialGradient>
      </defs>
      <rect width="80" height="80" rx="40" fill={`url(#av-${a.id}-${size})`} />
      {/* Subtle geometric cyber-ring */}
      <circle cx="40" cy="40" r="36" stroke={a.accent} strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="6 4" />
      {/* Stylized anime hunter silhouette + glowing cyber visor */}
      <path d="M18 72c3-14 11-21 22-21s19 7 22 21" fill="#090C12" stroke={a.accent} strokeWidth="1.6" />
      <path d="M26 36c0-10 6-18 14-18s14 8 14 18c0 8-6 14-14 14s-14-6-14-14z" fill="#0D111A" stroke={a.accent} strokeWidth="1.6" />
      {/* Sharp anime hair spikes */}
      <path d="M23 32l4-13 7 4 6-8 6 8 7-4 4 13-7-5-10 3-10-3-7 5z" fill={a.accent} fillOpacity="0.88" />
      {/* Glowing tactical visor eyes */}
      <path d="M30 35l7 2-7 1.5zM50 35l-7 2 7 1.5z" fill={a.secondary} />
      {/* Chin / collar tech mark */}
      <path d="M35 55l5 5 5-5" stroke={a.secondary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
