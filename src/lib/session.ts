import { createHmac, timingSafeEqual } from "node:crypto";
import {
  cleanSecret,
  getAdminUsername,
  passwordAuthConfigured,
} from "./password";

export const SESSION_COOKIE = "office_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 14; // 14 days

type SessionPayload = {
  u: string;
  exp: number;
};

/**
 * Session HMAC key derived from ADMIN_PASSWORD_HASH (already a host secret).
 * Optional SESSION_SECRET overrides when set (e.g. local Vercel). Never a fixed constant alone.
 */
function sessionSecret(): string | null {
  const explicit = cleanSecret(process.env.SESSION_SECRET);
  if (explicit.length >= 16) return explicit;

  const hash = cleanSecret(process.env.ADMIN_PASSWORD_HASH);
  if (!hash) return null;
  return createHmac("sha256", "ai-virtual-office-session-v1")
    .update(hash)
    .digest("hex");
}

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

export function createSessionToken(username: string): string {
  const secret = sessionSecret();
  if (!secret) {
    throw new Error("ADMIN_PASSWORD_HASH required to sign sessions");
  }
  const payload: SessionPayload = {
    u: username,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SEC,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !passwordAuthConfigured()) return null;
  const secret = sessionSecret();
  if (!secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = sign(body, secret);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!payload?.u || typeof payload.exp !== "number") return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    const admin = getAdminUsername();
    if (!admin || payload.u !== admin) return null;
    return payload;
  } catch {
    return null;
  }
}

export function readSessionCookie(request: Request): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [rawName, ...rest] = part.trim().split("=");
    if (rawName === SESSION_COOKIE) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

export function sessionCookieHeader(token: string): string {
  const secure =
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.CURSOR_APP_ID?.trim());
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${MAX_AGE_SEC}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookieHeader(): string {
  const secure =
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.CURSOR_APP_ID?.trim());
  const parts = [
    `${SESSION_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export { MAX_AGE_SEC as SESSION_MAX_AGE_SEC };
