import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toReceptionDTO } from "@/lib/office";
import { createReceptionRequest } from "@/lib/reception";
import { assignAndRun } from "@/lib/executeWork";
import { privateNoStore, requireOwner } from "@/lib/auth";
import { AI_RATE, rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  const rows = await prisma.receptionRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 80,
  });
  return NextResponse.json(rows.map(toReceptionDTO), { headers: privateNoStore });
}

/** Inbound + status updates — signed-in Cursor identity required. */
export async function POST(req: NextRequest) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  const limited = rateLimit(
    req,
    "reception",
    { limit: AI_RATE.mutatePerMinute, windowMs: 60_000 },
    identity
  );
  if (limited) return limited;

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
        execute: body.execute !== false,
      });
      return NextResponse.json(created, { status: 201, headers: privateNoStore });
    }

    if (action === "update") {
      const id = body.id as string;
      if (!id) {
        return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400, headers: privateNoStore });
      }
      const existing = await prisma.receptionRequest.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404, headers: privateNoStore });
      }

      let notes = body.notes ?? existing.notes;
      const nextStatus = body.status || existing.status;

      if (nextStatus === "IN_PROGRESS" && existing.status === "NEW") {
        const receptionist = await prisma.agent.findFirst({
          where: {
            officeRole: "reception",
            status: { in: ["ACTIVE", "BUSY"] },
          },
          orderBy: { isDepartmentHead: "desc" },
        });
        if (receptionist) {
          try {
            const task = await assignAndRun({
              title: `استقبال: ${existing.subject.slice(0, 80)}`,
              description: `متابعة طلب استقبال\nالقناة: ${existing.channel}\n${existing.body}`,
              assignedToId: receptionist.id,
              createdBy: "reception",
              stage: "reception",
            });
            notes = task.deliverable?.slice(0, 500) || notes;
          } catch (e) {
            console.error("reception follow-up", e);
          }
        }
      }

      const updated = await prisma.receptionRequest.update({
        where: { id },
        data: {
          status: nextStatus,
          notes: notes ?? undefined,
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
