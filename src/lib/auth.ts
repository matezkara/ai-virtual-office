import { NextResponse } from "next/server";
import {
  getIdentity,
  requireIdentity,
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
 * Mutations + paid AI: require password session cookie OR Cursor identity.
 * Password auth bypasses requireIdentity so the office works without Cursor sign-in.
 */
export async function requireOwner(
  request: Request
): Promise<OwnerIdentity | Response> {
  const passwordOwner = passwordOwnerFromRequest(request);
  if (passwordOwner) {
    const dbError = await readyDb();
    if (dbError) return dbError;
    return passwordOwner;
  }

  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    const message = passwordAuthConfigured()
      ? "يلزم تسجيل الدخول باسم المستخدم وكلمة المرور"
      : "يلزم تسجيل الدخول عبر Cursor، أو ضبط ADMIN_USER / ADMIN_PASSWORD_HASH للاستضافة المستقلة";
    return NextResponse.json(
      { error: message },
      { status: 401, headers: privateNoStore }
    );
  }

  const dbError = await readyDb();
  if (dbError) return dbError;

  return identity;
}

export function isPasswordOwner(owner: OwnerIdentity): owner is PasswordOwner {
  return owner.kind === "password";
}
