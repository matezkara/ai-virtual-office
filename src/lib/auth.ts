import { NextResponse } from "next/server";
import {
  getIdentity,
  requireIdentity,
  requireTeamRole,
  type VerifiedIdentity,
} from "../../cursor/identity";
import { passwordAuthConfigured } from "./password";
import { ensureOfficeDb } from "./prisma";
import { readSessionCookie, verifySessionToken } from "./session";

export const privateNoStore = {
  "Cache-Control": "private, no-store",
} as const;

/** Password-gate owner after successful username/password login. */
export type PasswordOwner = {
  kind: "password";
  sub: string;
  username: string;
  verified: true;
};

/** Signed-in owner: password session or Cursor identity. */
export type OwnerIdentity = VerifiedIdentity | PasswordOwner;

/** Optional viewer (reads); may be null when anonymous. */
export type AuthViewer = OwnerIdentity | null;

function passwordOwnerFromRequest(request: Request): PasswordOwner | null {
  const token = readSessionCookie(request);
  const session = verifySessionToken(token);
  if (!session) return null;
  return {
    kind: "password",
    sub: `password:${session.u}`,
    username: session.u,
    verified: true,
  };
}

async function readyDb(): Promise<Response | null> {
  try {
    await ensureOfficeDb();
    return null;
  } catch (e) {
    console.error("ensureOfficeDb", e);
    return NextResponse.json(
      { error: "قاعدة البيانات غير جاهزة — تأكد من DATABASE_URL" },
      { status: 503, headers: privateNoStore }
    );
  }
}

function forbidden(message = "غير مصرح — عمليات التعديل للمدير فقط") {
  return NextResponse.json(
    { error: message },
    { status: 403, headers: privateNoStore }
  );
}

/** True when APP_OWNER_* secrets name this Cursor identity. */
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

export function ownerSecretsConfigured(): boolean {
  return (
    !!process.env.APP_OWNER_SUB?.trim() ||
    !!process.env.APP_OWNER_USER_ID?.trim() ||
    passwordAuthConfigured()
  );
}

/**
 * True only for an explicit owner — never “any signed-in person”.
 * Password session, team admin, or APP_OWNER_* match.
 */
export function isOwner(identity: OwnerIdentity): boolean {
  if (identity.kind === "password") return true;

  // Local identity.dev only — never treat simulated as owner on a real host.
  if (identity.simulated) {
    const onHost =
      Boolean(process.env.CURSOR_APP_ID?.trim()) ||
      process.env.VERCEL === "1" ||
      process.env.NODE_ENV === "production";
    if (onHost) return false;
    return true;
  }

  if (identity.appVisibility === "team") {
    const admin = requireTeamRole(identity, ["admin"]);
    return !(admin instanceof Response);
  }

  return isConfiguredOwner(identity);
}

/**
 * Reads: attach an optional owner (password session or Cursor) and ensure DB.
 * Does not reject anonymous callers — list/state endpoints that use this stay readable.
 * Never use this for mutations or paid AI spend.
 */
export async function requireAuth(
  request: Request
): Promise<AuthViewer | Response> {
  const passwordOwner = passwordOwnerFromRequest(request);
  if (passwordOwner) {
    const dbError = await readyDb();
    if (dbError) return dbError;
    return passwordOwner;
  }

  const identity = await getIdentity(request);
  const dbError = await readyDb();
  if (dbError) return dbError;
  return identity.verified ? identity : null;
}

/**
 * Owner identity without requiring Postgres (e.g. settings that still show env slots).
 */
export async function requireOwnerIdentity(
  request: Request
): Promise<OwnerIdentity | Response> {
  const passwordOwner = passwordOwnerFromRequest(request);
  if (passwordOwner) return passwordOwner;

  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    const message = passwordAuthConfigured()
      ? "يلزم تسجيل الدخول باسم المستخدم وكلمة المرور"
      : "يلزم تسجيل الدخول عبر Cursor مع ضبط APP_OWNER_SUB أو APP_OWNER_USER_ID، أو ضبط ADMIN_USER / ADMIN_PASSWORD_HASH";
    return NextResponse.json(
      { error: message },
      { status: 401, headers: privateNoStore }
    );
  }

  if (!isOwner(identity)) {
    return forbidden(
      ownerSecretsConfigured()
        ? "غير مصرح — هذه العملية للمدير فقط"
        : "غير مصرح — اضبط APP_OWNER_SUB أو APP_OWNER_USER_ID، أو ADMIN_USER / ADMIN_PASSWORD_HASH"
    );
  }

  return identity;
}

/**
 * Mutations + paid AI: password session, team admin, or APP_OWNER_* match.
 * Does not treat every Cursor invitee as the owner.
 */
export async function requireOwner(
  request: Request
): Promise<OwnerIdentity | Response> {
  const identity = await requireOwnerIdentity(request);
  if (identity instanceof Response) return identity;

  const dbError = await readyDb();
  if (dbError) return dbError;
  return identity;
}

export function isPasswordOwner(owner: OwnerIdentity): owner is PasswordOwner {
  return owner.kind === "password";
}
