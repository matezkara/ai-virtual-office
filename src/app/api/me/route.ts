import { NextRequest, NextResponse } from "next/server";
import { getIdentity } from "../../../../cursor/identity";
import { isAiConfigured } from "@/lib/ai";
import { privateNoStore } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Current Cursor viewer ids only — no email/name/token. Anonymous → nulls. */
export async function GET(request: NextRequest) {
  const identity = await getIdentity(request);

  if (!identity.verified) {
    return NextResponse.json(
      {
        sub: null,
        userId: null,
        aiConfigured: isAiConfigured(),
      },
      { headers: privateNoStore }
    );
  }

  const body: {
    sub: string;
    userId: number | null;
    aiConfigured: boolean;
  } = {
    sub: identity.sub,
    userId: null,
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
