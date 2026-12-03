import { NextResponse } from "next/server";
import {
  requireIdentity,
  requireTeamRole,
  type VerifiedIdentity,
} from "../../cursor/identity";
import { ensureOfficeDb } from "./prisma";

export const privateNoStore = {
  "Cache-Control": "private, no-store",
} as const;

/** Verified Cursor viewer, or a 401 Response to return as-is. */
export async function requireAuth(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  try {
    await ensureOfficeDb();
  } catch (e) {
    console.error("ensureOfficeDb", e);
    return NextResponse.json(
      { error: "قاعدة البيانات غير جاهزة" },
      { status: 503, headers: privateNoStore }
    );
  }
  return identity;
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
export function isOwner(identity: VerifiedIdentity): boolean {
  if (identity.simulated) return true;

  if (identity.appVisibility === "team") {
    const admin = requireTeamRole(identity, ["admin"]);
    return !(admin instanceof Response);
  }

  if (isConfiguredOwner(identity)) return true;

  // Private apps: when APP_OWNER_* secrets are unset, any admitted signed-in
  // person may operate (audience is already owner/invitees only).
  const ownerConfigured =
    !!process.env.APP_OWNER_SUB?.trim() || !!process.env.APP_OWNER_USER_ID?.trim();
  if (
    !ownerConfigured &&
    identity.appVisibility === "private" &&
    identity.kind === "person"
  ) {
    return true;
  }

  return false;
}

/**
 * Mutations (hire, approve, tasks, meetings, AI spend) require the app owner
 * or a team admin — not every public visitor who passes requireAuth.
 */
export async function requireOwner(request: Request) {
  const identity = await requireAuth(request);
  if (identity instanceof Response) return identity;
  if (!isOwner(identity)) return forbidden();
  return identity;
}
