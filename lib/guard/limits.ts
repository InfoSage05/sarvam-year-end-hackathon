import { Ratelimit } from "@upstash/ratelimit";
import { createHash } from "node:crypto";
import { redis } from "@/lib/push/store";

export const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 32);
const memory = new Map<string, { n: number; until: number }>();

function local(key: string, max: number, ms: number): boolean {
  const now = Date.now();
  if (memory.size > 5000) for (const [k, v] of memory) if (v.until < now) memory.delete(k);
  const e = memory.get(key);
  if (!e || e.until < now) { memory.set(key, { n: 1, until: now + ms }); return true; }
  return ++e.n <= max;
}

export type Scope = "ai" | "speech" | "push" | "menu" | "poll";
const PER_HOUR: Record<Scope, number> = { ai: 120, speech: 120, push: 120, menu: 60, poll: 900 };

/**
 * Limit for each IP address (generous, because a hostel can share one). Calls that cost credits
 * ("ai", "speech") also have a limit for the full app each day.
 * The sample person has its own limit, so judges can always test.
 */
export async function allow(req: Request, scope: Scope): Promise<boolean> {
  const ip = hash(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local");
  const sample = req.headers.get("x-sample") === "1";
  const perIp = PER_HOUR[scope];
  const paid = scope === "ai" || scope === "speech";
  const set = Number(process.env.DAILY_AI_LIMIT || 600);
  const daily = sample ? 200 : Number.isFinite(set) ? set : 600;
  const day = new Date().toISOString().slice(0, 10);
  const global = `limit:${sample ? "sample" : "all"}:${day}`;
  const inMemory = () => local(`${scope}:${ip}`, perIp, 3_600_000) && (!paid || local(global, daily, 86_400_000));
  const r = redis();
  if (!r) return inMemory();
  try {
    const perHour = await new Ratelimit({ redis: r, limiter: Ratelimit.fixedWindow(perIp, "1 h"), prefix: `rl:${scope}` }).limit(ip);
    if (!perHour.success) return false;
    if (!paid) return true;
    const n = await r.incr(global);
    if (n === 1) await r.expire(global, 86_400);
    return n <= daily;
  } catch (e) {
    // Redis is down. Keep a limit in memory, so that the app still works.
    console.warn("limit store failed", e instanceof Error ? e.message : e);
    return inMemory();
  }
}

export const fail = (status: number, error: string, manual: string) => Response.json({ error, manual }, { status });
