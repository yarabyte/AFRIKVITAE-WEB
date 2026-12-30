import {
  RateLimiterMemory,
  RateLimiterRedis,
  type RateLimiterAbstract,
} from "rate-limiter-flexible";
import type Redis from "ioredis";

import { env } from "@/env";
import { RateLimitedError } from "@/server/http/errors";

export type RateLimitProfile =
  "default" | "search" | "contact" | "checkout" | "cvAnalysis" | "offerCompatibility";

type ProfileConfig = {
  points: number;
  duration: number; // seconds
};

const PROFILES: Record<RateLimitProfile, ProfileConfig> = {
  default: { points: 120, duration: 60 },
  search: { points: 30, duration: 60 },
  contact: { points: 20, duration: 60 * 60 },
  checkout: { points: 10, duration: 60 * 60 },
  cvAnalysis: { points: 5, duration: 60 * 60 },
  offerCompatibility: { points: 20, duration: 60 * 60 },
};

const globalForLimiters = globalThis as typeof globalThis & {
  __afrikvitaeLimiters?: Map<RateLimitProfile, RateLimiterAbstract>;
  __afrikvitaeRedis?: Redis | null;
};

function getRedis(): Redis | null {
  if (globalForLimiters.__afrikvitaeRedis !== undefined) {
    return globalForLimiters.__afrikvitaeRedis;
  }
  const url = process.env.REDIS_URL;
  if (!url) {
    globalForLimiters.__afrikvitaeRedis = null;
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("ioredis") as { default: typeof Redis };
    const RedisCtor = mod.default;
    globalForLimiters.__afrikvitaeRedis = new RedisCtor(url, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
    });
  } catch {
    globalForLimiters.__afrikvitaeRedis = null;
  }
  return globalForLimiters.__afrikvitaeRedis;
}

function createLimiter(profile: RateLimitProfile): RateLimiterAbstract {
  const config = PROFILES[profile];
  const redis = getRedis();
  if (redis) {
    return new RateLimiterRedis({
      storeClient: redis,
      keyPrefix: `av:rl:${profile}`,
      points: config.points,
      duration: config.duration,
    });
  }
  return new RateLimiterMemory({
    keyPrefix: `av:rl:${profile}`,
    points: config.points,
    duration: config.duration,
  });
}

function getLimiter(profile: RateLimitProfile): RateLimiterAbstract {
  globalForLimiters.__afrikvitaeLimiters ??= new Map();
  let limiter = globalForLimiters.__afrikvitaeLimiters.get(profile);
  if (!limiter) {
    limiter = createLimiter(profile);
    globalForLimiters.__afrikvitaeLimiters.set(profile, limiter);
  }
  return limiter;
}

export function rateLimitKey(request: Request, userId?: string): string {
  if (userId) return `user:${userId}`;
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return `ip:${ip}`;
}

export async function consumeRateLimit(profile: RateLimitProfile, key: string): Promise<void> {
  if (env.NODE_ENV === "test" && process.env.FORCE_RATE_LIMIT !== "1") {
    return;
  }
  try {
    await getLimiter(profile).consume(key, 1);
  } catch (error) {
    const retry =
      typeof error === "object" &&
      error !== null &&
      "msBeforeNext" in error &&
      typeof (error as { msBeforeNext: unknown }).msBeforeNext === "number"
        ? Math.ceil((error as { msBeforeNext: number }).msBeforeNext / 1000)
        : undefined;
    throw new RateLimitedError(undefined, {
      retryAfterSeconds: retry,
    });
  }
}

export { PROFILES as RATE_LIMIT_PROFILES };
