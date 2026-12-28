import { Receiver } from "@upstash/qstash";
import * as webpush from "web-push";
import { due, message, type Stored } from "@/lib/push/reminders";
import { redis } from "@/lib/push/store";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { QSTASH_CURRENT_SIGNING_KEY: current, QSTASH_NEXT_SIGNING_KEY: next, NEXT_PUBLIC_VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: subject } = process.env;
  const r = redis();
  if (!r || !current || !next || !pub || !priv) return Response.json({ error: "Reminders are not set up." }, { status: 503 });
  const body = await req.text();
  const ok = await new Receiver({ currentSigningKey: current, nextSigningKey: next })
    .verify({ signature: req.headers.get("upstash-signature") ?? "", body })
    .catch(() => false);
  if (!ok) return Response.json({ error: "Bad signature" }, { status: 401 });
  try {
    webpush.setVapidDetails(subject || "mailto:admin@example.com", pub, priv);
  } catch (e) {
    console.error("tick keys", e instanceof Error ? e.message : e);
    return Response.json({ error: "The push keys are not correct." }, { status: 503 });
  }
  let sent = 0;
  async function deliver(id: string) {
    const s = await r!.get<Stored>(`push:${id}`);
    if (!s) { await r!.srem("push:index", id); return; }
    for (const reminder of due(s, Date.now())) {
      const key = `sent:${id}:${reminder.date}:${reminder.kind}`;
      // Claim the ID before the send, so two ticks cannot send it two times.
      if (!(await r!.set(key, 1, { nx: true, ex: 2 * 86_400 }))) continue;
      const m = message(reminder, s.lang);
      try {
        await webpush.sendNotification(s.subscription, JSON.stringify(m), { TTL: m.ttl, timeout: 8000 });
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode ?? 0;
        if (status === 404 || status === 410) { await r!.del(`push:${id}`); await r!.srem("push:index", id); return; }
        console.warn("push send failed", status || (e instanceof Error ? e.message : e));
        await r!.del(key);
      }
    }
  }
  try {
    const ids = await r.smembers("push:index");
    // Some at a time. One bad record must not stop the others.
    for (let i = 0; i < ids.length; i += 20) {
      for (const res of await Promise.allSettled(ids.slice(i, i + 20).map(deliver)))
        if (res.status === "rejected") console.error("tick", res.reason instanceof Error ? res.reason.message : res.reason);
    }
  } catch (e) {
    console.error("tick", e instanceof Error ? e.message : e);
    return Response.json({ error: "The reminder store did not answer." }, { status: 503 });
  }
  return Response.json({ sent });
}
