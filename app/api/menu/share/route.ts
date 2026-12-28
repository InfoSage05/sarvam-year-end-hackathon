import { randomInt } from "node:crypto";
import { allow, fail } from "@/lib/guard/limits";
import { menuSchema } from "@/lib/guard/menu";
import { redis } from "@/lib/push/store";

const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export async function POST(req: Request) {
  const r = redis();
  if (!r) return fail(503, "Hostel codes are not set up on this server.", "Each person scans the menu.");
  if (!(await allow(req, "menu"))) return fail(429, "Too many codes.", "Try later.");
  const menu = menuSchema.safeParse(await req.json().catch(() => null));
  if (!menu.success || !Object.keys(menu.data).length) return fail(400, "The menu is not correct.", "Scan it again.");
  try {
    for (let i = 0; i < 3; i++) {
      const code = Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join("");
      if (await r.set(`menu:${code}`, menu.data, { nx: true, ex: 45 * 86_400 })) return Response.json({ code });
    }
  } catch (e) {
    console.error("menu share", e instanceof Error ? e.message : e);
    return fail(503, "Hostel codes do not work now.", "Each person scans the menu.");
  }
  return fail(500, "No code is free.", "Try again.");
}
