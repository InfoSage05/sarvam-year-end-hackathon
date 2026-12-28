import { DISHES } from "@/data";
import { embed } from "./embeddings";

const norm = (s: string) => s.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
const names = DISHES.filter((d) => d.kind !== "addon").flatMap((d) => [d.name, d.nameHi, ...d.aliases].map((n) => ({ id: d.id, name: norm(n) })));
/** An exact name or alias. Mess dishes win, because they come first in the table. */
export const exact = (text: string) => names.find((n) => n.name === norm(text))?.id;

const cosine = (a: number[], b: number[]) => {
  let dot = 0, x = 0, y = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i]! * b[i]!; x += a[i]! ** 2; y += b[i]! ** 2; }
  return dot / (Math.sqrt(x * y) || 1);
};

export interface Match { text: string; dishId: string | null; sure: boolean }
let cache: number[][] | null = null;
/** EmbeddingGemma needs a task prefix, and the API does not add it. */
const similar = (t: string) => `task: sentence similarity | query: ${t}`;

/** Exact name first, then embeddings. A match that is not exact is shown yellow for the user. */
export async function matchDishes(texts: string[]): Promise<Match[]> {
  const out: Match[] = texts.map((text) => ({ text, dishId: exact(text) ?? null, sure: !!exact(text) }));
  const open = out.filter((m) => !m.dishId && norm(m.text));
  if (!open.length) return out;
  try {
    cache ??= await embed(names.map((n) => similar(n.name)));
    const vectors = await embed(open.map((m) => similar(norm(m.text))));
    open.forEach((m, i) => {
      let best = -1, score = 0;
      cache!.forEach((v, j) => { const s = cosine(vectors[i]!, v); if (s > score) { score = s; best = j; } });
      // The limit is a start value, not measured. Set it with the eval set and live calls.
      if (best >= 0 && score > 0.75) m.dishId = names[best]!.id;
    });
  } catch (e) {
    console.warn("embeddings failed", e instanceof Error ? e.message : e);
    for (const m of open) {
      const t = norm(m.text);
      const hit = names.find((n) => n.name.length > 2 && (t.includes(n.name) || n.name.includes(t)));
      if (hit && t.length > 2) m.dishId = hit.id;
    }
  }
  return out;
}
