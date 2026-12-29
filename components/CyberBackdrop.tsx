"use client";
import { useEffect, useRef, useState } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  red: boolean;
  alpha: number;
}

interface DataDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  char: string;
}

const GLYPHS = "01X//<>#%*+=79";

/**
 * Full-viewport Red / Black / White Cyberpunk animated backdrop.
 * Plays `/cyber-bg.mp4` automatically if present in `public/`, and always renders
 * a 60fps interactive 3D crimson neon grid, parallax skyline, data rain, and spark canvas.
 */
export function CyberBackdrop({ enabled = true }: { enabled?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let raf = 0;
    let offset = 0;

    const particles: Particle[] = [];
    const drops: DataDrop[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      particles.length = 0;
      const pCount = Math.min(48, Math.max(22, Math.floor(width / 28)));
      for (let i = 0; i < pCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.45,
          vy: -0.25 - Math.random() * 0.7,
          size: 1.2 + Math.random() * 2.4,
          red: Math.random() > 0.28,
          alpha: 0.25 + Math.random() * 0.65,
        });
      }

      drops.length = 0;
      const dCount = Math.min(26, Math.max(12, Math.floor(width / 58)));
      for (let i = 0; i < dCount; i++) {
        drops.push({
          x: Math.random() * width,
          y: Math.random() * height,
          speed: 1.2 + Math.random() * 2.4,
          len: 32 + Math.random() * 75,
          char: GLYPHS[Math.floor(Math.random() * GLYPHS.length)]!,
        });
      }
    };

    const onMove = (e: PointerEvent) => {
      pointer.current = {
        x: (e.clientX / Math.max(1, width) - 0.5) * 18,
        y: (e.clientY / Math.max(1, height) - 0.5) * 12,
      };
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });

    const draw = (ts: number) => {
      ctx.clearRect(0, 0, width, height);

      const px = pointer.current.x;
      const py = pointer.current.y;
      const horizonY = height * 0.62 + py * 0.6;

      // 1. Deep crimson atmospheric sun-glow behind horizon
      const glow = ctx.createRadialGradient(
        width * 0.5 + px * 1.4,
        horizonY - 40,
        12,
        width * 0.5 + px * 1.4,
        horizonY - 40,
        Math.max(width, height) * 0.52,
      );
      glow.addColorStop(0, "rgba(255, 30, 45, 0.24)");
      glow.addColorStop(0.42, "rgba(185, 16, 28, 0.10)");
      glow.addColorStop(1, "rgba(7, 7, 9, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // 2. Moving 3D Perspective Crimson Cyber-Grid
      ctx.save();
      ctx.strokeStyle = "rgba(255, 30, 45, 0.22)";
      ctx.lineWidth = 1;
      const vanishX = width * 0.5 + px * 1.8;

      // Radiating perspective rails
      const cols = 14;
      for (let i = -cols; i <= cols; i++) {
        const bottomX = vanishX + i * (width / 7);
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(bottomX, height + 20);
        ctx.stroke();
      }

      // Scrolling horizontal depth bars
      if (!reduced) offset = (offset + 0.012) % 1;
      for (let r = 0; r < 11; r++) {
        const t = (r + offset) / 11;
        const y = horizonY + Math.pow(t, 2.2) * (height - horizonY + 10);
        ctx.strokeStyle = `rgba(255, 30, 45, ${0.08 + t * 0.26})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Falling Cyberpunk Red Code Streaks
      ctx.save();
      ctx.font = "700 10px monospace";
      for (const d of drops) {
        if (!reduced) {
          d.y += d.speed;
          if (d.y - d.len > height) {
            d.y = -20;
            d.x = Math.random() * width;
            d.char = GLYPHS[Math.floor(Math.random() * GLYPHS.length)]!;
          }
        }
        const grad = ctx.createLinearGradient(d.x, d.y - d.len, d.x, d.y);
        grad.addColorStop(0, "rgba(255, 30, 45, 0)");
        grad.addColorStop(1, "rgba(255, 30, 45, 0.34)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(d.x + px * 0.3, d.y - d.len);
        ctx.lineTo(d.x + px * 0.3, d.y);
        ctx.stroke();

        ctx.fillStyle = "rgba(248, 248, 250, 0.35)";
        ctx.fillText(d.char, d.x + px * 0.3 - 3, d.y + 10);
      }
      ctx.restore();

      // 4. Rising Crimson & White Ember Sparks
      for (const p of particles) {
        if (!reduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }
        ctx.fillStyle = p.red
          ? `rgba(255, 30, 45, ${p.alpha})`
          : `rgba(248, 248, 250, ${p.alpha * 0.7})`;
        ctx.fillRect(p.x + px * 0.5, p.y + py * 0.5, p.size, p.size);
      }

      // 5. Horizontal Laser Scan Sweep
      if (!reduced) {
        const scanY = ((ts * 0.06) % (height + 160)) - 80;
        const scanGrad = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 24);
        scanGrad.addColorStop(0, "rgba(255, 30, 45, 0)");
        scanGrad.addColorStop(0.5, "rgba(255, 30, 45, 0.10)");
        scanGrad.addColorStop(1, "rgba(255, 30, 45, 0)");
        ctx.fillStyle = scanGrad;
        ctx.fillRect(0, scanY - 24, width, 48);
      }

      if (!reduced) {
        raf = window.requestAnimationFrame(draw);
      }
    };

    raf = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Optional local cyberpunk MP4 video backdrop if placed in public/cyber-bg.mp4 */}
      <video
        autoPlay
        loop
        muted
        playsInline
        onCanPlay={() => setVideoReady(true)}
        onError={() => setVideoReady(false)}
        className={`absolute inset-0 h-full w-full object-cover mix-blend-screen transition-opacity duration-700 ${
          videoReady ? "opacity-35" : "opacity-0"
        }`}
      >
        <source src="/cyber-bg.mp4" type="video/mp4" />
      </video>

      {/* 60fps Red/Black/White Cyberpunk Motion Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-95" />

      {/* Subtle vignette so foreground HUD text stays razor-sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 35%, transparent 32%, rgba(4, 4, 6, 0.78) 100%)",
        }}
      />
    </div>
  );
}
