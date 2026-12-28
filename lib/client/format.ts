import { parseDate } from "@/lib/date";
import type { Lang } from "@/lib/types";

export const niceDate = (date: string, lang: Lang = "en") => parseDate(date).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short" });
/** Changes each YYYY-MM-DD in a line to a short date. */
export const niceDates = (line: string, lang: Lang) => line.replace(/\d{4}-\d{2}-\d{2}/g, (d) => niceDate(d, lang));
