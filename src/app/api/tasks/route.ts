import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toTaskDTO } from "@/lib/office";
import { hasWriteAccess, privateNoStore, requireAuth, requireOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const identity = await requireAuth(request);
  if (identity instanceof Response) return identity;

  const tasks = await prisma.task.findMany({
    include: { assignedTo: { include: { department: true } } },
    orderBy: { updatedAt: "desc" },
  });
  const opts = { includeSecrets: hasWriteAccess(request) };
  return NextResponse.json(
    tasks.map((t) => toTaskDTO(t, opts)),
    { headers: privateNoStore }
  );
}

export async function POST(req: NextRequest) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  try {
    const body = await req.json();
    const { title, description, assignedToId, createdBy, status, action, taskId, approvalNote, deliverable } =
      body;

    if (action === "approve" && taskId) {
      const updated = await prisma.task.update({
        where: { id: taskId },
        data: {
          status: "COMPLETED",
          approvalNote: approvalNote || "تمت الموافقة من CEO",
        },
        include: { assignedTo: { include: { department: true } } },
      });
      if (updated.assignedToId) {
        await prisma.agent.update({
          where: { id: updated.assignedToId },
          data: { status: "ACTIVE" },
        });
      }
      return NextResponse.json(toTaskDTO(updated, { includeSecrets: true }), { headers: privateNoStore });
    }

    if (action === "reject" && taskId) {
      const updated = await prisma.task.update({
        where: { id: taskId },
        data: {
          status: "REJECTED",
          approvalNote: approvalNote || "مرفوض من CEO",
        },
        include: { assignedTo: { include: { department: true } } },
      });
      return NextResponse.json(toTaskDTO(updated, { includeSecrets: true }), { headers: privateNoStore });
    }

    if (action === "handoff" && taskId) {
      const { toAgentId } = body;
      const updated = await prisma.task.update({
        where: { id: taskId },
        data: {
          assignedToId: toAgentId,
          status: "IN_PROGRESS",
        },
        include: { assignedTo: { include: { department: true } } },
      });
      return NextResponse.json(toTaskDTO(updated, { includeSecrets: true }), { headers: privateNoStore });
    }

    if (action === "submit_for_approval" && taskId) {
      const updated = await prisma.task.update({
        where: { id: taskId },
        data: {
          status: "AWAITING_CEO_APPROVAL",
          deliverable: deliverable || undefined,
        },
        include: { assignedTo: { include: { department: true } } },
      });
      return NextResponse.json(toTaskDTO(updated, { includeSecrets: true }), { headers: privateNoStore });
    }

    if (!title || !description) {
      return NextResponse.json({ error: "العنوان والوصف مطلوبان" }, { status: 400, headers: privateNoStore });
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        assignedToId: assignedToId || null,
        createdBy: createdBy || "CEO",
        status: status || "PENDING",
      },
      include: { assignedTo: { include: { department: true } } },
    });

    if (assignedToId) {
      await prisma.agent.update({
        where: { id: assignedToId },
        data: { status: "BUSY" },
      });
    }

    return NextResponse.json(toTaskDTO(task, { includeSecrets: true }), { status: 201, headers: privateNoStore });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "فشل العملية" }, { status: 500, headers: privateNoStore });
  }
}

export async function PATCH(req: NextRequest) {
  return POST(req);
}
