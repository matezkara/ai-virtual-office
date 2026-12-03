import { ensureOfficeDb, prisma } from "./prisma";
import { getLiveMeeting } from "./liveMeeting";
import type { AgentDTO, DepartmentDTO, OfficeKPI, OfficeState, TaskDTO } from "./types";

function parseJsonArray(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function toAgentDTO(
  a: {
    id: string;
    name: string;
    role: string;
    avatar: string;
    departmentId: string;
    status: string;
    systemPrompt: string;
    guardrails: string;
    skills: string;
    tools: string;
    reportsTo: string | null;
    isDepartmentHead: boolean;
    gender: string | null;
    department?: {
      id: string;
      name: string;
      code: string;
      color: string;
      description: string;
      managerRole: string | null;
    };
  },
  opts: { includeSecrets?: boolean } = {}
): AgentDTO {
  const includeSecrets = opts.includeSecrets === true;
  return {
    id: a.id,
    name: a.name,
    role: a.role,
    avatar: a.avatar,
    departmentId: a.departmentId,
    status: a.status as AgentDTO["status"],
    // Prompts/guardrails stay server-side unless the app owner is reading.
    systemPrompt: includeSecrets ? a.systemPrompt : "",
    guardrails: includeSecrets ? a.guardrails : "",
    skills: parseJsonArray(a.skills),
    tools: parseJsonArray(a.tools),
    reportsTo: a.reportsTo,
    isDepartmentHead: a.isDepartmentHead,
    gender: a.gender,
    department: a.department
      ? {
          id: a.department.id,
          name: a.department.name,
          code: a.department.code,
          color: a.department.color,
          description: a.department.description,
          managerRole: a.department.managerRole,
        }
      : undefined,
  };
}

export function toDeptDTO(d: {
  id: string;
  name: string;
  code: string;
  color: string;
  description: string;
  managerRole: string | null;
}): DepartmentDTO {
  return {
    id: d.id,
    name: d.name,
    code: d.code,
    color: d.color,
    description: d.description,
    managerRole: d.managerRole,
  };
}

export function toTaskDTO(
  t: {
    id: string;
    title: string;
    description: string;
    assignedToId: string | null;
    createdBy: string;
    status: string;
    deliverable: string | null;
    approvalNote: string | null;
    pipelineId: string | null;
    stage: string | null;
    createdAt: Date;
    updatedAt: Date;
    assignedTo?: Parameters<typeof toAgentDTO>[0] | null;
  },
  opts: { includeSecrets?: boolean } = {}
): TaskDTO {
  const includeSecrets = opts.includeSecrets === true;
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    assignedToId: t.assignedToId,
    createdBy: t.createdBy,
    status: t.status as TaskDTO["status"],
    deliverable: includeSecrets ? t.deliverable : null,
    approvalNote: includeSecrets ? t.approvalNote : null,
    pipelineId: t.pipelineId,
    stage: t.stage,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    assignedTo: t.assignedTo ? toAgentDTO(t.assignedTo, opts) : null,
  };
}

export function computeKPI(
  agents: { status: string; isDepartmentHead: boolean }[],
  tasks: { status: string }[]
): OfficeKPI {
  const active = agents.filter((a) => a.status === "ACTIVE").length;
  const busy = agents.filter((a) => a.status === "BUSY").length;
  const training = agents.filter((a) => a.status === "TRAINING").length;
  const pending = agents.filter((a) => a.status === "PENDING_APPROVAL").length;
  const tasksOpen = tasks.filter(
    (t) => t.status === "PENDING" || t.status === "IN_PROGRESS" || t.status === "AWAITING_CEO_APPROVAL"
  ).length;
  const awaitingCeo = tasks.filter((t) => t.status === "AWAITING_CEO_APPROVAL").length;
  const heads = agents.filter((a) => a.isDepartmentHead).length;
  const done = tasks.filter((t) => t.status === "COMPLETED").length;
  const total = tasks.length || 1;
  return {
    active,
    busy,
    training,
    pending,
    tasksOpen,
    awaitingCeo,
    heads,
    completionRate: Math.round((done / total) * 100),
  };
}

export async function getOfficeState(
  opts: { includeSecrets?: boolean } = {}
): Promise<OfficeState> {
  await ensureOfficeDb();
  const [departments, agents, tasks] = await Promise.all([
    prisma.department.findMany({ orderBy: { name: "asc" } }),
    prisma.agent.findMany({ include: { department: true }, orderBy: { name: "asc" } }),
    prisma.task.findMany({
      include: { assignedTo: { include: { department: true } } },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const agentDTOs = agents.map((a) => toAgentDTO(a, opts));
  const taskDTOs = tasks.map((t) => toTaskDTO(t, opts));

  return {
    departments: departments.map(toDeptDTO),
    agents: agentDTOs,
    tasks: taskDTOs,
    kpi: computeKPI(agents, tasks),
    liveMeeting: getLiveMeeting(),
  };
}
