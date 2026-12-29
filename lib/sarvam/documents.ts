import { z } from "zod";
import { sarvam } from "./client";

export type ScanType = "menu" | "order";
const s = (description: string) => ({ type: "string", description });
const SCHEMAS = {
  menu: {
    type: "object",
    properties: {
      rows: {
        type: "array", description: "One row for each day and meal in the mess menu",
        items: { type: "object", properties: { day: s("Day name in English, for example Monday"), meal: { type: "string", enum: ["breakfast", "lunch", "snack", "dinner"] }, dishes: { type: "array", items: s("One dish name, as written") } } },
      },
    },
  },
  order: {
    type: "object",
    properties: {
      items: { type: "array", description: "Food items in the order", items: { type: "object", properties: { dish: s("Food item name"), quantity: { type: "number" }, price: { type: "number", description: "Price of the line in rupees" } } } },
      total: { type: "number", description: "Amount paid in rupees" },
    },
  },
};

const name = z.string().trim().min(1).transform((s) => s.slice(0, 80));
const amount = (max: number) => z.number().min(0).max(max).nullish().catch(null);
/** Keeps the good entries. One bad line in a photo must not lose the full scan. */
const good = <T extends z.ZodType>(item: T, max: number) =>
  z.array(z.unknown()).transform((list) => list.flatMap((x) => { const r = item.safeParse(x); return r.success ? [r.data as z.output<T>] : []; }).slice(0, max));

const menuRow = z.object({
  day: z.string(),
  meal: z.preprocess((v) => (typeof v === "string" ? v.trim().toLowerCase() : v), z.enum(["breakfast", "lunch", "snack", "dinner"])),
  dishes: good(name, 20),
});
export const menuResult = z.object({ rows: good(menuRow, 60) });
export const orderResult = z.object({ items: good(z.object({ dish: name, quantity: amount(50), price: amount(100_000) }), 30), total: amount(100_000) });

/** Starts an Extract job. The photo or PDF goes to Sarvam and we do not store it. */
export async function startScan(type: ScanType, photo: Blob): Promise<string> {
  const isPdf = photo.type === "application/pdf";
  const contentType = isPdf ? "application/pdf" : photo.type === "image/png" ? "image/png" : "image/jpeg";
  const filename = isPdf ? "menu.pdf" : contentType === "image/png" ? "page.png" : "page.jpg";
  const res = await sarvam().docAi.extract({
    file: [{ data: photo, filename, contentType }],
    schema: JSON.stringify(SCHEMAS[type]),
    model: "sarvam-vision-v1",
    output_format: "json",
  });
  return res.job_id;
}

export async function scanStatus(jobId: string): Promise<{ status: "running" } | { status: "failed" } | { status: "done"; result: unknown }> {
  const client = sarvam();
  const job = await client.docAi.getStatus(jobId);
  if (job.status === "failed" || job.status === "rejected") return { status: "failed" };
  if (job.status !== "completed" && job.status !== "partially_completed") return { status: "running" };
  const res = await client.docAi.getResults(jobId, { format: "json" });
  return { status: "done", result: (res as { result?: unknown }).result };
}
