import { prisma } from "./prisma";
import { chatCompletionResult, isAiFailureText } from "./ai";
import { toTaskDTO } from "./office";
import type { TaskDTO } from "./types";

type AgentWithDept = {
  id: string;
  name: string;
  role: string;
  systemPrompt: string;
  guardrails: string;
  skills: string;
  status: string;
  xp: number;
  level: number;
  department: { name: string; code: string };
};

export class TaskNotFoundError extends Error {
  constructor(message = "المهمة غير موجودة — حدّث الصفحة وأعد المحاولة") {
    super(message);
    this.name = "TaskNotFoundError";
  }
}

function xpForLevel(xp: number): number {
  if (xp >= 400) return 5;
  if (xp >= 250) return 4;
  if (xp >= 150) return 3;
  if (xp >= 60) return 2;
  return 1;
}

async function refreshAgentAvailability(agentId: string) {
  const agent = await prisma.agent.findUnique({ where: { id: agentId } });
  if (!agent) return;
  if (agent.status === "PENDING_APPROVAL" || agent.status === "TRAINING") return;
  const open = await prisma.task.count({
    where: {
      assignedToId: agentId,
      status: { in: ["PENDING", "IN_PROGRESS", "AWAITING_CEO_APPROVAL"] },
    },
  });
  await prisma.agent.update({
    where: { id: agentId },
    data: { status: open > 0 ? "BUSY" : "ACTIVE" },
  });
}

async function produceDeliverable(
  agent: AgentWithDept,
  title: string,
  description: string,
  stage: string | null
): Promise<{ ok: true; text: string } | { ok: false; text: string; error: string }> {
  const system = `${agent.systemPrompt}

الحواجز: ${agent.guardrails}
القسم: ${agent.department.name}
المهارات: ${agent.skills}
أنت تنفّذ مهمة عمل حقيقية في المكتب الافتراضي. أخرج مُنتَجاً عملياً بالعربية الفصحى المهنية (3–8 جمل أو نقاط)، وليس مجرد تأكيد استلام.`;

  const user = `نفّذ المهمة التالية وقدّم المخرجات النهائية فقط:
العنوان: ${title}
الوصف: ${description}
${stage ? `مرحلة خط الأنابيب: ${stage}` : ""}
اكتب النتيجة كمنتج عمل جاهز للمراجعة.`;

  const result = await chatCompletionResult(system, user);
  if (!result.ok || isAiFailureText(result.text)) {
    return {
      ok: false,
      text: result.text,
      error: result.ok ? "ai_failure_text" : result.error,
    };
  }
  return { ok: true, text: result.text };
}

/**
 * Run one assigned task: AI work product → status update → chat log → XP.
 * Survives ephemeral DB churn during long AI calls by recreating the task if needed.
 */
