import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toReceptionDTO } from "@/lib/office";
import { createReceptionRequest } from "@/lib/reception";
import { privateNoStore, requireAuth, requireOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const identity = await requireAuth(req);
  if (identity instanceof Response) return identity;

  const rows = await prisma.receptionRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 80,
  });
  return NextResponse.json(rows.map(toReceptionDTO), { headers: privateNoStore });
}

/** Local/mock inbound + status updates (requires write token). */
export async function POST(req: NextRequest) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  try {
    const body = await req.json();
    const { action } = body;

    if (action === "create" || !action) {
      const created = await createReceptionRequest({
        channel: body.channel || "mock",
        externalId: body.externalId,
        senderName: body.senderName || "زائر",
        senderRef: body.senderRef,
        subject: body.subject || "طلب وارد",
        body: body.body || body.message || "",
      });
      return NextResponse.json(created, { status: 201, headers: privateNoStore });
    }

    if (action === "update") {
      const id = body.id as string;
      if (!id) {
        return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400, headers: privateNoStore });
      }
      const updated = await prisma.receptionRequest.update({
        where: { id },
        data: {
          status: body.status || undefined,
          notes: body.notes ?? undefined,
          assignedTo: body.assignedTo ?? undefined,
          updatedAt: new Date(),
        },
      });
      return NextResponse.json(toReceptionDTO(updated), { headers: privateNoStore });
    }

    return NextResponse.json({ error: "إجراء غير معروف" }, { status: 400, headers: privateNoStore });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "فشل طلب الاستقبال" }, { status: 500, headers: privateNoStore });
  }
}
