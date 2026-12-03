import { NextRequest, NextResponse } from "next/server";
import { isAiConfigured } from "@/lib/ai";
import { privateNoStore, requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Current Cursor viewer ids only — no email/name/token. */
export async function GET(request: NextRequest) {
  const identity = await requireAuth(request);
  if (identity instanceof Response) return identity;

  const body: { sub: string; userId?: number; aiConfigured: boolean } = {
    sub: identity.sub,
    aiConfigured: isAiConfigured(),
  };

  if (identity.kind === "person" && identity.userId > 0) {
    body.userId = identity.userId;
  } else if (
    identity.kind === "key" &&
    "ownerUserId" in identity &&
    typeof identity.ownerUserId === "number"
  ) {
    body.userId = identity.ownerUserId;
  }

  return NextResponse.json(body, { headers: privateNoStore });
}
