import type { LiveMeetingState } from "./types";
import { prisma } from "./prisma";

type LiveStore = {
  active: boolean;
  topic: string;
  startedAt: string | null;
  attendeeIds: string[];
  messages: LiveMeetingState["messages"];
  mode: string;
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
      mode: "live",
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

export function startLiveMeeting(
  topic: string,
  attendeeIds: string[],
  mode = "live"
): LiveMeetingState {
  const s = store();
  s.active = true;
  s.topic = topic;
  s.mode = mode;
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

export async function persistTranscript(snapshot: LiveMeetingState | null, mode?: string) {
  if (!snapshot?.messages?.length) return;
  try {
    await prisma.meetingTranscript.create({
      data: {
        topic: snapshot.topic,
        mode: mode || "live",
        attendeeIds: JSON.stringify(snapshot.attendeeIds),
        transcript: JSON.stringify(snapshot.messages),
      },
    });
  } catch (e) {
    console.error("persistTranscript", e);
  }
}

export async function endLiveMeeting(): Promise<LiveMeetingState | null> {
  const s = store();
  const snapshot = getLiveMeeting();
  const mode = s.mode;
  s.active = false;
  s.topic = "";
  s.startedAt = null;
  s.attendeeIds = [];
  s.messages = [];
  s.mode = "live";
  await persistTranscript(snapshot, mode);
  return snapshot;
}

/** Pick specialists by topic keywords or explicit ids. */
export function matchSpecialistsByTopic(
  topic: string,
  agents: { id: string; name: string; role: string; skills: string; department?: { code: string } | null; status: string; isDepartmentHead: boolean }[]
): string[] {
  const t = topic.toLowerCase();
  const keywords: { codes: string[]; words: string[] }[] = [
    { codes: ["LEGAL"], words: ["قانون", "عقد", "امتثال", "legal"] },
    { codes: ["FINANCE"], words: ["مالية", "ميزانية", "محاسب", "تكلفة", "finance"] },
    { codes: ["MARKETING"], words: ["تسويق", "إعلان", "حملة", "marketing"] },
    { codes: ["CREATIVE"], words: ["تصميم", "مونتاج", "فيديو", "creative"] },
    { codes: ["INTEL"], words: ["تحليل", "بيانات", "بحث", "منافس"] },
    { codes: ["QUALITY"], words: ["جودة", "مراجعة", "quality"] },
    { codes: ["COMMS"], words: ["علاقات", "تواصل", "إعلام", "بيان"] },
    { codes: ["RECEPTION"], words: ["استقبال", "عميل", "واتساب", "تليجرام"] },
    { codes: ["EXEC_HR"], words: ["موارد", "توظيف", "تدريب", "هيكل"] },
  ];

  const matchedCodes = new Set<string>();
  for (const k of keywords) {
    if (k.words.some((w) => t.includes(w))) {
      k.codes.forEach((c) => matchedCodes.add(c));
    }
  }

  const active = agents.filter((a) =>
    ["ACTIVE", "BUSY", "TRAINING"].includes(a.status)
  );

  if (matchedCodes.size === 0) {
    // Default: department heads
    return active.filter((a) => a.isDepartmentHead).slice(0, 6).map((a) => a.id);
  }

  const picked = active.filter((a) => a.department && matchedCodes.has(a.department.code));
  if (picked.length === 0) {
    return active.filter((a) => a.isDepartmentHead).slice(0, 6).map((a) => a.id);
  }
  // Prefer heads + up to 2 specialists per matched dept
  const heads = picked.filter((a) => a.isDepartmentHead);
  const others = picked.filter((a) => !a.isDepartmentHead).slice(0, 4);
  return [...heads, ...others].map((a) => a.id);
}
