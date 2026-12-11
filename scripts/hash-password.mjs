#!/usr/bin/env node
/**
 * Generate ADMIN_PASSWORD_HASH for Vercel / host secrets.
 *
 * Usage:
 *   node scripts/hash-password.mjs "your-password"
 *
 * Paste the printed hash into ADMIN_PASSWORD_HASH. Never commit the password.
 */
import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error("Usage: node scripts/hash-password.mjs <password-min-8-chars>");
  process.exit(1);
}

const N = 16384;
const r = 8;
const p = 1;
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64, { N, r, p });
const encoded = `scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${hash.toString("base64")}`;

console.log(encoded);
console.error("Set secrets:");
console.error("  ADMIN_USER=<username>");
console.error("  ADMIN_PASSWORD_HASH=<paste the line above>");
console.error("  SESSION_SECRET=<long random string>");
