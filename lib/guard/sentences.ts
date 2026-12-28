import { z } from "zod";
import { DISH } from "@/data";
import type { Lang } from "@/lib/types";

const num = z.number().min(0).max(100_000).transform(Math.round);
const dish = z.string().refine((id) => DISH.has(id));
/** Speech is made only from these sentences, with numbers and known dish IDs. */
export const sentence = z.discriminatedUnion("id", [
  z.object({ id: z.literal("summary"), kcal: num, burned: num, protein: num, target: num, minutes: num, spent: num }),
  z.object({ id: z.literal("logged"), protein: num, left: num }),
  z.object({ id: z.literal("add"), dish, qty: z.number().min(0.5).max(6), cost: num }),
  z.object({ id: z.literal("done") }),
]);
export type Sentence = z.input<typeof sentence>;

export function render(s: z.output<typeof sentence>, lang: Lang): string {
  const hi = lang === "hi";
  switch (s.id) {
    case "summary":
      return hi
        ? `आज आपने लगभग ${s.kcal} कैलोरी खाई और लगभग ${s.burned} कैलोरी जलाई। प्रोटीन ${s.protein} ग्राम, लक्ष्य ${s.target} ग्राम। जिम ${s.minutes} मिनट। खर्च ${s.spent} रुपये।`
        : `Today you ate about ${s.kcal} calories and burned about ${s.burned}. Protein ${s.protein} grams of ${s.target}. Gym ${s.minutes} minutes. Money spent ${s.spent} rupees.`;
    case "logged":
      return hi ? `लिख लिया। आज प्रोटीन लगभग ${s.protein} ग्राम। ${s.left} ग्राम बाकी।` : `Saved. About ${s.protein} grams of protein today. ${s.left} grams stay.`;
    case "add": {
      const d = DISH.get(s.dish)!;
      return hi ? `${d.nameHi} लें, ${s.qty} बार। लगभग ${s.cost} रुपये।` : `Add ${s.qty} of ${d.name}. About ${s.cost} rupees.`;
    }
    case "done":
      return hi ? "हो गया।" : "Done.";
  }
}
