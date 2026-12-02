export type AgentStatus =
  | "PENDING_APPROVAL"
  | "TRAINING"
  | "ACTIVE"
  | "BUSY";

export type TaskStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "AWAITING_CEO_APPROVAL"
  | "COMPLETED"
  | "REJECTED";

export type MessageSender = "CEO" | "AGENT" | "SYSTEM";

export interface DepartmentDTO {
  id: string;
  name: string;
  code: string;
  color: string;
  description: string;
  managerRole: string | null;
}

export interface AgentDTO {
  id: string;
  name: string;
  role: string;
  avatar: string;
  departmentId: string;
  status: AgentStatus;
  systemPrompt: string;
  guardrails: string;
  skills: string[];
  tools: string[];
  reportsTo: string | null;
  isDepartmentHead: boolean;
  gender: string | null;
  department?: DepartmentDTO;
}

export interface TaskDTO {
  id: string;
  title: string;
  description: string;
  assignedToId: string | null;
  createdBy: string;
  status: TaskStatus;
  deliverable: string | null;
  approvalNote: string | null;
  pipelineId: string | null;
  stage: string | null;
  createdAt: string;
  updatedAt: string;
  assignedTo?: AgentDTO | null;
}

export interface MessageDTO {
  id: string;
  agentId: string;
  sender: MessageSender;
  content: string;
  createdAt: string;
}

export interface OfficeKPI {
  active: number;
  busy: number;
  training: number;
  pending: number;
  tasksOpen: number;
  awaitingCeo: number;
  heads: number;
  completionRate: number;
}

export interface OfficeState {
  departments: DepartmentDTO[];
  agents: AgentDTO[];
  tasks: TaskDTO[];
  kpi: OfficeKPI;
  liveMeeting: LiveMeetingState | null;
}

export interface LiveMeetingState {
  active: boolean;
  topic: string;
  startedAt: string | null;
  attendeeIds: string[];
  messages: {
    id: string;
    sender: string;
    agentId: string | null;
    agentName: string | null;
    content: string;
    createdAt: string;
  }[];
}
