import { NextRequest } from "next/server";
import { RateLimitError } from "@/lib/http/errors";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "unknown";
}

export function enforceRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number
): void {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= maxAttempts) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000)
    );
    throw new RateLimitError(
      "Too many attempts. Please try again shortly.",
      retryAfterSeconds
    );
  }

  existing.count += 1;
}

export function clearRateLimit(key: string): void {
  buckets.delete(key);
}
