import { allow, fail } from "@/lib/guard/limits";
import { menuResult, orderResult, scanStatus } from "@/lib/sarvam/documents";
import { matchDishes } from "@/lib/sarvam/match";

export const maxDuration = 30;
const MANUAL = "Type the dishes, or use the sample.";
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[\w-]{10,80}$/.test(id)) return fail(400, "Unknown scan.", MANUAL);
  // A finished scan calls the embeddings, which cost credits.
  if (!(await allow(req, "poll"))) return fail(429, "Too many requests.", MANUAL);
  const type = new URL(req.url).searchParams.get("type") === "order" ? "order" : "menu";
  try {
    const job = await scanStatus(id);
    if (job.status === "running") return Response.json({ status: "running" });
    if (job.status === "failed") return fail(422, "Sarvam could not read this photo.", MANUAL);
    if (type === "order") {
      const order = orderResult.parse(job.result);
      if (!order.items.length) return fail(422, "Sarvam found no food in this photo.", MANUAL);
      const matches = await matchDishes(order.items.map((i) => i.dish));
      return Response.json({ status: "done", items: order.items.map((i, n) => ({ ...matches[n], qty: i.quantity || 1, price: i.price ?? null })), total: order.total ?? null });
    }
    const menu = menuResult.parse(job.result);
    const rows = menu.rows.map((r) => ({ ...r, day: DAYS.findIndex((d) => r.day.toLowerCase().startsWith(d.slice(0, 3))) })).filter((r) => r.day >= 0);
    if (!rows.length) return fail(422, "Sarvam found no menu in this photo.", MANUAL);
    const unique = [...new Set(rows.flatMap((r) => r.dishes))].slice(0, 150);
    const matches = new Map((await matchDishes(unique)).map((m) => [m.text, m]));
    return Response.json({ status: "done", rows: rows.map((r) => ({ day: r.day, slot: r.meal, dishes: r.dishes.map((d) => matches.get(d) ?? { text: d, dishId: null, sure: false }) })) });
  } catch (e) {
    console.error("scan status", e instanceof Error ? e.message : e);
    return fail(502, "The scan service did not answer.", MANUAL);
  }
}
