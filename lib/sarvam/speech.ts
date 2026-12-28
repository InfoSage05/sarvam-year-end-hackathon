import type { Lang } from "@/lib/types";
import { sarvam } from "./client";

/** Saaras v4. Codemix keeps Indian words in their script. Keyterms: max 50 of 64 characters. */
export async function transcribe(audio: Blob, keyterms: string[]): Promise<string> {
  const type = audio.type.split(";")[0] || "audio/webm";
  const ext = type.includes("mp4") ? "m4a" : type.includes("wav") ? "wav" : type.includes("ogg") ? "ogg" : "webm";
  const res = await sarvam().speechToText.transcribe({
    // The SDK sends the type of the Blob, so remove ";codecs=..." from the Blob itself.
    file: { data: new Blob([audio], { type }), filename: `clip.${ext}`, contentType: type },
    model: "saaras:v4",
    mode: "codemix",
    language_code: "unknown",
    keyterms: [...new Set(keyterms.map((k) => k.slice(0, 64)))].slice(0, 50),
  }, { timeoutInSeconds: 20 });
  return res.transcript.slice(0, 600);
}

/** Bulbul v4 Flash, streamed. */
export async function speak(text: string, lang: Lang) {
  const res = await sarvam().textToSpeech.convertStream({
    text,
    language_code: lang === "hi" ? "hi-IN" : "en-IN",
    model: "bulbul:v4-flash",
    output_audio_codec: "mp3",
  }, { timeoutInSeconds: 20 });
  return res.stream();
}
