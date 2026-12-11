import { scryptSync, timingSafeEqual } from "node:crypto";

/** scrypt$N$r$p$saltB64$hashB64 — produced by scripts/hash-password.mjs */
const HASH_RE =
  /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([A-Za-z0-9+/=]+)\$([A-Za-z0-9+/=]+)$/;

export function passwordAuthConfigured(): boolean {
  const user = process.env.ADMIN_USER?.trim() ?? "";
  const hash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? "";
  return user.length > 0 && HASH_RE.test(hash);
}

export function getAdminUsername(): string | null {
  if (!passwordAuthConfigured()) return null;
  return process.env.ADMIN_USER!.trim();
}

export function verifyAdminPassword(
  username: string,
  password: string
): boolean {
  if (!passwordAuthConfigured()) return false;
  const expectedUser = process.env.ADMIN_USER!.trim();
  const encoded = process.env.ADMIN_PASSWORD_HASH!.trim();
  if (username !== expectedUser) return false;

  const m = HASH_RE.exec(encoded);
  if (!m) return false;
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
