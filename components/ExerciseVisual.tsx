"use client";
import type { BodyPart } from "@/lib/types";

type MotionKind = "press" | "pull" | "squat" | "hinge" | "shoulder" | "arms" | "core" | "cardio";

function resolveMotion(name: string, bodyPart: BodyPart): MotionKind {
  const n = name.toLowerCase();
  if (/deadlift|rdl|hinge|bridge/.test(n)) return "hinge";
  if (/squat|lunge|leg press|calf/.test(n)) return "squat";
  if (/pull|row|lat|chin/.test(n)) return "pull";
  if (/press|push|bench|dip|fly/.test(n) && bodyPart !== "shoulders") return "press";
  if (/shoulder|overhead|lateral|delt|face pull/.test(n) || bodyPart === "shoulders") return "shoulder";
  if (/curl|tricep|bicep|hammer|extension/.test(n) || bodyPart === "arms") return "arms";
  if (/plank|crunch|knee raise|ab|core/.test(n) || bodyPart === "core") return "core";
  if (bodyPart === "cardio" || /walk|run|skip|cycle|stretch|mobility/.test(n)) return "cardio";
  if (bodyPart === "legs") return "squat";
  if (bodyPart === "back") return "pull";
  return "press";
}

export function getFormCue(name: string, bodyPart: BodyPart): string {
  const m = resolveMotion(name, bodyPart);
  switch (m) {
    case "press":
      return "Control the lowering phase (2s down), brace your core, and drive smoothly up.";
    case "pull":
      return "Pull elbows toward your ribs, squeeze your shoulder blades, and avoid swinging.";
    case "squat":
      return "Keep chest tall, knees tracking over toes, and push up through mid-foot.";
    case "hinge":
      return "Keep spine neutral, push hips back with soft knees, and squeeze glutes at top.";
    case "shoulder":
      return "Keep ribs stacked over hips and press or raise without shrugging your traps.";
    case "arms":
      return "Pin elbows close to your sides and use full controlled range on every rep.";
    case "core":
      return "Exhale as you brace your abs tight; keep your lower back flat and steady.";
    case "cardio":
      return "Keep an even breathing rhythm, light footwork, and relaxed shoulders.";
  }
}

