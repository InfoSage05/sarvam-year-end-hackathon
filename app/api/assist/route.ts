import { z } from "zod";
import { DISH } from "@/data";
import { checkActions } from "@/lib/actions/schema";
import { allow, fail } from "@/lib/guard/limits";
import { isRisk } from "@/lib/guard/safety";
import { gate } from "@/lib/sarvam/prism";
import { transcribe } from "@/lib/sarvam/speech";
import { understand } from "@/lib/sarvam/understand";

export const maxDuration = 60;
const MANUAL = "Use the buttons on the screen.";
const meta = z.object({ today: z.array(z.string()).max(12), slot: z.enum(["breakfast", "lunch", "snack", "dinner"]), text: z.string().max(400).optional() });

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > 3_000_000) return fail(413, "The recording is too long.", MANUAL);
  let form: FormData, m: z.infer<typeof meta>;
  try {
    form = await req.formData();
    m = meta.parse(JSON.parse(String(form.get("meta"))));
  } catch {
    return fail(400, "The data is not correct.", MANUAL);
  }
  const audio = form.get("audio");
  const safety = (transcript: string) => Response.json({ transcript, safe: false, actions: [], question: null });
  // The word list is free. A typed risk message gets the safe reply also after the limit.
  if (!(audio instanceof Blob) && m.text && isRisk(m.text)) return safety(m.text);
  if (audio instanceof Blob && (!audio.size || audio.size > 2_500_000 || !/^(audio|video)\//.test(audio.type))) return fail(400, "The recording is not correct.", MANUAL);
  if (!(await allow(req, "ai"))) return fail(429, "The voice limit is used for now.", MANUAL);
  try {
    const today = m.today.filter((id) => DISH.has(id));
    let transcript = m.text ?? "";
    if (audio instanceof Blob) transcript = await transcribe(audio, today.flatMap((id) => [DISH.get(id)!.name, DISH.get(id)!.nameHi]));
    if (!transcript.trim()) return fail(422, "I did not hear words.", MANUAL);
    if (isRisk(transcript)) return safety(transcript);
    const check = await gate(transcript);
    if (check && check.risk > 0.6) return safety(transcript);
    const result = await understand(transcript, { today, slot: m.slot });
    const { actions, rejected } = checkActions(result);
    // The limit 0.7 is a start value. Set it with the eval set.
    const question = result.question ?? (check && check.unclear > 0.7 ? "unclear" : null) ?? (rejected ? "unclear" : null);
    return Response.json({ transcript, safe: true, actions, question });
  } catch (e) {
    console.error("assist", e instanceof Error ? e.message : e);
    return fail(502, "The voice service did not answer.", MANUAL);
  }
}
