import { NextResponse } from "next/server";
import { getOfficeState } from "@/lib/office";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getOfficeState();
    return NextResponse.json(state);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "فشل تحميل حالة المكتب" }, { status: 500 });
  }
}
