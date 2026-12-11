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

export type OfficeRole = "admin" | "reception" | "dept";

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
  xp: number;
  level: number;
  officeRole: OfficeRole;
  shiftStart: number;
  shiftEnd: number;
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
  /** Shared progress 0–100 across devices */
  progressPercent: number;
  progressLabel: string | null;
  etaSeconds: number | null;
  startedAt: string | null;
  completedAt: string | null;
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
  receptionOpen: number;
}

export interface ReceptionRequestDTO {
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
  createdAt: string;
  updatedAt: string;
}

export interface OfficeState {
  departments: DepartmentDTO[];
  agents: AgentDTO[];
  tasks: TaskDTO[];
  kpi: OfficeKPI;
  liveMeeting: LiveMeetingState | null;
  reception: ReceptionRequestDTO[];
  orgChart: OrgNode[];
  /** Public client contact number (from RECEPTION_PHONE secret) */
  receptionPhone: string;
  receptionPhoneConfigured: boolean;
}

export interface OrgNode {
  id: string;
  name: string;
  role: string;
  reportsTo: string | null;
  departmentCode: string | null;
  isDepartmentHead: boolean;
  level: number;
  officeRole: OfficeRole;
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
