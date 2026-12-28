import { allow, fail } from "@/lib/guard/limits";
import { redis } from "@/lib/push/store";

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = (await ctx.params).code.toUpperCase();
  const r = redis();
  if (!r) return fail(503, "Hostel codes are not set up on this server.", "Scan the menu.");
  if (!/^[A-Z2-9]{6}$/.test(code)) return fail(400, "The code is not correct.", "Scan the menu.");
  if (!(await allow(req, "menu"))) return fail(429, "Too many codes.", "Scan the menu.");
  try {
    const menu = await r.get(`menu:${code}`);
    return menu ? Response.json(menu) : fail(404, "No menu has this code.", "Scan the menu.");
  } catch (e) {
    console.error("menu read", e instanceof Error ? e.message : e);
    return fail(503, "Hostel codes do not work now.", "Scan the menu.");
  }
}
