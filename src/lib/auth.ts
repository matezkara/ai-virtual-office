import { NextResponse } from "next/server";
import {
  getIdentity,
  requireIdentity,
  type VerifiedIdentity,
} from "../../cursor/identity";
import { ensureOfficeDb } from "./prisma";

export const privateNoStore = {
  "Cache-Control": "private, no-store",
} as const;

/** Signed-in Cursor viewer, or null when the request has no verified identity. */
export type AuthViewer = VerifiedIdentity | null;

async function readyDb(): Promise<Response | null> {
  try {
    await ensureOfficeDb();
    return null;
  } catch (e) {
    console.error("ensureOfficeDb", e);
    return NextResponse.json(
      { error: "قاعدة البيانات غير جاهزة" },
      { status: 503, headers: privateNoStore }
    );
  }
}

/**
 * Reads: attach an optional Cursor viewer and ensure the DB is ready.
 * Does not reject anonymous callers — list/state endpoints stay readable.
 * Never use this for mutations or paid AI spend.
 */
export async function requireAuth(
  request: Request
): Promise<AuthViewer | Response> {
  const identity = await getIdentity(request);
  const dbError = await readyDb();
  if (dbError) return dbError;
  return identity.verified ? identity : null;
}

/**
 * Mutations + paid AI: hard-require a verified Cursor signed-in identity.
 * Uses the platform requireIdentity helper — anonymous callers always get 401.
 * No OFFICE_WRITE_TOKEN / رمز الكتابة: private host sign-in is enough.
 */
export async function requireOwner(
  request: Request
): Promise<VerifiedIdentity | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return NextResponse.json(
      {
        error:
          "يلزم تسجيل الدخول عبر Cursor لاستخدام المحادثة والتنفيذ — افتح التطبيق وأنت مسجّل الدخول",
      },
      { status: 401, headers: privateNoStore }
    );
  }

  const dbError = await readyDb();
  if (dbError) return dbError;

  return identity;
}
