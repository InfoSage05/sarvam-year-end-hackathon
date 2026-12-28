import { z } from "zod";

/** Only the push services of the browsers. This stops requests to other sites. */
const HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^web\.push\.apple\.com$/];
export const allowedPushUrl = (url: string) => {
  try { const u = new URL(url); return u.protocol === "https:" && !u.port && HOSTS.some((h) => h.test(u.hostname)); } catch { return false; }
};

export const reminderSchema = z.object({ at: z.iso.datetime(), date: z.iso.date(), kind: z.enum(["gym", "night", "check"]), session: z.enum(["upper", "legs", "full", "arms"]).nullable() });
export const subscribeSchema = z.object({
  subscription: z.object({ endpoint: z.string().max(600).refine(allowedPushUrl, "Unknown push service"), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) }),
  secret: z.string().min(20).max(100),
  lang: z.enum(["en", "hi"]),
  reminders: z.array(reminderSchema).max(60),
  done: z.array(z.iso.date()).max(30),
});
export type Reminder = z.infer<typeof reminderSchema>;
export interface Stored { subscription: z.infer<typeof subscribeSchema>["subscription"]; secretHash: string; lang: "en" | "hi"; reminders: Reminder[]; done: string[] }

const LATE = 20 * 60_000;
export const due = (s: Stored, now: number) =>
  s.reminders.filter((r) => {
    const at = Date.parse(r.at);
    if (at > now || now - at > LATE) return false;
    // No "did you train?" message when the phone already sent the done mark.
    return !(r.kind === "check" && s.done.includes(r.date));
  });

const NAMES = { en: { upper: "Upper body", legs: "Leg day", full: "Full body", arms: "Arm day" }, hi: { upper: "अपर बॉडी", legs: "लेग डे", full: "फुल बॉडी", arms: "आर्म डे" } };
export function message(r: Reminder, lang: "en" | "hi") {
  const name = r.session ? NAMES[lang][r.session] : "";
  const body = lang === "hi"
    ? { gym: `${name}: समय हो गया। शुरू करें या आगे बढ़ाएँ?`, night: "आज का सार तैयार है।", check: "क्या आपने कल ट्रेनिंग की? अगर नहीं, तो आज भी हो सकती है।" }[r.kind]
    : { gym: `${name} now. Start or move?`, night: "Your day summary is ready.", check: "Did you train yesterday? If not, today is possible." }[r.kind];
  return { title: "MessMacro", body, url: r.kind === "night" ? "/?view=summary" : "/?view=gym", ttl: r.kind === "gym" ? 3600 : 10800 };
}
