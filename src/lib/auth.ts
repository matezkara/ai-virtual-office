import { requireIdentity } from "../../cursor/identity";

/** Verified Cursor viewer, or a 401 Response to return as-is. */
export async function requireAuth(request: Request) {
  return requireIdentity(request);
}

export const privateNoStore = {
  "Cache-Control": "private, no-store",
} as const;
