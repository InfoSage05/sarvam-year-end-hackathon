import { SarvamAIClient } from "sarvamai";

export function sarvam() {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is not set");
  return new SarvamAIClient({ apiSubscriptionKey: key, timeoutInSeconds: 30, maxRetries: 1 });
}
