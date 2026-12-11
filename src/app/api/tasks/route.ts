import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toTaskDTO } from "@/lib/office";
import {
  assignAndRun,
  executeOpenWork,
  executeTask,
  TaskNotFoundError,
} from "@/lib/executeWork";
import { privateNoStore, requireOwner } from "@/lib/auth";
import { AI_RATE, clampRunOpenLimit, rateLimit, rateLimitAi } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isMissingRecord(e: unknown): boolean {
  return (
    e instanceof TaskNotFoundError ||
    (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") ||
    (e instanceof Error && /Record to update not found|not found/i.test(e.message))
  );
}

export async function GET(request: NextRequest) {
  const identity = await requireOwner(request);
  if (identity instanceof Response) return identity;

  const tasks = await prisma.task.findMany({
    include: { assignedTo: { include: { department: true } } },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(
    tasks.map((t) => toTaskDTO(t, { includeSecrets: true })),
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
      const limited = rateLimitAi(
        req,
        "task-ai",
        { perMinute: AI_RATE.taskAiPerMinute, perDay: AI_RATE.taskAiPerDay },
        identity
      );
      if (limited) return limited;
    } else {
      const limited = rateLimit(
        req,
        "task-mutate",
        { limit: AI_RATE.mutatePerMinute, windowMs: 60_000 },
        identity
      );
      if (limited) return limited;
    }

    if (action === "run" && taskId) {
      const result = await executeTask(taskId);
      return NextResponse.json(result, { headers: privateNoStore });
    }

    if (action === "run_open") {
      const limit = clampRunOpenLimit(body.limit);
      const results = await executeOpenWork(limit);
      return NextResponse.json(
        { count: results.length, tasks: results, limit },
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
      const existing = await prisma.task.findUnique({ where: { id: taskId } });
      if (!existing) {
        return NextResponse.json(
          { error: "المهمة غير موجودة — حدّث الصفحة" },
          { status: 404, headers: privateNoStore }
        );
      }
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
        const agent = await prisma.agent.findUnique({
          where: { id: updated.assignedToId },
        });
        if (agent) {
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
      }
      return NextResponse.json(toTaskDTO(updated, { includeSecrets: true }), {
        headers: privateNoStore,
      });
    }

    if (action === "reject" && taskId) {
      const existing = await prisma.task.findUnique({ where: { id: taskId } });
      if (!existing) {
        return NextResponse.json(
          { error: "المهمة غير موجودة — حدّث الصفحة" },
          { status: 404, headers: privateNoStore }
        );
      }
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
        const agent = await prisma.agent.findUnique({
          where: { id: updated.assignedToId },
        });
        if (agent) {
          await prisma.agent.update({
            where: { id: updated.assignedToId },
            data: { status: open > 0 ? "BUSY" : "ACTIVE" },
          });
        }
      }
      return NextResponse.json(toTaskDTO(updated, { includeSecrets: true }), {
        headers: privateNoStore,
      });
    }

    if (action === "handoff" && taskId) {
      const { toAgentId } = body;
      const existing = await prisma.task.findUnique({ where: { id: taskId } });
      if (!existing) {
        return NextResponse.json(
          { error: "المهمة غير موجودة — حدّث الصفحة" },
          { status: 404, headers: privateNoStore }
        );
      }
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
      const existing = await prisma.task.findUnique({ where: { id: taskId } });
      if (!existing) {
        return NextResponse.json(
          { error: "المهمة غير موجودة — حدّث الصفحة" },
          { status: 404, headers: privateNoStore }
        );
      }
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

    const startNow = status === "IN_PROGRESS";
    const task = await prisma.task.create({
      data: {
        title,
        description,
        assignedToId: assignedToId || null,
        createdBy: createdBy || "CEO",
        status: status || "PENDING",
        ...(startNow
          ? {
              startedAt: new Date(),
              progressPercent: 5,
              progressLabel: "استلام المهمة…",
              etaSeconds: 28,
            }
          : {}),
      },
      include: { assignedTo: { include: { department: true } } },
    });

    if (assignedToId) {
      const agent = await prisma.agent.findUnique({ where: { id: assignedToId } });
      if (agent) {
        await prisma.agent.update({
          where: { id: assignedToId },
          data: { status: "BUSY" },
        });
      }
    }

    return NextResponse.json(toTaskDTO(task, { includeSecrets: true }), {
      status: 201,
      headers: privateNoStore,
    });
  } catch (e) {
    console.error(e);
    if (isMissingRecord(e)) {
      return NextResponse.json(
        {
          error:
            e instanceof Error
              ? e.message
              : "المهمة غير موجودة — حدّث الصفحة وأعد المحاولة",
        },
        { status: 404, headers: privateNoStore }
      );
    }
    const msg = e instanceof Error ? e.message : "فشل العملية";
    return NextResponse.json({ error: msg }, { status: 500, headers: privateNoStore });
  }
}

export async function PATCH(req: NextRequest) {
  return POST(req);
}
