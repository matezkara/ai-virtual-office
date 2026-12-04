import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { getIdentity, type VerifiedIdentity } from "../../cursor/identity";
import { ensureOfficeDb } from "./prisma";

export const privateNoStore = {
  "Cache-Control": "private, no-store",
} as const;

/** Verified Cursor viewer when present; null for anonymous public visitors. */
export type AuthViewer = VerifiedIdentity | null;

const WRITE_HEADER = "x-office-write-token";

export function writeTokenConfigured(): boolean {
  return !!process.env.OFFICE_WRITE_TOKEN?.trim();
}

function tokensEqual(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** True when the request carries a matching OFFICE_WRITE_TOKEN. */
export function hasWriteAccess(request: Request): boolean {
  const expected = process.env.OFFICE_WRITE_TOKEN?.trim();
  if (!expected) return false;
  const provided = request.headers.get(WRITE_HEADER)?.trim() || "";
  if (!provided) return false;
  return tokensEqual(provided, expected);
}

/**
 * Optional Cursor viewer + DB ready, or a Response to return as-is.
 * Missing Cursor identity is allowed (returns null) so a public deploy
 * works without Cursor sign-in for reads.
 */
export async function requireAuth(request: Request): Promise<AuthViewer | Response> {
  const identity = await getIdentity(request);
  const viewer: AuthViewer = identity.verified ? identity : null;
  try {
    await ensureOfficeDb();
  } catch (e) {
    console.error("ensureOfficeDb", e);
    return NextResponse.json(
      { error: "قاعدة البيانات غير جاهزة" },
      { status: 503, headers: privateNoStore }
    );
  }
  return viewer;
}

function writeForbidden(message: string, status: 403 | 503) {
  return NextResponse.json(
    { error: message },
    { status, headers: privateNoStore }
  );
}

/**
 * Mutations and AI spend require OFFICE_WRITE_TOKEN.
 * If the secret is unset, reject with a clear Arabic error (view-only).
 */
export async function requireOwner(request: Request): Promise<AuthViewer | Response> {
  const identity = await requireAuth(request);
  if (identity instanceof Response) return identity;

  if (!writeTokenConfigured()) {
    return writeForbidden(
      "رمز الكتابة غير مضبوط على الخادم — أضف OFFICE_WRITE_TOKEN في الأسرار ثم أعد النشر",
      503
    );
  }

  if (!hasWriteAccess(request)) {
    return writeForbidden(
      "رمز الكتابة غير صحيح أو مفقود — أدخل الرمز في أعلى الصفحة",
      403
    );
  }

  return identity;
}
