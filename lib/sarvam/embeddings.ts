import OpenAI from "openai";

/** Token Factory embeddings. Endpoint: POST /v2/embeddings. */
export async function embed(texts: string[]): Promise<number[][]> {
  const client = new OpenAI({
    apiKey: process.env.SARVAM_API_KEY ?? "",
    baseURL: process.env.SARVAM_TOKEN_FACTORY_URL ?? "https://api.sarvam.ai/v2",
    defaultHeaders: { "api-subscription-key": process.env.SARVAM_API_KEY ?? "" },
    timeout: 8000,
    maxRetries: 1,
  });
  const out: number[][] = [];
  // Small batches, because the batch limit of the service is not known.
  for (let i = 0; i < texts.length; i += 96) {
    const res = await client.embeddings.create({ model: "embeddinggemma-2", input: texts.slice(i, i + 96), encoding_format: "float" });
    out.push(...res.data.map((d) => d.embedding));
  }
  return out;
}
