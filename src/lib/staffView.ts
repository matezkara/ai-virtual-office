import type { AgentDTO, AgentStatus, TaskDTO, TaskStatus } from "./types";

export function agentStatusAr(status: AgentStatus | string): string {
  switch (status) {
    case "BUSY":
      return "مشغول";
    case "ACTIVE":
      return "متاح";
    case "TRAINING":
      return "تدريب";
    case "PENDING_APPROVAL":
      return "بانتظار الاعتماد";
    default:
      return String(status);
  }
}

export function taskStatusAr(status: TaskStatus | string): string {
  switch (status) {
    case "PENDING":
      return "معلّقة";
    case "IN_PROGRESS":
      return "قيد التنفيذ";
    case "AWAITING_CEO_APPROVAL":
      return "بانتظار المدير";
    case "COMPLETED":
      return "مكتملة";
    case "REJECTED":
      return "مرفوضة";
    default:
      return String(status);
  }
}

export function isOpenTask(t: TaskDTO): boolean {
  return (
    t.status === "PENDING" ||
    t.status === "IN_PROGRESS" ||
    t.status === "AWAITING_CEO_APPROVAL"
  );
}

/** Best open task for an agent (prefer in-progress). */
export function currentTaskFor(
  agentId: string,
  tasks: TaskDTO[]
): TaskDTO | null {
  const mine = tasks.filter((t) => t.assignedToId === agentId && isOpenTask(t));
  if (mine.length === 0) return null;
  return (
    mine.find((t) => t.status === "IN_PROGRESS") ||
    mine.find((t) => t.status === "AWAITING_CEO_APPROVAL") ||
    mine[0]
  );
}

export function openTasksSorted(tasks: TaskDTO[]): TaskDTO[] {
  const rank = (s: string) =>
    s === "IN_PROGRESS" ? 0 : s === "PENDING" ? 1 : s === "AWAITING_CEO_APPROVAL" ? 2 : 9;
  return tasks.filter(isOpenTask).sort((a, b) => rank(a.status) - rank(b.status));
}

export function workloadLabel(agent: AgentDTO, tasks: TaskDTO[]): string {
  const t = currentTaskFor(agent.id, tasks);
  if (t) return t.title;
  if (agent.status === "BUSY") return "مشغول بدون مهمة ظاهرة";
  if (agent.status === "TRAINING") return "في التدريب";
  if (agent.status === "PENDING_APPROVAL") return "بانتظار الاعتماد";
  return "لا توجد مهمة حالياً";
}
