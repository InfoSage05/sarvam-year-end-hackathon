import { sarvam } from "./client";

/** Prism answers two yes/no questions. Returns null if it is not available. */
export async function gate(transcript: string): Promise<{ unclear: number; risk: number } | null> {
  try {
    const res = await sarvam().decisions.create({
      model: "sarvam-prism",
      state: { said: transcript },
      questions: {
        unclear: { type: "noul", instructions: "Is an amount or a food name in the message not clear?" },
        risk: { type: "noul", instructions: "Is the message about illness, injury, self-harm or harmful food restriction?" },
      },
    // The check is optional, so it must not use the time of the request.
    }, { timeoutInSeconds: 6, maxRetries: 0 });
    const p = (k: string) => { const a = res.answers[k]; return a && "noul" in a ? a.noul : 0; };
    return { unclear: p("unclear"), risk: p("risk") };
  } catch (e) {
    console.warn("prism failed", e instanceof Error ? e.message : e);
    return null;
  }
}
