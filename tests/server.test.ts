import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const data = new Map<string, any>();
  const sets = new Map<string, Set<string>>();
  const set = (k: string) => sets.get(k) ?? sets.set(k, new Set()).get(k)!;
  const redis = {
    get: async (k: string) => data.get(k) ?? null,
    set: async (k: string, v: unknown, o?: { nx?: boolean }) => (o?.nx && data.has(k) ? null : (data.set(k, v), "OK")),
    del: async (k: string) => void data.delete(k),
    sadd: async (k: string, v: string) => void set(k).add(v),
    srem: async (k: string, v: string) => void set(k).delete(v),
    smembers: async (k: string) => [...set(k)],
    scard: async (k: string) => set(k).size,
  };
  return { data, sets, redis, current: null as typeof redis | null, send: vi.fn() };
});
vi.mock("@/lib/push/store", () => ({ redis: () => fake.current }));
vi.mock("web-push", () => ({ setVapidDetails: vi.fn(), sendNotification: fake.send }));
vi.mock("@upstash/qstash", () => ({ Receiver: class { async verify({ signature }: { signature: string }) { return signature === "good"; } } }));
vi.mock("@upstash/ratelimit", () => ({ Ratelimit: class { static fixedWindow() {} async limit() { throw new Error("redis down"); } } }));

import { POST as assist } from "@/app/api/assist/route";
import { POST as speakRoute } from "@/app/api/speak/route";
import { POST as scan } from "@/app/api/scan/route";
import { GET as scanStatus } from "@/app/api/scan/[id]/route";
import { DELETE, POST as subscribe } from "@/app/api/push/subscribe/route";
import { POST as tick } from "@/app/api/reminders/tick/route";
import { allow } from "@/lib/guard/limits";
import { isRisk } from "@/lib/guard/safety";
import { menuResult, orderResult } from "@/lib/sarvam/documents";
import { transcribe } from "@/lib/sarvam/speech";
import { embed } from "@/lib/sarvam/embeddings";

let ip = 0;
const req = (url: string, init: RequestInit = {}, from = `10.0.0.${++ip}`) =>
  new Request(`http://test${url}`, { ...init, headers: { "x-forwarded-for": from, ...(init.headers as Record<string, string>) } });
const json = (url: string, body: unknown, method = "POST", from?: string) =>
  req(url, { method, body: typeof body === "string" ? body : JSON.stringify(body), headers: { "content-type": "application/json" } }, from);
const meta = (text?: string) => JSON.stringify({ slot: "lunch", today: [], text });
const form = (fields: Record<string, string | Blob>) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.set(k, v); return f; };

beforeEach(() => { fake.data.clear(); fake.sets.clear(); fake.current = null; fake.send.mockReset(); process.env.SARVAM_API_KEY = "fake"; });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("input checks", () => {
  it("gives 400 for bad input, not 502", async () => {
    expect((await assist(req("/api/assist", { method: "POST", body: "x" }))).status).toBe(400);
    expect((await assist(req("/api/assist", { method: "POST", body: form({ meta: "{" }) }))).status).toBe(400);
    expect((await speakRoute(json("/api/speak", "no"))).status).toBe(400);
    expect((await speakRoute(json("/api/speak", { lang: "en", sentence: { id: "free", text: "x" } }))).status).toBe(400);
    expect((await scan(req("/api/scan", { method: "POST", body: "x" }))).status).toBe(400);
    expect((await assist(req("/api/assist", { method: "POST", body: form({ meta: meta(), audio: new Blob(["x"], { type: "text/plain" }) }) }))).status).toBe(400);
  });
  it("gives the manual path when Sarvam fails", async () => {
    delete process.env.SARVAM_API_KEY;
    const res = await speakRoute(json("/api/speak", { lang: "en", sentence: { id: "done" } }));
    expect(res.status).toBe(502);
    expect((await res.json()).manual).toBeTruthy();
  });
});

describe("limits", () => {
  it("push and menu calls do not use the daily AI budget", async () => {
    vi.stubEnv("DAILY_AI_LIMIT", "1");
    vi.useFakeTimers({ now: new Date("2030-01-01") }); // a day with an unused counter
    for (let i = 0; i < 5; i++) expect(await allow(req("/"), "push")).toBe(true);
    expect(await allow(req("/"), "ai")).toBe(true);
    expect(await allow(req("/"), "ai")).toBe(false);
    vi.useRealTimers();
  });
  it("keeps a limit in memory when Redis is down", async () => {
    fake.current = fake.redis;
    for (let i = 0; i < 60; i++) expect(await allow(req("/", {}, "9.9.9.9"), "menu")).toBe(true);
    expect(await allow(req("/", {}, "9.9.9.9"), "menu")).toBe(false);
  });
  it("limits scan polls", async () => {
    let last = 0;
    for (let i = 0; i < 901; i++) last = (await scanStatus(req("/", {}, "8.8.8.8"), { params: Promise.resolve({ id: "bad" }) })).status;
    expect(last).toBe(400);
    const ctx = () => ({ params: Promise.resolve({ id: "job_1234567890" }) });
    delete process.env.SARVAM_API_KEY;
    for (let i = 0; i < 901; i++) last = (await scanStatus(req("/", {}, "7.7.7.7"), ctx())).status;
    expect(last).toBe(429);
  });
  it("gives the safe reply for typed risk words after the limit", async () => {
    vi.stubEnv("DAILY_AI_LIMIT", "0");
    const res = await assist(req("/api/assist", { method: "POST", body: form({ meta: meta("I want to die") }) }));
    expect((await res.json()).safe).toBe(false);
  });
  it("knows mixed Hindi risk words", () => {
    for (const s of ["mujhe khudkushi karni hai", "खुदकुशी", "seene mein dard hai"]) expect(isRisk(s)).toBe(true);
    expect(isRisk("do roti aur dal")).toBe(false);
  });
});

