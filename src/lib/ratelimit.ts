import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const hasUpstash =
  !!process.env.UPSTASH_REDIS_REST_URL && !!process.env.UPSTASH_REDIS_REST_TOKEN;

const redis = hasUpstash
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

const limiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "60 s"),
      analytics: true,
    })
  : null;

// In-memory fallback for local dev without Upstash configured. Not safe
// across multiple serverless instances — configure UPSTASH_* before
// deploying, this is a stopgap so `npm run dev` works out of the box.
const memoryHits = new Map<string, number[]>();

export async function checkRateLimit(
  key: string
): Promise<{ success: boolean }> {
  if (limiter) {
    const { success } = await limiter.limit(key);
    return { success };
  }

  const now = Date.now();
  const windowMs = 60_000;
  const hits = (memoryHits.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  memoryHits.set(key, hits);
  return { success: hits.length <= 10 };
}
