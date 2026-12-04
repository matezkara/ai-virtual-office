import { prisma } from "./prisma";
import { chatCompletion } from "./ai";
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

function xpForLevel(xp: number): number {
  if (xp >= 400) return 5;
  if (xp >= 250) return 4;
  if (xp >= 150) return 3;
  if (xp >= 60) return 2;
  return 1;
}

async function refreshAgentAvailability(agentId: string) {
  const open = await prisma.task.count({
    where: {
      assignedToId: agentId,
      status: { in: ["PENDING", "IN_PROGRESS", "AWAITING_CEO_APPROVAL"] },
    },
  });
  const agent = await prisma.agent.findUnique({ where: { id: agentId } });
  if (!agent) return;
  if (agent.status === "PENDING_APPROVAL" || agent.status === "TRAINING") return;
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
): Promise<string> {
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

  return chatCompletion(system, user);
}

/**
 * Run one assigned task: AI work product → status update → chat log → XP.
 * PENDING / IN_PROGRESS → COMPLETED (or AWAITING_CEO_APPROVAL when needsCeo).
 */
export async function executeTask(
  taskId: string,
  opts: { needsCeo?: boolean } = {}
): Promise<TaskDTO> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { assignedTo: { include: { department: true } } },
  });
  if (!task) throw new Error("المهمة غير موجودة");
  if (!task.assignedTo) throw new Error("المهمة بلا موظف مكلّف");
  if (task.status === "COMPLETED" || task.status === "REJECTED") {
    return toTaskDTO(task, { includeSecrets: true });
  }

  const agent = task.assignedTo as AgentWithDept;
  const needsCeo =
    opts.needsCeo === true ||
    task.stage === "finance" ||
    task.status === "AWAITING_CEO_APPROVAL";

  await prisma.agent.update({
    where: { id: agent.id },
    data: { status: "BUSY" },
  });
  await prisma.task.update({
    where: { id: task.id },
    data: { status: "IN_PROGRESS" },
  });
  await prisma.message.create({
    data: {
      agentId: agent.id,
      sender: "SYSTEM",
      content: `بدء تنفيذ المهمة: ${task.title}`,
    },
  });

  const deliverable = await produceDeliverable(
    agent,
    task.title,
    task.description,
    task.stage
  );

  const nextStatus = needsCeo ? "AWAITING_CEO_APPROVAL" : "COMPLETED";
  const newXp = agent.xp + (needsCeo ? 8 : 15);
  const newLevel = xpForLevel(newXp);

  const updated = await prisma.task.update({
    where: { id: task.id },
    data: {
      status: nextStatus,
      deliverable,
      approvalNote: needsCeo ? "بانتظار موافقة المدير على المخرجات" : null,
    },
    include: { assignedTo: { include: { department: true } } },
  });

  await prisma.agent.update({
    where: { id: agent.id },
    data: { xp: newXp, level: newLevel },
  });

  await prisma.message.create({
    data: {
      agentId: agent.id,
      sender: "AGENT",
      content: needsCeo
        ? `أنجزت المسودة وأرفعها لموافقة المدير:\n${deliverable}`
        : `أنجزت المهمة. المخرجات:\n${deliverable}`,
    },
  });

  await refreshAgentAvailability(agent.id);

  return toTaskDTO(
    await prisma.task.findUniqueOrThrow({
      where: { id: updated.id },
      include: { assignedTo: { include: { department: true } } },
    }),
    { includeSecrets: true }
  );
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
export async function executeOpenWork(limit = 8): Promise<TaskDTO[]> {
  const open = await prisma.task.findMany({
    where: {
      status: { in: ["PENDING", "IN_PROGRESS"] },
      assignedToId: { not: null },
      OR: [{ deliverable: null }, { deliverable: "" }],
    },
    orderBy: { createdAt: "asc" },
    take: limit,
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
