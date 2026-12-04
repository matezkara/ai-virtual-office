/** Client-side shared write passcode (sessionStorage). */

const STORAGE_KEY = "office_write_token";

export function getWriteToken(): string {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(STORAGE_KEY)?.trim() || "";
  } catch {
    return "";
  }
}

export function setWriteToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    const t = token.trim();
    if (t) sessionStorage.setItem(STORAGE_KEY, t);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore quota / private mode */
  }
}

/** Headers to attach on mutating / AI requests (and optional privileged reads). */
export function writeAuthHeaders(): Record<string, string> {
  const t = getWriteToken();
  return t ? { "x-office-write-token": t } : {};
}
