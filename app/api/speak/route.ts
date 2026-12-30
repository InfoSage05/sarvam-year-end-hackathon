import { z } from "zod";
import { allow, fail } from "@/lib/guard/limits";
import { render, sentence } from "@/lib/guard/sentences";
import { speak } from "@/lib/sarvam/speech";

export const maxDuration = 30;
const body = z.object({
  lang: z.enum(["en", "hi"]),
  regionalTtsCode: z.string().max(10).optional(),
  sentence,
});

export async function POST(req: Request) {
  if (!(await allow(req, "speech"))) return fail(429, "The speech limit is used for now.", "Read the text on the screen.");
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "The sentence is not correct.", "Read the text on the screen.");
  try {
    const b = parsed.data;
    const audio = await speak(render(b.sentence, b.lang), b.lang, b.regionalTtsCode);
    return new Response(audio as ReadableStream, { headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=86400" } });
  } catch (e) {
    console.error("speak", e instanceof Error ? e.message : e);
    return fail(502, "The speech service did not answer.", "Read the text on the screen.");
  }
}
