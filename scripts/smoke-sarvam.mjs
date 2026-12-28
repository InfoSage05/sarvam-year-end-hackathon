// One small live call to each text product. Run: node --env-file=.env.local scripts/smoke-sarvam.mjs
import { SarvamAIClient } from "sarvamai";
import OpenAI from "openai";
const key = process.env.SARVAM_API_KEY;
if (!key) throw new Error("Set SARVAM_API_KEY in .env.local");
const client = new SarvamAIClient({ apiSubscriptionKey: key });
const checks = {
  "Sarvam-105B": async () => (await client.chat.completionsV2({ model: "sarvam-105b", reasoning_effort: "low", max_tokens: 500, messages: [{ role: "user", content: "Say OK" }] })).choices[0].message.content,
  Prism: async () => JSON.stringify((await client.decisions.create({ model: "sarvam-prism", state: "teen roti khayi", questions: { food: { type: "noul", instructions: "Is this about food?" } } })).answers),
  Bulbul: async () => `${(await (await client.textToSpeech.convertStream({ text: "ठीक है", language_code: "hi-IN", model: "bulbul:v4-flash", output_audio_codec: "mp3" })).arrayBuffer()).byteLength} bytes`,
  Embeddings: async () => `${(await new OpenAI({ apiKey: key, baseURL: process.env.SARVAM_TOKEN_FACTORY_URL || "https://api.sarvam.ai/v2", defaultHeaders: { "api-subscription-key": key } }).embeddings.create({ model: "embeddinggemma-2", input: ["dal"] })).data[0].embedding.length} numbers`,
};
for (const [name, run] of Object.entries(checks)) {
  try { console.log("OK  ", name, await run()); } catch (e) { console.log("FAIL", name, e.message); process.exitCode = 1; }
}
