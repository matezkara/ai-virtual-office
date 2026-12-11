import { scryptSync, timingSafeEqual } from "node:crypto";

/** scrypt$N$r$p$saltB64$hashB64 — produced by scripts/hash-password.mjs */
const HASH_RE =
  /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([A-Za-z0-9+/=]+)\$([A-Za-z0-9+/=]+)$/;

/** Trim and strip wrapping quotes from host secret values. */
export function cleanSecret(raw: string | undefined | null): string {
  let v = (raw ?? "").trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1).trim();
  }
  return v.replace(/\r?\n/g, "");
}

function adminUser(): string {
  return cleanSecret(process.env.ADMIN_USER);
}

function adminPasswordSecret(): string {
  return cleanSecret(process.env.ADMIN_PASSWORD_HASH);
}

export function isScryptPasswordHash(encoded: string): boolean {
  return HASH_RE.test(encoded);
}

/**
 * True when login secrets are present.
 * Accepts either a scrypt hash from hash-password.mjs, or a raw password
 * stored only in the host secret (common when the secret form is filled with
 * the password itself — never commit that value).
 */
export function passwordAuthConfigured(): boolean {
  const user = adminUser();
  const secret = adminPasswordSecret();
  if (!user || !secret) return false;
  if (isScryptPasswordHash(secret)) return true;
  return secret.length >= 8;
}

export function getAdminUsername(): string | null {
  if (!passwordAuthConfigured()) return null;
  return adminUser();
}

function safeEqualString(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function verifyAdminPassword(
  username: string,
  password: string
): boolean {
  if (!passwordAuthConfigured()) return false;
  const expectedUser = adminUser();
  const encoded = adminPasswordSecret();
  if (!safeEqualString(username, expectedUser)) return false;
  if (!password || password.length < 1) return false;

  const m = HASH_RE.exec(encoded);
  if (m) {
    const N = Number(m[1]);
    const r = Number(m[2]);
    const p = Number(m[3]);
    const salt = Buffer.from(m[4], "base64");
    const expected = Buffer.from(m[5], "base64");
    let actual: Buffer;
    try {
      actual = scryptSync(password, salt, expected.length, { N, r, p });
    } catch {
      return false;
    }
    if (actual.length !== expected.length) return false;
    return timingSafeEqual(actual, expected);
  }

  // Raw password kept in ADMIN_PASSWORD_HASH host secret only.
  return safeEqualString(password, encoded);
}
