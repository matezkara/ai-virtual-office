import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toTaskDTO } from "@/lib/office";
import { assignAndRun, executeOpenWork, executeTask } from "@/lib/executeWork";
import { privateNoStore, requireAuth, requireOwner } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const identity = await requireAuth(request);
  if (identity instanceof Response) return identity;

  const tasks = await prisma.task.findMany({
    include: { assignedTo: { include: { department: true } } },
    orderBy: { updatedAt: "desc" },
  });
  const opts = { includeSecrets: true };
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
    const {
      title,
      description,
      assignedToId,
      createdBy,
      status,
      action,
      taskId,
      approvalNote,
      deliverable,
    } = body;

    const aiAction =
      action === "run" ||
      action === "run_open" ||
      action === "assign_and_run" ||
      (!action && assignedToId && body.run !== false);

    if (aiAction) {
      const limited = rateLimit(req, "task-ai", { limit: 12, windowMs: 60_000 });
      if (limited) return limited;
    }

    if (action === "run" && taskId) {
      const result = await executeTask(taskId);
      return NextResponse.json(result, { headers: privateNoStore });
    }

    if (action === "run_open") {
      const rawLimit = typeof body.limit === "number" ? body.limit : 5;
      const results = await executeOpenWork(Math.min(Math.max(1, rawLimit), 5));
      return NextResponse.json(
        { count: results.length, tasks: results },
        { headers: privateNoStore }
      );
    }

    if (action === "assign_and_run") {
      if (!title || !description || !assignedToId) {
        return NextResponse.json(
          { error: "العنوان والوصف والموظف مطلوبون" },
          { status: 400, headers: privateNoStore }
        );
      }
      const result = await assignAndRun({
        title,
        description,
        assignedToId,
        createdBy: createdBy || "CEO",
        needsCeo: body.needsCeo === true,
      });
      return NextResponse.json(result, { status: 201, headers: privateNoStore });
    }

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
        const open = await prisma.task.count({
          where: {
            assignedToId: updated.assignedToId,
            status: { in: ["PENDING", "IN_PROGRESS", "AWAITING_CEO_APPROVAL"] },
          },
        });
        await prisma.agent.update({
          where: { id: updated.assignedToId },
          data: { status: open > 0 ? "BUSY" : "ACTIVE" },
        });
        await prisma.message.create({
          data: {
            agentId: updated.assignedToId,
            sender: "SYSTEM",
            content: `وافق المدير على المهمة «${updated.title}».`,
          },
        });
      }
      return NextResponse.json(toTaskDTO(updated, { includeSecrets: true }), {
        headers: privateNoStore,
      });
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
      if (updated.assignedToId) {
        const open = await prisma.task.count({
          where: {
            assignedToId: updated.assignedToId,
            status: { in: ["PENDING", "IN_PROGRESS", "AWAITING_CEO_APPROVAL"] },
          },
        });
        await prisma.agent.update({
          where: { id: updated.assignedToId },
          data: { status: open > 0 ? "BUSY" : "ACTIVE" },
        });
      }
      return NextResponse.json(toTaskDTO(updated, { includeSecrets: true }), {
        headers: privateNoStore,
      });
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
      return NextResponse.json(toTaskDTO(updated, { includeSecrets: true }), {
        headers: privateNoStore,
      });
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
      return NextResponse.json(toTaskDTO(updated, { includeSecrets: true }), {
        headers: privateNoStore,
      });
    }

    if (!title || !description) {
      return NextResponse.json(
        { error: "العنوان والوصف مطلوبان" },
        { status: 400, headers: privateNoStore }
      );
    }

    // Create + optionally run immediately when assigned
    if (assignedToId && body.run !== false) {
      const result = await assignAndRun({
        title,
        description,
        assignedToId,
        createdBy: createdBy || "CEO",
        needsCeo: body.needsCeo === true,
      });
      return NextResponse.json(result, { status: 201, headers: privateNoStore });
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

    return NextResponse.json(toTaskDTO(task, { includeSecrets: true }), {
      status: 201,
      headers: privateNoStore,
    });
  } catch (e) {
    console.error(e);
    const msg = e instanceof Error ? e.message : "فشل العملية";
    return NextResponse.json({ error: msg }, { status: 500, headers: privateNoStore });
  }
}

export async function PATCH(req: NextRequest) {
  return POST(req);
}
