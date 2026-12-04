import { NextResponse } from "next/server";
import { getIdentity, type VerifiedIdentity } from "../../cursor/identity";
import { ensureOfficeDb } from "./prisma";

export const privateNoStore = {
  "Cache-Control": "private, no-store",
} as const;

/** Verified Cursor viewer when present; null for anonymous public visitors. */
export type AuthViewer = VerifiedIdentity | null;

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

/**
 * Personal public app: reads, chat, and normal control mutations are open.
 * No OFFICE_WRITE_TOKEN gate — zero secrets beyond AI_* for replies.
 * Telegram webhook still checks TELEGRAM_* only when those secrets exist.
 */
export async function requireOwner(request: Request): Promise<AuthViewer | Response> {
  return requireAuth(request);
}
