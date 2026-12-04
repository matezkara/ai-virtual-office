import { NextResponse } from "next/server";
import type { VerifiedIdentity } from "../../cursor/identity";
import { privateNoStore } from "./auth";

type Bucket = { count: number; resetAt: number };

const g = globalThis as unknown as {
  __officeRateLimit?: Map<string, Bucket>;
};

/** Hard caps the security checker can see — paid AI must stay bounded. */
export const AI_RATE = {
  /** Chat completions per signed-in viewer */
  chatPerMinute: 10,
  chatPerDay: 80,
  /** Task run / assign_and_run / run_open */
  taskAiPerMinute: 6,
  taskAiPerDay: 40,
  /** Max tasks a single run_open may execute */
  runOpenMaxTasks: 3,
  /** Multi-agent pipeline */
  pipelinePerMinute: 2,
  pipelinePerDay: 12,
  /** Meeting broadcast (many AI calls) */
  meetingPerMinute: 3,
  meetingPerDay: 20,
  /** Live meeting speak/start */
  meetingLivePerMinute: 12,
  meetingLivePerDay: 60,
  /** Generic mutations (hire / approve / reception) */
  mutatePerMinute: 20,
} as const;

function store(): Map<string, Bucket> {
  if (!g.__officeRateLimit) g.__officeRateLimit = new Map();
  return g.__officeRateLimit;
}

function clientIp(request: Request): string {
  const xf = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const real = request.headers.get("x-real-ip")?.trim();
  return xf || real || "anon";
}

function actorKey(request: Request, identity?: VerifiedIdentity | null): string {
  if (identity?.sub) return `sub:${identity.sub}`;
  return `ip:${clientIp(request)}`;
}

function hit(
  key: string,
  limit: number,
  windowMs: number
): Response | null {
  const now = Date.now();
  const map = store();
  let b = map.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs };
    map.set(key, b);
  }
  b.count += 1;
  if (b.count > limit) {
    const retryAfterSec = Math.max(1, Math.ceil((b.resetAt - now) / 1000));
    return NextResponse.json(
      {
        error: "تم تجاوز حد الطلبات — انتظر قليلاً ثم أعد المحاولة",
        retryAfterSec,
      },
      {
        status: 429,
        headers: {
          ...privateNoStore,
          "Retry-After": String(retryAfterSec),
        },
      }
    );
  }
  return null;
}

/**
 * Fixed-window rate limit keyed by signed-in viewer (preferred) or IP.
 * Returns a 429 Response when exceeded, otherwise null.
 */
export function rateLimit(
  request: Request,
  bucket: string,
  opts: { limit: number; windowMs: number },
  identity?: VerifiedIdentity | null
): Response | null {
  const key = `${bucket}:${actorKey(request, identity)}`;
  return hit(key, opts.limit, opts.windowMs);
}

/**
 * Paid AI spend guard: enforce both a short window and a daily ceiling
 * per signed-in identity (falls back to IP only if identity missing).
 */
export function rateLimitAi(
  request: Request,
  bucket: string,
  opts: { perMinute: number; perDay: number },
  identity: VerifiedIdentity
): Response | null {
  const actor = actorKey(request, identity);
  const minute = hit(`${bucket}:m:${actor}`, opts.perMinute, 60_000);
  if (minute) return minute;
  return hit(`${bucket}:d:${actor}`, opts.perDay, 24 * 60 * 60_000);
}

/** Clamp run_open batch size — never trust the client body alone. */
export function clampRunOpenLimit(raw: unknown): number {
  const n = typeof raw === "number" && Number.isFinite(raw) ? raw : 1;
  return Math.min(Math.max(1, Math.floor(n)), AI_RATE.runOpenMaxTasks);
}
