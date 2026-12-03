import { NextResponse } from "next/server";
import {
  requireIdentity,
  requireTeamRole,
  type VerifiedIdentity,
} from "../../cursor/identity";

export const privateNoStore = {
  "Cache-Control": "private, no-store",
} as const;

/** Verified Cursor viewer, or a 401 Response to return as-is. */
export async function requireAuth(request: Request) {
  return requireIdentity(request);
}

function forbidden(message = "غير مصرح — عمليات التعديل للمدير فقط") {
  return NextResponse.json(
    { error: message },
    { status: 403, headers: privateNoStore }
  );
}

function isConfiguredOwner(identity: VerifiedIdentity): boolean {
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

/**
 * Mutations (hire, approve, tasks, meetings, AI spend) require the app owner
 * or a team admin — not every public visitor who passes requireAuth.
 */
export async function requireOwner(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  // Local preview: simulated viewer may mutate.
  if (identity.simulated) return identity;

  // Team-visibility apps: Cursor team admins only.
  if (identity.appVisibility === "team") {
    const admin = requireTeamRole(identity, ["admin"]);
    if (admin instanceof Response) return forbidden();
    return identity;
  }

  if (isConfiguredOwner(identity)) return identity;

  // Private apps with no APP_OWNER_* yet: only the first claiming person becomes
  // owner is intentionally NOT done here — configure APP_OWNER_USER_ID / APP_OWNER_SUB.
  return forbidden();
}
