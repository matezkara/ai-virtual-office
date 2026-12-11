import { NextResponse } from "next/server";
import { privateNoStore } from "@/lib/auth";
import { clearSessionCookieHeader } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST() {
  return NextResponse.json(
    { ok: true },
    {
      headers: {
        ...privateNoStore,
        "Set-Cookie": clearSessionCookieHeader(),
      },
    }
  );
}
