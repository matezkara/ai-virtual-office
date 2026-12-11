import { NextRequest, NextResponse } from "next/server";
import { getIdentity } from "../../../../../cursor/identity";
import { privateNoStore } from "@/lib/auth";
import { passwordAuthConfigured } from "@/lib/password";
import { readSessionCookie, verifySessionToken } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = verifySessionToken(readSessionCookie(request));
  if (session) {
    return NextResponse.json(
      {
        authenticated: true,
        authMode: "password" as const,
        username: session.u,
        passwordAuthConfigured: true,
      },
      { headers: privateNoStore }
    );
  }

  const identity = await getIdentity(request);
  if (identity.verified) {
    return NextResponse.json(
      {
        authenticated: true,
        authMode: "cursor" as const,
        username: null,
        sub: identity.sub,
        passwordAuthConfigured: passwordAuthConfigured(),
      },
      { headers: privateNoStore }
    );
  }

  return NextResponse.json(
    {
      authenticated: false,
      authMode: null,
      username: null,
      passwordAuthConfigured: passwordAuthConfigured(),
    },
    { headers: privateNoStore }
  );
}
