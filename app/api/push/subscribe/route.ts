import { z } from "zod";
import { allow, fail, hash } from "@/lib/guard/limits";
import { subscribeSchema, type Stored } from "@/lib/push/reminders";
import { redis } from "@/lib/push/store";

const MANUAL = "Use the calendar file.";
const TTL = 60 * 86_400;
/** The tick route reads all saved addresses, so their number has a limit. */
const MAX_SUBSCRIBERS = 5000;
const down = (e: unknown) => {
  console.error("subscribe", e instanceof Error ? e.message : e);
  return fail(503, "The server did not save the reminders.", MANUAL);
};

export async function POST(req: Request) {
  const r = redis();
  if (!r) return fail(503, "Reminders are not set up on this server.", MANUAL);
  if (!(await allow(req, "push"))) return fail(429, "Too many changes.", MANUAL);
  const b = subscribeSchema.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail(400, "The reminder data is not correct.", MANUAL);
  const id = hash(b.data.subscription.endpoint);
  try {
    const old = await r.get<Stored>(`push:${id}`);
    if (old && old.secretHash !== hash(b.data.secret)) return fail(403, "Not permitted.", MANUAL);
    if (!old && (await r.scard("push:index")) >= MAX_SUBSCRIBERS) return fail(503, "No more reminders can be saved.", MANUAL);
    const { subscription, secret, lang, reminders, done } = b.data;
    await r.set(`push:${id}`, { subscription, secretHash: hash(secret), lang, reminders, done } satisfies Stored, { ex: TTL });
    await r.sadd("push:index", id);
  } catch (e) {
    return down(e);
  }
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  const r = redis();
  if (!r) return Response.json({ ok: true });
  if (!(await allow(req, "push"))) return fail(429, "Too many changes.", MANUAL);
  const b = z.object({ endpoint: z.string().max(600), secret: z.string().max(100) }).safeParse(await req.json().catch(() => null));
  if (!b.success) return fail(400, "The data is not correct.", MANUAL);
  const id = hash(b.data.endpoint);
  try {
    const old = await r.get<Stored>(`push:${id}`);
    if (old && old.secretHash !== hash(b.data.secret)) return fail(403, "Not permitted.", MANUAL);
    await r.del(`push:${id}`);
    await r.srem("push:index", id);
  } catch (e) {
    return down(e);
  }
  return Response.json({ ok: true });
}
