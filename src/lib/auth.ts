import { NextResponse } from "next/server";
import {
  getIdentity,
  requireTeamRole,
  type VerifiedIdentity,
} from "../../cursor/identity";
import { ensureOfficeDb } from "./prisma";

export const privateNoStore = {
  "Cache-Control": "private, no-store",
} as const;

/** Verified Cursor viewer when present; null for anonymous public visitors. */
export type AuthViewer = VerifiedIdentity | null;

function ownerSecretsConfigured(): boolean {
  return (
    !!process.env.APP_OWNER_SUB?.trim() ||
    !!process.env.APP_OWNER_USER_ID?.trim()
  );
}

/**
 * Optional Cursor viewer + DB ready, or a Response to return as-is.
 * Missing Cursor identity is allowed (returns null) so a public deploy
 * works without Cursor sign-in.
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

function forbidden(message = "غير مصرح — عمليات التعديل للمدير فقط") {
  return NextResponse.json(
    { error: message },
    { status: 403, headers: privateNoStore }
  );
}

export function isConfiguredOwner(identity: VerifiedIdentity): boolean {
  const ownerSub = process.env.APP_OWNER_SUB?.trim();
  const ownerUserId = process.env.APP_OWNER_USER_ID?.trim();

  if (ownerSub && identity.sub === ownerSub) return true;

  if (ownerUserId) {
    if (
      identity.kind === "person" &&
      identity.userId > 0 &&
      String(identity.userId) === ownerUserId
    ) {
      return true;
    }
    if (
      identity.kind === "key" &&
      "ownerUserId" in identity &&
      identity.ownerUserId != null &&
      String(identity.ownerUserId) === ownerUserId
    ) {
      return true;
    }
  }

  return false;
}

/** True when the viewer may mutate the shared office / spend AI. */
export function isOwner(identity: AuthViewer): boolean {
  if (identity?.simulated) return true;

  // When APP_OWNER_* are unset, do not lock a public deploy behind Cursor
  // identity — allow reads and mutations for everyone (including anonymous).
  if (!ownerSecretsConfigured()) return true;

  if (!identity) return false;

  if (identity.appVisibility === "team") {
    const admin = requireTeamRole(identity, ["admin"]);
    return !(admin instanceof Response);
  }

  return isConfiguredOwner(identity);
}

/**
 * Mutations (hire, approve, tasks, meetings, AI spend).
 * Owner check applies only when APP_OWNER_SUB / APP_OWNER_USER_ID are set;
 * otherwise anyone may mutate (public open mode).
 */
export async function requireOwner(request: Request): Promise<AuthViewer | Response> {
  const identity = await requireAuth(request);
  if (identity instanceof Response) return identity;
  if (!isOwner(identity)) return forbidden();
  return identity;
}
