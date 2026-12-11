import { NextRequest, NextResponse } from "next/server";
import { getIdentity } from "../../../../cursor/identity";
import { cleanAiSecret, DEFAULT_AI_MODEL, isAiConfigured } from "@/lib/ai";
import {
  isOwner,
  ownerSecretsConfigured,
  privateNoStore,
  type OwnerIdentity,
} from "@/lib/auth";
import { passwordAuthConfigured } from "@/lib/password";
import { readSessionCookie, verifySessionToken } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Viewer status + AI config. Mutations need an explicit owner (password or APP_OWNER_*). */
export async function GET(request: NextRequest) {
  const session = verifySessionToken(readSessionCookie(request));
  const passwordOwner = session
    ? ({
        kind: "password" as const,
        sub: `password:${session.u}`,
        username: session.u,
        verified: true as const,
      } satisfies OwnerIdentity)
    : null;
  const identity = passwordOwner ? null : await getIdentity(request);

  let owner: OwnerIdentity | null = passwordOwner;
  if (!owner && identity?.verified) {
    owner = isOwner(identity) ? identity : null;
  }

  const canWrite = Boolean(owner);

  const body: {
    sub: string | null;
    userId: number | null;
    username: string | null;
    authMode: "password" | "cursor" | null;
    passwordAuthConfigured: boolean;
    ownerSecretsConfigured: boolean;
    aiConfigured: boolean;
    aiModel: string | null;
    writeConfigured: boolean;
    canWrite: boolean;
  } = {
    sub: owner?.sub ?? null,
    userId: null,
    username: passwordOwner?.username ?? null,
    authMode: passwordOwner
      ? "password"
      : owner
        ? "cursor"
        : null,
    passwordAuthConfigured: passwordAuthConfigured(),
    ownerSecretsConfigured: ownerSecretsConfigured(),
    aiConfigured: isAiConfigured(),
    aiModel: cleanAiSecret(process.env.AI_MODEL) || DEFAULT_AI_MODEL,
    writeConfigured: ownerSecretsConfigured(),
    canWrite,
  };

  if (owner && owner.kind !== "password") {
    if (owner.kind === "person" && owner.userId > 0) {
      body.userId = owner.userId;
    } else if (
      owner.kind === "key" &&
      "ownerUserId" in owner &&
      typeof owner.ownerUserId === "number"
    ) {
      body.userId = owner.ownerUserId;
    }
  }

  return NextResponse.json(body, { headers: privateNoStore });
}
