import { NextRequest, NextResponse } from "next/server";
import { getIdentity } from "../../../../cursor/identity";
import { cleanAiSecret, DEFAULT_AI_MODEL, isAiConfigured } from "@/lib/ai";
import { privateNoStore } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Viewer status + AI config. Mutations need verified Cursor identity (host private sign-in). */
export async function GET(request: NextRequest) {
  const identity = await getIdentity(request);

  const body: {
    sub: string | null;
    userId: number | null;
    aiConfigured: boolean;
    aiModel: string | null;
    /** No write-token; host sign-in is enough for personal private app. */
    writeConfigured: boolean;
    canWrite: boolean;
  } = {
    sub: null,
    userId: null,
    aiConfigured: isAiConfigured(),
    aiModel: cleanAiSecret(process.env.AI_MODEL) || DEFAULT_AI_MODEL,
    writeConfigured: true,
    canWrite: identity.verified === true,
  };

  if (identity.verified) {
    body.sub = identity.sub;
    if (identity.kind === "person" && identity.userId > 0) {
      body.userId = identity.userId;
    } else if (
      identity.kind === "key" &&
      "ownerUserId" in identity &&
      typeof identity.ownerUserId === "number"
    ) {
      body.userId = identity.ownerUserId;
    }
  }

  return NextResponse.json(body, { headers: privateNoStore });
}
