import { Redis } from "@upstash/redis";

let client: Redis | null | undefined;
export function redis(): Redis | null {
  if (client !== undefined) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return (client = url && token ? new Redis({ url, token }) : null);
}