export async function executeTask(
  taskId: string,
  opts: { needsCeo?: boolean } = {}
): Promise<TaskDTO> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { assignedTo: { include: { department: true } } },
  });
  if (!task) throw new TaskNotFoundError();
  if (!task.assignedTo) throw new Error("المهمة بلا موظف مكلّف");
  if (task.status === "COMPLETED" || task.status === "REJECTED") {
    return toTaskDTO(task, { includeSecrets: true });
  }

  const agent = task.assignedTo as AgentWithDept;
  const needsCeo =
    opts.needsCeo === true ||
    task.stage === "finance" ||
    task.status === "AWAITING_CEO_APPROVAL";

  const agentAlive = await prisma.agent.findUnique({ where: { id: agent.id } });
  if (agentAlive) {
    await prisma.agent.update({
      where: { id: agent.id },
      data: { status: "BUSY" },
    });
  }

  const DEFAULT_ETA = 28;
  const startedAt = new Date();
  await prisma.task.updateMany({
    where: { id: task.id },
    data: {
      status: "IN_PROGRESS",
      startedAt,
      progressPercent: 8,
      progressLabel: "استلام المهمة…",
      etaSeconds: DEFAULT_ETA,
      completedAt: null,
    },
  });

  if (agentAlive) {
    await prisma.message.create({
      data: {
        agentId: agent.id,
        sender: "SYSTEM",
        content: `بدء تنفيذ المهمة: ${task.title}`,
      },
    });
  }

  const produced = await produceDeliverable(
    agent,
    task.title,
    task.description,
    task.stage
  );

  // After a long AI call the DB may have been reseeded — task id gone.
  const stillThere = await prisma.task.findUnique({ where: { id: task.id } });
  let finalId = task.id;

  if (!produced.ok) {
    const failNote = `تعذر إكمال المهمة عبر Gemini (${produced.error}). أعد التنفيذ أو راجع المفاتيح في الإعدادات.`;
    if (stillThere) {
      await prisma.task.update({
        where: { id: task.id },
        data: {
          status: "IN_PROGRESS",
          deliverable: null,
          approvalNote: failNote,
          progressPercent: 35,
          progressLabel: "تعذر الرد من Gemini — بانتظار إعادة المحاولة",
          completedAt: null,
        },
      });
    } else {
      const assignee = await prisma.agent.findFirst({
        where: { OR: [{ id: agent.id }, { name: agent.name }] },
      });
      if (!assignee) {
        throw new TaskNotFoundError(
          "الموظف أو المهمة اختفيا بعد إعادة تهيئة القاعدة — حدّث الصفحة وأعد التشغيل"
        );
      }
      const recreated = await prisma.task.create({
        data: {
          title: task.title,
          description: task.description,
          assignedToId: assignee.id,
          createdBy: task.createdBy,
          status: "IN_PROGRESS",
          deliverable: null,
          approvalNote: failNote,
          pipelineId: task.pipelineId,
          stage: task.stage,
          startedAt,
          completedAt: null,
          progressPercent: 35,
          progressLabel: "تعذر الرد من Gemini — بانتظار إعادة المحاولة",
          etaSeconds: DEFAULT_ETA,
        },
      });
      finalId = recreated.id;
    }

    const assigneeFail = await prisma.agent.findFirst({
      where: { OR: [{ id: agent.id }, { name: agent.name }] },
    });
    if (assigneeFail) {
      await prisma.message.create({
        data: {
          agentId: assigneeFail.id,
          sender: "SYSTEM",
          content: `لم تُنجَز المهمة «${task.title}»: ${produced.text.slice(0, 400)}`,
        },
      });
      await refreshAgentAvailability(assigneeFail.id);
    }

    const failedTask = await prisma.task.findUnique({
      where: { id: finalId },
      include: { assignedTo: { include: { department: true } } },
    });
    if (!failedTask) throw new TaskNotFoundError();
    return toTaskDTO(failedTask, { includeSecrets: true });
  }

  const deliverable = produced.text;
  const nextStatus = needsCeo ? "AWAITING_CEO_APPROVAL" : "COMPLETED";
  const newXp = agent.xp + (needsCeo ? 8 : 15);
  const newLevel = xpForLevel(newXp);
  const completedAt = new Date();

  if (stillThere) {
    await prisma.task.update({
      where: { id: task.id },
      data: {
        status: nextStatus,
        deliverable,
        approvalNote: needsCeo ? "بانتظار موافقة المدير على المخرجات" : null,
        progressPercent: 100,
        progressLabel: "اكتملت المهمة",
        completedAt,
      },
    });
  } else {
    // Ensure assignee still exists (stable seed ids help)
    const assignee = await prisma.agent.findFirst({
      where: { OR: [{ id: agent.id }, { name: agent.name }] },
    });
    if (!assignee) {
      throw new TaskNotFoundError(
        "الموظف أو المهمة اختفيا بعد إعادة تهيئة القاعدة — حدّث الصفحة وأعد التشغيل"
      );
    }
    const recreated = await prisma.task.create({
      data: {
        title: task.title,
        description: task.description,
        assignedToId: assignee.id,
        createdBy: task.createdBy,
        status: nextStatus,
        deliverable,
        approvalNote: needsCeo ? "بانتظار موافقة المدير على المخرجات" : null,
        pipelineId: task.pipelineId,
        stage: task.stage,
        startedAt,
        completedAt,
        progressPercent: 100,
        progressLabel: "اكتملت المهمة",
        etaSeconds: DEFAULT_ETA,
      },
    });
    finalId = recreated.id;
  }

  const assigneeNow = await prisma.agent.findFirst({
    where: { OR: [{ id: agent.id }, { name: agent.name }] },
  });
  if (assigneeNow) {
    await prisma.agent.update({
      where: { id: assigneeNow.id },
      data: { xp: newXp, level: newLevel },
    });
    await prisma.message.create({
      data: {
        agentId: assigneeNow.id,
        sender: "AGENT",
        content: needsCeo
          ? `أنجزت المسودة وأرفعها لموافقة المدير:\n${deliverable}`
          : `أنجزت المهمة. المخرجات:\n${deliverable}`,
      },
    });
    await refreshAgentAvailability(assigneeNow.id);
  }

  const finalTask = await prisma.task.findUnique({
    where: { id: finalId },
    include: { assignedTo: { include: { department: true } } },
  });
  if (!finalTask) throw new TaskNotFoundError();
  return toTaskDTO(finalTask, { includeSecrets: true });
}

/** Create a task on an agent and execute it immediately. */
export async function assignAndRun(input: {
  title: string;
  description: string;
  assignedToId: string;
  createdBy?: string;
  stage?: string | null;
  needsCeo?: boolean;
  pipelineId?: string | null;
}): Promise<TaskDTO> {
  const agent = await prisma.agent.findUnique({
    where: { id: input.assignedToId },
  });
  if (!agent) throw new Error("الموظف غير موجود");
  if (agent.status === "PENDING_APPROVAL") {
    throw new Error("لا يمكن تكليف موظف بانتظار الاعتماد");
  }

  const task = await prisma.task.create({
    data: {
      title: input.title,
      description: input.description,
      assignedToId: input.assignedToId,
      createdBy: input.createdBy || "CEO",
      status: "IN_PROGRESS",
      stage: input.stage ?? null,
      pipelineId: input.pipelineId ?? null,
      startedAt: new Date(),
      progressPercent: 3,
      progressLabel: "استلام المهمة…",
      etaSeconds: 28,
    },
  });

  await prisma.message.create({
    data: {
      agentId: input.assignedToId,
      sender: "SYSTEM",
      content: `كُلّفت بمهمة جديدة: ${input.title}`,
    },
  });

  return executeTask(task.id, { needsCeo: input.needsCeo });
}

/** Execute every open IN_PROGRESS / PENDING task that still needs work (no deliverable). */
export async function executeOpenWork(limit = 3): Promise<TaskDTO[]> {
  const take = Math.min(Math.max(1, Math.floor(limit) || 1), 3);
  const open = await prisma.task.findMany({
    where: {
      status: { in: ["PENDING", "IN_PROGRESS"] },
      assignedToId: { not: null },
      OR: [{ deliverable: null }, { deliverable: "" }],
    },
    orderBy: { createdAt: "asc" },
    take,
  });

  const out: TaskDTO[] = [];
  for (const t of open) {
    try {
      out.push(await executeTask(t.id));
    } catch (e) {
      console.error("executeOpenWork", t.id, e);
    }
  }
  return out;
}
