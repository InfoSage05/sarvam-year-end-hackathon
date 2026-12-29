"use client";
import { useState } from "react";
import { DrippingSkyline, InkBrushDivider } from "@/components/InkPrimitives";
import { enterGuestMode, loginUser, registerUser } from "@/lib/client/auth";
import type { UserAccount } from "@/lib/types";

export function AuthGate({
  onAuthenticated,
  onGuest,
}: {
  onAuthenticated: (user: UserAccount) => void;
  onGuest: () => void;
}) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res =
        mode === "signup"
          ? await registerUser({ username, email, displayName, password, rememberMe })
          : await loginUser({ identifier: username, password, rememberMe });
      if (!res.ok || !res.user) {
        setError(res.error ?? "Authentication failed.");
      } else {
        onAuthenticated(res.user);
      }
    } finally {
      setBusy(false);
    }
  }

  async function continueAsGuest() {
    await enterGuestMode();
    onGuest();
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#070709] px-4 py-8 ink-halftone">
      <div className="pointer-events-none absolute inset-x-0 top-0 opacity-85">
        <DrippingSkyline className="h-32 w-full" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-5 mm-system-enter">
        <div className="text-center">
          <div className="inline-flex items-center gap-2">
            <span className="ink-badge">
              <span>SARVAM EDITION // HUD v2</span>
            </span>
          </div>
          <h1 className="mt-3 font-hud text-4xl font-black uppercase tracking-wider text-[#F8F8FA]">
            MESS<span className="text-[#FF1E2D]">MACRO</span>
          </h1>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[#A2A2B2]">
            HOSTEL FUEL • BUDGET • IRON PROTOCOL
          </p>
          <InkBrushDivider className="mx-auto mt-3 h-3 w-56" />
        </div>

        <div className="mm-border-beam">
          <div className="p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-2 rounded-md border border-[#24242F] bg-[#070709] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`min-h-[40px] rounded font-hud text-xs font-bold uppercase tracking-wider transition ${
                  mode === "login" ? "bg-[#FF1E2D] text-[#070709]" : "text-[#A2A2B2] hover:text-[#F8F8FA]"
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError("");
                }}
                className={`min-h-[40px] rounded font-hud text-xs font-bold uppercase tracking-wider transition ${
                  mode === "signup" ? "bg-[#FF1E2D] text-[#070709]" : "text-[#A2A2B2] hover:text-[#F8F8FA]"
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={submit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block font-hud text-[11px] uppercase tracking-wider text-[#A2A2B2]">
                  {mode === "login" ? "Username or Email" : "Username"}
                </label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={mode === "login" ? "hostel_athlete or email" : "hostel_athlete"}
                  autoComplete="username"
                  required
                  className="hud-field text-sm"
                />
              </div>

              {mode === "signup" && (
                <>
                  <div>
                    <label className="mb-1 block font-hud text-[11px] uppercase tracking-wider text-[#A2A2B2]">
                      Display Name
                    </label>
                    <input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="hud-field text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-hud text-[11px] uppercase tracking-wider text-[#A2A2B2]">
                      Email (optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@college.edu"
                      autoComplete="email"
                      className="hud-field text-sm"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block font-hud text-[11px] uppercase tracking-wider text-[#A2A2B2]">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  required
                  className="hud-field text-sm"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-[#A2A2B2]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 accent-[#FF1E2D]"
                />
                <span>Remember my login on this device (salted SHA-256 hash stored locally)</span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded border border-[#FF1E2D]/60 bg-[#B9101C]/20 px-3 py-2 text-xs text-[#F8F8FA]"
                >
                  {error}
                </p>
              )}

              <button type="submit" disabled={busy} className="btn-crimson w-full text-sm">
                {busy ? "Verifying..." : mode === "login" ? "Enter MessMacro" : "Create & Enter"}
              </button>
            </form>

            <div className="mt-4 border-t border-[#24242F] pt-3">
              <button
                type="button"
                onClick={continueAsGuest}
                className="btn-ghost w-full text-xs uppercase tracking-wider"
              >
                Continue as Guest (Sample Athlete Demo)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