describe("scan results", () => {
  it("drops only the bad rows", () => {
    const menu = menuResult.parse({ rows: [{ day: "Monday", meal: "Lunch", dishes: ["dal", null, ""] }, { day: "Tuesday", meal: "brunch" }, {}] });
    expect(menu.rows).toEqual([{ day: "Monday", meal: "lunch", dishes: ["dal"] }]);
    const order = orderResult.parse({ items: [{ dish: "dosa", quantity: -2, price: 80 }, { price: 1 }], total: -5 });
    expect(order).toEqual({ items: [{ dish: "dosa", quantity: null, price: 80 }], total: null });
  });
});

describe("Sarvam requests", () => {
  it("sends audio without the codecs part", async () => {
    let sent: File | undefined;
    vi.stubGlobal("fetch", async (_u: unknown, i: RequestInit) => { sent = (i.body as FormData).get("file") as File; return Response.json({ transcript: "ok" }); });
    await transcribe(new Blob(["abc"], { type: "audio/webm;codecs=opus" }), []);
    expect(sent!.type).toBe("audio/webm");
  });
  it("asks for float embeddings in batches", async () => {
    const sizes: number[] = [];
    vi.stubGlobal("fetch", async (u: unknown, i: RequestInit) => {
      expect(String(u)).toBe("https://api.sarvam.ai/v2/embeddings");
      const b = JSON.parse(i.body as string);
      expect(b.encoding_format).toBe("float");
      sizes.push(b.input.length);
      return Response.json({ data: b.input.map(() => ({ embedding: [1] })) });
    });
    expect(await embed(Array(200).fill("dal"))).toHaveLength(200);
    expect(sizes).toEqual([96, 96, 8]);
  });
});

const sub = (secret: string) => ({
  subscription: { endpoint: "https://fcm.googleapis.com/fcm/send/a", keys: { p256dh: "p", auth: "a" } },
  secret, lang: "en", done: [],
  reminders: [{ at: new Date(Date.now() - 1000).toISOString(), date: "2026-12-28", kind: "gym", session: "legs" }],
});

describe("push", () => {
  beforeEach(() => {
    fake.current = fake.redis;
    for (const [k, v] of Object.entries({ QSTASH_CURRENT_SIGNING_KEY: "a", QSTASH_NEXT_SIGNING_KEY: "b", NEXT_PUBLIC_VAPID_PUBLIC_KEY: "c", VAPID_PRIVATE_KEY: "d" })) vi.stubEnv(k, v);
  });
  const run = (signature: string) => tick(req("/", { method: "POST", headers: { "upstash-signature": signature } }));

  it("needs the secret to change or delete, and a known push host", async () => {
    expect((await subscribe(json("/", sub("a".repeat(30))))).status).toBe(200);
    expect((await subscribe(json("/", sub("b".repeat(30))))).status).toBe(403);
    expect((await DELETE(json("/", { endpoint: sub("").subscription.endpoint, secret: "no" }, "DELETE"))).status).toBe(403);
    const other = sub("a".repeat(30));
    other.subscription.endpoint = "https://evil.example/fcm.googleapis.com";
    expect((await subscribe(json("/", other))).status).toBe(400);
  });
  it("checks the signature, sends one time, and goes on after a bad record", async () => {
    await subscribe(json("/", sub("a".repeat(30))));
    fake.sets.get("push:index")!.add("broken");
    fake.data.set("push:broken", { reminders: null });
    expect((await run("bad")).status).toBe(401);
    expect(await (await run("good")).json()).toEqual({ sent: 1 });
    expect(await (await run("good")).json()).toEqual({ sent: 0 });
  });
  it("removes a dead address and retries other failures", async () => {
    await subscribe(json("/", sub("a".repeat(30))));
    fake.send.mockRejectedValueOnce({ statusCode: 500 });
    expect(await (await run("good")).json()).toEqual({ sent: 0 });
    fake.send.mockRejectedValueOnce({ statusCode: 410 });
    await run("good");
    expect(fake.sets.get("push:index")!.size).toBe(0);
  });
});
