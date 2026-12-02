import type { LiveMeetingState } from "./types";

type LiveStore = {
  active: boolean;
  topic: string;
  startedAt: string | null;
  attendeeIds: string[];
  messages: LiveMeetingState["messages"];
};

const globalForLive = globalThis as unknown as { __liveMeeting?: LiveStore };

function store(): LiveStore {
  if (!globalForLive.__liveMeeting) {
    globalForLive.__liveMeeting = {
      active: false,
      topic: "",
      startedAt: null,
      attendeeIds: [],
      messages: [],
    };
  }
  return globalForLive.__liveMeeting;
}

export function getLiveMeeting(): LiveMeetingState | null {
  const s = store();
  if (!s.active) return null;
  return {
    active: true,
    topic: s.topic,
    startedAt: s.startedAt,
    attendeeIds: [...s.attendeeIds],
    messages: [...s.messages],
  };
}

export function startLiveMeeting(topic: string, attendeeIds: string[]): LiveMeetingState {
  const s = store();
  s.active = true;
  s.topic = topic;
  s.startedAt = new Date().toISOString();
  s.attendeeIds = attendeeIds;
  s.messages = [
    {
      id: `sys-${Date.now()}`,
      sender: "SYSTEM",
      agentId: null,
      agentName: null,
      content: `بدأ الاجتماع المباشر: ${topic}`,
      createdAt: new Date().toISOString(),
    },
  ];
  return getLiveMeeting()!;
}

export function addLiveMessage(msg: {
  sender: string;
  agentId?: string | null;
  agentName?: string | null;
  content: string;
}): LiveMeetingState | null {
  const s = store();
  if (!s.active) return null;
  s.messages.push({
    id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sender: msg.sender,
    agentId: msg.agentId ?? null,
    agentName: msg.agentName ?? null,
    content: msg.content,
    createdAt: new Date().toISOString(),
  });
  return getLiveMeeting();
}

export function endLiveMeeting(): LiveMeetingState | null {
  const s = store();
  const snapshot = getLiveMeeting();
  s.active = false;
  s.topic = "";
  s.startedAt = null;
  s.attendeeIds = [];
  s.messages = [];
  return snapshot;
}
