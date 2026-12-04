import { NextResponse } from "next/server";
import { privateNoStore } from "./auth";

type Bucket = { count: number; resetAt: number };

const g = globalThis as unknown as { __officeRateLimit?: Map<string, Bucket> };

function store(): Map<string, Bucket> {
  if (!g.__officeRateLimit) g.__officeRateLimit = new Map();
  return g.__officeRateLimit;
}

function clientKey(request: Request): string {
  const xf = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const real = request.headers.get("x-real-ip")?.trim();
  return xf || real || "anon";
}

/**
 * Simple sliding window rate limit (in-process).
 * Returns a 429 Response when exceeded, otherwise null.
 */
export function rateLimit(
  request: Request,
  bucket: string,
  opts: { limit: number; windowMs: number }
): Response | null {
  const key = `${bucket}:${clientKey(request)}`;
  const now = Date.now();
  const map = store();
  let b = map.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + opts.windowMs };
    map.set(key, b);
  }
  b.count += 1;
  if (b.count > opts.limit) {
    return NextResponse.json(
      {
        error: "تم تجاوز حد الطلبات — انتظر قليلاً ثم أعد المحاولة",
        retryAfterSec: Math.ceil((b.resetAt - now) / 1000),
      },
      {
        status: 429,
        headers: {
          ...privateNoStore,
          "Retry-After": String(Math.ceil((b.resetAt - now) / 1000)),
        },
      }
    );
  }
  return null;
}
