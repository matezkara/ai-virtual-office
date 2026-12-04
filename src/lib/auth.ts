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
 * Missing Cursor identity is allowed (returns null) so reads work when
 * the host admits the visitor (private app sign-in is at the host gate).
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
 * Mutations / AI spend: require a verified Cursor viewer (host private/team
 * sign-in). No OFFICE_WRITE_TOKEN and no extra UI — Matez just opens the app
 * while signed in. Rejects anonymous callers.
 */
export async function requireOwner(request: Request): Promise<AuthViewer | Response> {
  const identity = await requireAuth(request);
  if (identity instanceof Response) return identity;

  if (!identity) {
    return NextResponse.json(
      {
        error:
          "يلزم تسجيل الدخول عبر Cursor لاستخدام المحادثة والتعديل — افتح التطبيق من حسابك",
      },
      { status: 401, headers: privateNoStore }
    );
  }

  return identity;
}