export function ExerciseVisual({
  name,
  bodyPart,
  size = 64,
  className = "",
}: {
  name: string;
  bodyPart: BodyPart;
  size?: number;
  className?: string;
}) {
  const motion = resolveMotion(name, bodyPart);

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 overflow-hidden rounded-lg border border-[#353545] bg-[#070709] ${className}`}
      aria-label={`Animated demonstration for ${name}`}
    >
      {/* Subtle crimson grid backdrop */}
      <svg viewBox="0 0 100 100" width={size} height={size} className="block h-full w-full">
        <defs>
          <radialGradient id={`ex-glow-${motion}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF1E2D" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#070709" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100" height="100" fill="#070709" />
        <circle cx="50" cy="52" r="40" fill={`url(#ex-glow-${motion})`} />
        <line x1="12" y1="86" x2="88" y2="86" stroke="#24242F" strokeWidth="2" />

        {motion === "press" && (
          <g>
            {/* Bench */}
            <rect x="20" y="68" width="60" height="6" rx="2" fill="#24242F" />
            <line x1="28" y1="74" x2="28" y2="86" stroke="#353545" strokeWidth="3" />
            <line x1="72" y1="74" x2="72" y2="86" stroke="#353545" strokeWidth="3" />
            {/* Athlete lying on bench */}
            <circle cx="28" cy="60" r="6" fill="#F8F8FA" />
            <line x1="34" y1="62" x2="66" y2="62" stroke="#F8F8FA" strokeWidth="5" strokeLinecap="round" />
            <circle cx="48" cy="61" r="4.5" fill="#FF1E2D" className="mm-ex-pulse" />
            <line x1="66" y1="62" x2="78" y2="84" stroke="#A2A2B2" strokeWidth="4" strokeLinecap="round" />
            {/* Moving barbell + arms */}
            <g className="mm-ex-press">
              <line x1="46" y1="60" x2="46" y2="34" stroke="#F8F8FA" strokeWidth="4" strokeLinecap="round" />
              <line x1="24" y1="34" x2="68" y2="34" stroke="#FF1E2D" strokeWidth="3.5" strokeLinecap="round" />
              <rect x="20" y="26" width="6" height="16" rx="2" fill="#F8F8FA" />
              <rect x="66" y="26" width="6" height="16" rx="2" fill="#F8F8FA" />
            </g>
          </g>
        )}

        {motion === "pull" && (
          <g>
            {/* Pull-up bar */}
            <line x1="16" y1="18" x2="84" y2="18" stroke="#F8F8FA" strokeWidth="3.5" strokeLinecap="round" />
            <g className="mm-ex-pull">
              {/* Hands gripping bar */}
              <line x1="34" y1="18" x2="44" y2="42" stroke="#F8F8FA" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="66" y1="18" x2="56" y2="42" stroke="#F8F8FA" strokeWidth="3.5" strokeLinecap="round" />
              {/* Head & torso */}
              <circle cx="50" cy="34" r="6" fill="#F8F8FA" />
              <line x1="50" y1="41" x2="50" y2="63" stroke="#F8F8FA" strokeWidth="5.5" strokeLinecap="round" />
              {/* Active back/lats highlight */}
              <ellipse cx="50" cy="48" rx="8" ry="5" fill="#FF1E2D" className="mm-ex-pulse" />
              {/* Legs */}
              <line x1="50" y1="63" x2="44" y2="82" stroke="#A2A2B2" strokeWidth="4" strokeLinecap="round" />
              <line x1="50" y1="63" x2="56" y2="82" stroke="#A2A2B2" strokeWidth="4" strokeLinecap="round" />
            </g>
          </g>
        )}

        {motion === "squat" && (
          <g>
            <g className="mm-ex-squat">
              {/* Barbell across shoulders */}
              <line x1="22" y1="36" x2="78" y2="36" stroke="#FF1E2D" strokeWidth="3.5" strokeLinecap="round" />
              <rect x="18" y="29" width="6" height="14" rx="2" fill="#F8F8FA" />
              <rect x="76" y="29" width="6" height="14" rx="2" fill="#F8F8FA" />
              {/* Head & Torso */}
              <circle cx="50" cy="26" r="6" fill="#F8F8FA" />
              <line x1="50" y1="33" x2="48" y2="54" stroke="#F8F8FA" strokeWidth="5.5" strokeLinecap="round" />
              {/* Quads/glutes pulse */}
              <circle cx="54" cy="60" r="5" fill="#FF1E2D" className="mm-ex-pulse" />
              {/* Bent knees */}
              <path d="M48 54 L62 66 L54 84" stroke="#F8F8FA" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M48 54 L38 66 L44 84" stroke="#A2A2B2" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        )}

        {motion === "hinge" && (
          <g>
            <g className="mm-ex-hinge">
              <circle cx="64" cy="34" r="6" fill="#F8F8FA" />
              <line x1="59" y1="39" x2="42" y2="56" stroke="#F8F8FA" strokeWidth="5.5" strokeLinecap="round" />
              {/* Hamstring/glute glow */}
              <circle cx="44" cy="60" r="5" fill="#FF1E2D" className="mm-ex-pulse" />
              <line x1="42" y1="56" x2="46" y2="84" stroke="#A2A2B2" strokeWidth="4.5" strokeLinecap="round" />
              {/* Arms holding barbell */}
              <line x1="56" y1="43" x2="58" y2="72" stroke="#F8F8FA" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="58" cy="74" r="8" fill="none" stroke="#FF1E2D" strokeWidth="3.5" />
              <circle cx="58" cy="74" r="2.5" fill="#F8F8FA" />
            </g>
          </g>
        )}

        {motion === "shoulder" && (
          <g>
            <circle cx="50" cy="36" r="6" fill="#F8F8FA" />
            <line x1="50" y1="43" x2="50" y2="66" stroke="#F8F8FA" strokeWidth="5.5" strokeLinecap="round" />
            <line x1="50" y1="66" x2="43" y2="84" stroke="#A2A2B2" strokeWidth="4" strokeLinecap="round" />
            <line x1="50" y1="66" x2="57" y2="84" stroke="#A2A2B2" strokeWidth="4" strokeLinecap="round" />
            {/* Active delts */}
            <circle cx="40" cy="46" r="4" fill="#FF1E2D" className="mm-ex-pulse" />
            <circle cx="60" cy="46" r="4" fill="#FF1E2D" className="mm-ex-pulse" />
            <g className="mm-ex-press">
              <line x1="38" y1="46" x2="34" y2="24" stroke="#F8F8FA" strokeWidth="3.8" strokeLinecap="round" />
              <line x1="62" y1="46" x2="66" y2="24" stroke="#F8F8FA" strokeWidth="3.8" strokeLinecap="round" />
              <rect x="27" y="20" width="14" height="6" rx="2" fill="#FF1E2D" />
              <rect x="59" y="20" width="14" height="6" rx="2" fill="#FF1E2D" />
            </g>
          </g>
        )}

        {motion === "arms" && (
          <g>
            <circle cx="46" cy="28" r="6" fill="#F8F8FA" />
            <line x1="46" y1="35" x2="46" y2="62" stroke="#F8F8FA" strokeWidth="5.5" strokeLinecap="round" />
            <line x1="46" y1="62" x2="40" y2="84" stroke="#A2A2B2" strokeWidth="4" strokeLinecap="round" />
            <line x1="46" y1="62" x2="52" y2="84" stroke="#A2A2B2" strokeWidth="4" strokeLinecap="round" />
            {/* Upper arm + bicep highlight */}
            <line x1="49" y1="40" x2="54" y2="54" stroke="#F8F8FA" strokeWidth="4" strokeLinecap="round" />
            <circle cx="54" cy="48" r="4.5" fill="#FF1E2D" className="mm-ex-pulse" />
            {/* Curling forearm + dumbbell */}
            <g className="mm-ex-curl" style={{ transformOrigin: "54px 54px" }}>
              <line x1="54" y1="54" x2="72" y2="46" stroke="#F8F8FA" strokeWidth="4" strokeLinecap="round" />
              <rect x="68" y="38" width="10" height="14" rx="3" fill="#FF1E2D" />
            </g>
          </g>
        )}

        {motion === "core" && (
          <g>
            {/* Plank / crunch brace */}
            <g className="mm-ex-press">
              <circle cx="24" cy="54" r="6" fill="#F8F8FA" />
              <line x1="30" y1="58" x2="66" y2="64" stroke="#F8F8FA" strokeWidth="5.5" strokeLinecap="round" />
              <ellipse cx="48" cy="61" rx="8" ry="4" fill="#FF1E2D" className="mm-ex-pulse" />
              {/* Forearm support */}
              <path d="M32 58 L28 74 L38 74" stroke="#F8F8FA" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              {/* Legs */}
              <line x1="66" y1="64" x2="82" y2="76" stroke="#A2A2B2" strokeWidth="4" strokeLinecap="round" />
            </g>
          </g>
        )}

        {motion === "cardio" && (
          <g>
            <g className="mm-ex-run">
              <circle cx="54" cy="24" r="6" fill="#F8F8FA" />
              <line x1="52" y1="31" x2="46" y2="54" stroke="#F8F8FA" strokeWidth="5.5" strokeLinecap="round" />
              <circle cx="50" cy="42" r="4" fill="#FF1E2D" className="mm-ex-pulse" />
              <path d="M51 36 L66 42 L74 36" stroke="#F8F8FA" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <path d="M46 54 L62 66 L68 82" stroke="#F8F8FA" strokeWidth="4.2" fill="none" strokeLinecap="round" />
              <path d="M46 54 L34 68 L26 78" stroke="#A2A2B2" strokeWidth="4.2" fill="none" strokeLinecap="round" />
            </g>
            {/* Speed lines */}
            <line x1="14" y1="36" x2="28" y2="36" stroke="#FF1E2D" strokeWidth="2" strokeOpacity="0.65" />
            <line x1="10" y1="48" x2="24" y2="48" stroke="#FF1E2D" strokeWidth="2" strokeOpacity="0.45" />
          </g>
        )}
      </svg>

      <span className="pointer-events-none absolute bottom-1 right-1 rounded bg-[#070709]/85 px-1 font-mono text-[8px] font-bold uppercase text-[#FF1E2D]">
        LIVE
      </span>
    </div>
  );
}
