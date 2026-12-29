import { allow, fail } from "@/lib/guard/limits";
import { startScan } from "@/lib/sarvam/documents";

export const maxDuration = 30;
const MANUAL = "Type the dishes, or use the sample.";

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > 4_400_000) return fail(413, "The file is too large.", MANUAL);
  if (!(await allow(req, "ai"))) return fail(429, "The scan limit is used for now.", MANUAL);
  try {
    const form = await req.formData().catch(() => null);
    if (!form) return fail(400, "Send a photo or PDF.", MANUAL);
    const type = form.get("type"), photo = form.get("photo");
    if ((type !== "menu" && type !== "order") || !(photo instanceof Blob)) return fail(400, "Send a photo or PDF.", MANUAL);
    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowedTypes.includes(photo.type) || photo.size > 4_000_000) {
      return fail(400, "Use a JPEG, PNG, or PDF file below 4 MB.", MANUAL);
    }
    return Response.json({ id: await startScan(type, photo) });
  } catch (e) {
    console.error("scan", e instanceof Error ? e.message : e);
    return fail(502, "The scan service did not answer.", MANUAL);
  }
}
