import { ensureOfficeDb, prisma } from "./prisma";
import { getLiveMeeting } from "./liveMeeting";
import { getReceptionPhone, receptionPhoneConfigured } from "./company";
import type {
  AgentDTO,
  DepartmentDTO,
  OfficeKPI,
  OfficeRole,
  OfficeState,
  OrgNode,
  ReceptionRequestDTO,
  TaskDTO,
} from "./types";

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
    xp?: number | null;
    level?: number | null;
    officeRole?: string | null;
    shiftStart?: number | null;
    shiftEnd?: number | null;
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
    systemPrompt: includeSecrets ? a.systemPrompt : "",
    guardrails: includeSecrets ? a.guardrails : "",
    skills: parseJsonArray(a.skills),
    tools: parseJsonArray(a.tools),
    reportsTo: a.reportsTo,
    isDepartmentHead: a.isDepartmentHead,
    gender: a.gender,
    xp: a.xp ?? 0,
    level: a.level ?? 1,
    officeRole: (a.officeRole as OfficeRole) || "dept",
    shiftStart: a.shiftStart ?? 0,
    shiftEnd: a.shiftEnd ?? 24,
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
    progressPercent?: number | null;
    progressLabel?: string | null;
    etaSeconds?: number | null;
    startedAt?: Date | null;
    completedAt?: Date | null;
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
    progressPercent: t.progressPercent ?? 0,
    progressLabel: t.progressLabel ?? null,
    etaSeconds: t.etaSeconds ?? null,
    startedAt: t.startedAt ? t.startedAt.toISOString() : null,
    completedAt: t.completedAt ? t.completedAt.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    assignedTo: t.assignedTo ? toAgentDTO(t.assignedTo, opts) : null,
  };
}

export function toReceptionDTO(r: {
  id: string;
  channel: string;
  externalId: string | null;
  senderName: string | null;
  senderRef: string | null;
  subject: string;
  body: string;
  status: string;
  assignedTo: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}): ReceptionRequestDTO {
  return {
    id: r.id,
    channel: r.channel,
    externalId: r.externalId,
    senderName: r.senderName,
    senderRef: r.senderRef,
    subject: r.subject,
    body: r.body,
    status: r.status,
    assignedTo: r.assignedTo,
    notes: r.notes,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export function computeKPI(
  agents: { status: string; isDepartmentHead: boolean }[],
  tasks: { status: string }[],
  receptionOpen = 0
): OfficeKPI {
  const active = agents.filter((a) => a.status === "ACTIVE").length;
  const busy = agents.filter((a) => a.status === "BUSY").length;
  const training = agents.filter((a) => a.status === "TRAINING").length;
  const pending = agents.filter((a) => a.status === "PENDING_APPROVAL").length;
  const tasksOpen = tasks.filter(
    (t) =>
      t.status === "PENDING" ||
      t.status === "IN_PROGRESS" ||
      t.status === "AWAITING_CEO_APPROVAL"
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
    receptionOpen,
  };
}

export function buildOrgChart(
  agents: {
    id: string;
    name: string;
    role: string;
    reportsTo: string | null;
    isDepartmentHead: boolean;
    level?: number | null;
    officeRole?: string | null;
    department?: { code: string } | null;
  }[]
): OrgNode[] {
  return agents
    .filter((a) => a.name)
    .map((a) => ({
      id: a.id,
      name: a.name,
      role: a.role,
      reportsTo: a.reportsTo,
      departmentCode: a.department?.code ?? null,
      isDepartmentHead: a.isDepartmentHead,
      level: a.level ?? 1,
      officeRole: (a.officeRole as OfficeRole) || "dept",
    }))
    .sort((a, b) => {
      if (a.reportsTo === "CEO" && b.reportsTo !== "CEO") return -1;
      if (b.reportsTo === "CEO" && a.reportsTo !== "CEO") return 1;
      return a.name.localeCompare(b.name, "ar");
    });
}

export async function getOfficeState(
  opts: { includeSecrets?: boolean } = {}
): Promise<OfficeState> {
  await ensureOfficeDb();
  const [departments, agents, tasks, reception] = await Promise.all([
    prisma.department.findMany({ orderBy: { name: "asc" } }),
    prisma.agent.findMany({ include: { department: true }, orderBy: { name: "asc" } }),
    prisma.task.findMany({
      include: { assignedTo: { include: { department: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.receptionRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const agentDTOs = agents.map((a) => toAgentDTO(a, opts));
  const taskDTOs = tasks.map((t) => toTaskDTO(t, opts));
  const receptionOpen = reception.filter(
    (r) => r.status === "NEW" || r.status === "IN_PROGRESS"
  ).length;

  return {
    departments: departments.map(toDeptDTO),
    agents: agentDTOs,
    tasks: taskDTOs,
    kpi: computeKPI(agents, tasks, receptionOpen),
    liveMeeting: getLiveMeeting(),
    reception: reception.map(toReceptionDTO),
    orgChart: buildOrgChart(agents),
    receptionPhone: getReceptionPhone(),
    receptionPhoneConfigured: receptionPhoneConfigured(),
  };
}
