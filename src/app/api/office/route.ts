import { NextRequest, NextResponse } from "next/server";
import { getOfficeState } from "@/lib/office";
import { privateNoStore, requireOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const identity = await requireOwner(request);
  if (identity instanceof Response) return identity;

  try {
    const state = await getOfficeState({ includeSecrets: true });
    return NextResponse.json(state, { headers: privateNoStore });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "فشل تحميل حالة المكتب" }, { status: 500, headers: privateNoStore });
  }
}
