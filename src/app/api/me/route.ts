import { NextRequest, NextResponse } from "next/server";
import { getIdentity } from "../../../../cursor/identity";
import { cleanAiSecret, DEFAULT_AI_MODEL, isAiConfigured } from "@/lib/ai";
import { privateNoStore } from "@/lib/auth";
import { passwordAuthConfigured } from "@/lib/password";
import { readSessionCookie, verifySessionToken } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Viewer status + AI config. Mutations need password session or Cursor identity. */
export async function GET(request: NextRequest) {
  const session = verifySessionToken(readSessionCookie(request));
  const identity = session ? null : await getIdentity(request);
  const canWrite = Boolean(session) || identity?.verified === true;

  const body: {
    sub: string | null;
    userId: number | null;
    username: string | null;
    authMode: "password" | "cursor" | null;
    passwordAuthConfigured: boolean;
    aiConfigured: boolean;
    aiModel: string | null;
    writeConfigured: boolean;
    canWrite: boolean;
  } = {
    sub: session ? `password:${session.u}` : null,
    userId: null,
    username: session?.u ?? null,
    authMode: session ? "password" : identity?.verified ? "cursor" : null,
    passwordAuthConfigured: passwordAuthConfigured(),
    aiConfigured: isAiConfigured(),
    aiModel: cleanAiSecret(process.env.AI_MODEL) || DEFAULT_AI_MODEL,
    writeConfigured: true,
    canWrite,
  };

  if (!session && identity?.verified) {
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
