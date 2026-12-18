import { Redis } from "@upstash/redis";

// Server-side only. Reads UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN from the environment.
// Do not import this from browser code (the Vite apps under web/): the REST token would ship to the client.
const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

if (!url || !token) {
  throw new Error(
    "Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN. Set them in .env (see lib/redis.ts).",
  );
}

export const redis = new Redis({ url, token });
