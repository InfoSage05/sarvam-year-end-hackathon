"use client";
import type { Lang } from "@/lib/types";
import type { Sentence } from "@/lib/guard/sentences";

export const sampleHeaders = (sample?: boolean): Record<string, string> => (sample ? { "x-sample": "1" } : {});

export async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error([data.error ?? "The service did not answer.", data.manual].filter(Boolean).join(" "));
  return data as T;
}

type SpeakingListener = (speaking: boolean) => void;
const speakingListeners = new Set<SpeakingListener>();
let activeSpeechCount = 0;

function emitSpeaking(delta: number) {
  activeSpeechCount = Math.max(0, activeSpeechCount + delta);
  const speaking = activeSpeechCount > 0;
  for (const fn of speakingListeners) fn(speaking);
}

export function isCoachSpeaking(): boolean {
  return activeSpeechCount > 0;
}

export function subscribeCoachSpeaking(listener: SpeakingListener): () => void {
  speakingListeners.add(listener);
  listener(activeSpeechCount > 0);
  return () => {
    speakingListeners.delete(listener);
  };
}

const audioCache = new Map<string, string>();
/** The same sentence is not paid for two times. Syncs playback with the WebCoach animation. */
export async function say(sentence: Sentence, lang: Lang, sample?: boolean) {
  const body = JSON.stringify({ sentence, lang });
  let url = audioCache.get(body);
  if (!url) {
    const res = await fetch("/api/speak", {
      method: "POST",
      headers: { "content-type": "application/json", ...sampleHeaders(sample) },
      body,
    });
    if (!res.ok) return;
    url = URL.createObjectURL(await res.blob());
    audioCache.set(body, url);
  }

  const audio = new Audio(url);
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    emitSpeaking(-1);
  };

  audio.addEventListener("ended", finish, { once: true });
  audio.addEventListener("error", finish, { once: true });
  audio.addEventListener("pause", finish, { once: true });

  emitSpeaking(1);
  try {
    await audio.play();
  } catch {
    finish();
  }
}

/** Smaller than 2 MB JPEG for images, or direct PDF blob (< 4 MB) for PDF mess menus. */
export async function preparePhoto(file: File, cropTop = 0, cropBottom = 0): Promise<Blob> {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (isPdf) {
    if (file.size > 4_000_000) throw new Error("The PDF is larger than 4 MB. Compress it and try again.");
    return new Blob([await file.arrayBuffer()], { type: "application/pdf" });
  }
  const image = await createImageBitmap(file);
  const top = Math.round((image.height * cropTop) / 100);
  const height = image.height - top - Math.round((image.height * cropBottom) / 100);
  const scale = Math.min(1, 2200 / Math.max(image.width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, top, image.width, height, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.9, 0.75, 0.6]) {
    const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/jpeg", quality));
    if (blob.size < 2_000_000) return blob;
  }
  throw new Error("The photo is too large.");
}

export async function scan<T>(type: "menu" | "order", photo: Blob, sample?: boolean): Promise<T> {
  const form = new FormData();
  form.set("type", type);
  form.set("photo", photo, photo.type === "application/pdf" ? "menu.pdf" : "page.jpg");
  const { id } = await call<{ id: string }>("/api/scan", { method: "POST", body: form, headers: sampleHeaders(sample) });
  const end = Date.now() + 90_000;
  for (let wait = 2000; Date.now() < end; wait = Math.min(wait * 1.4, 8000)) {
    await new Promise((ok) => setTimeout(ok, wait));
    const res = await call<{ status: string } & T>(`/api/scan/${id}?type=${type}`);
    if (res.status === "done") return res;
  }
  throw new Error("The scan is too slow. Type the dishes, or use the sample.");
}
