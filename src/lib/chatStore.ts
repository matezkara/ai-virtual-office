import type { MessageDTO } from "./types";

const PREFIX = "office_chat_v1:";

function key(agentId: string): string {
  return `${PREFIX}${agentId}`;
}

export function loadLocalChat(agentId: string): MessageDTO[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key(agentId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m) =>
        m &&
        typeof m.id === "string" &&
        typeof m.content === "string" &&
        typeof m.sender === "string"
    ) as MessageDTO[];
  } catch {
    return [];
  }
}

export function saveLocalChat(agentId: string, messages: MessageDTO[]): void {
  if (typeof window === "undefined") return;
  try {
    // Drop ephemeral system noise older than keep SYSTEM errors from this session
    const trimmed = messages.slice(-200);
    localStorage.setItem(key(agentId), JSON.stringify(trimmed));
  } catch {
    /* quota / private mode */
  }
}

/** Merge server + local by id; keep chronological order. */
export function mergeChat(
  local: MessageDTO[],
  server: MessageDTO[]
): MessageDTO[] {
  const map = new Map<string, MessageDTO>();
  for (const m of local) map.set(m.id, m);
  for (const m of server) map.set(m.id, m);
  return Array.from(map.values()).sort((a, b) =>
    a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0
  );
}
