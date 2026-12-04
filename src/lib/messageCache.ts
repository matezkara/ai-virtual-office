import type { MessageDTO } from "./types";

/**
 * In-process chat cache so warm serverless instances keep threads even when
 * the ephemeral SQLite file is empty or reseeds. Browser localStorage is the
 * durable client-side source of truth across reloads.
 */
const g = globalThis as unknown as {
  __officeMessageCache?: Map<string, MessageDTO[]>;
};

function store(): Map<string, MessageDTO[]> {
  if (!g.__officeMessageCache) g.__officeMessageCache = new Map();
  return g.__officeMessageCache;
}

export function cacheGetMessages(agentId: string): MessageDTO[] {
  return store().get(agentId)?.slice() || [];
}

export function cacheSetMessages(agentId: string, messages: MessageDTO[]): void {
  store().set(agentId, messages.slice(-200));
}

export function cacheAppendMessage(agentId: string, message: MessageDTO): void {
  const prev = cacheGetMessages(agentId);
  const next = [...prev.filter((m) => m.id !== message.id), message].slice(-200);
  cacheSetMessages(agentId, next);
}

export function mergeMessageLists(
  a: MessageDTO[],
  b: MessageDTO[]
): MessageDTO[] {
  const map = new Map<string, MessageDTO>();
  for (const m of a) map.set(m.id, m);
  for (const m of b) map.set(m.id, m);
  return Array.from(map.values()).sort((x, y) =>
    x.createdAt < y.createdAt ? -1 : x.createdAt > y.createdAt ? 1 : 0
  );
}
