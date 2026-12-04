import { NextRequest, NextResponse } from "next/server";
import { getIdentity } from "../../../../cursor/identity";
import { isAiConfigured } from "@/lib/ai";
import { privateNoStore } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Viewer ids when present; anonymous → nulls. No Cursor login required. */
export async function GET(request: NextRequest) {
  const identity = await getIdentity(request);

  const body: {
    sub: string | null;
    userId: number | null;
    aiConfigured: boolean;
    aiModel: string | null;
    /** Always true — personal public app, no write token. */
    writeConfigured: boolean;
    canWrite: boolean;
  } = {
    sub: null,
    userId: null,
    aiConfigured: isAiConfigured(),
    aiModel: process.env.AI_MODEL?.trim() || null,
    writeConfigured: true,
    canWrite: true,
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
