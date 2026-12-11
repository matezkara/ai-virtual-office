import type { MessageDTO } from "./types";

const PREFIX = "office_chat_v2:";
const LEGACY_PREFIX = "office_chat_v1:";
const INDEX_KEY = "office_chat_index_v2";

function idKey(agentId: string): string {
  return `${PREFIX}id:${agentId}`;
}

function nameKey(agentName: string): string {
  return `${PREFIX}name:${agentName.trim()}`;
}

function readRaw(storageKey: string): MessageDTO[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(storageKey);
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

function writeRaw(storageKey: string, messages: MessageDTO[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(messages.slice(-200)));
  } catch {
    /* quota / private mode */
  }
}

function rememberIndex(agentId: string, agentName?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    const idx = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    if (agentName?.trim()) {
      idx[agentId] = agentName.trim();
      idx[`name:${agentName.trim()}`] = agentId;
    }
    localStorage.setItem(INDEX_KEY, JSON.stringify(idx));
  } catch {
    /* ignore */
  }
}

/** Load by stable id and/or display name (survives ephemeral SQLite reseed). */
export function loadLocalChat(
  agentId: string,
  agentName?: string | null
): MessageDTO[] {
  if (typeof window === "undefined") return [];
  const buckets = [
    readRaw(idKey(agentId)),
    readRaw(`${LEGACY_PREFIX}${agentId}`),
  ];
  if (agentName?.trim()) {
    buckets.push(readRaw(nameKey(agentName)));
  }
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    const idx = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    const mappedName = idx[agentId];
    if (mappedName) buckets.push(readRaw(nameKey(mappedName)));
  } catch {
    /* ignore */
  }
  return mergeChat([], buckets.flat());
}

export function saveLocalChat(
  agentId: string,
  messages: MessageDTO[],
  agentName?: string | null
): void {
  if (typeof window === "undefined") return;
  const trimmed = messages
    .filter((m) => m.sender !== "SYSTEM" || m.content.length < 400)
    .slice(-200);
  writeRaw(idKey(agentId), trimmed);
  // Keep legacy key so older code paths still see history.
  writeRaw(`${LEGACY_PREFIX}${agentId}`, trimmed);
  if (agentName?.trim()) {
    writeRaw(nameKey(agentName), trimmed);
  }
  rememberIndex(agentId, agentName);
}

/** Merge server + local by id; keep chronological order. */
export function mergeChat(
  local: MessageDTO[],
  server: MessageDTO[]
): MessageDTO[] {
  const map = new Map<string, MessageDTO>();
  for (const m of local) map.set(m.id, m);
  for (const m of server) map.set(m.id, m);
  // Also de-dupe near-identical CEO/AGENT pairs (tmp id vs server id).
  const list = Array.from(map.values()).sort((a, b) =>
    a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0
  );
  const out: MessageDTO[] = [];
  for (const m of list) {
    const prev = out[out.length - 1];
    if (
      prev &&
      prev.sender === m.sender &&
      prev.content === m.content &&
      Math.abs(Date.parse(prev.createdAt) - Date.parse(m.createdAt)) < 15_000
    ) {
      // Prefer non-tmp / non-local ids
      if (
        (prev.id.startsWith("tmp-") || prev.id.startsWith("local-")) &&
        !(m.id.startsWith("tmp-") || m.id.startsWith("local-"))
      ) {
        out[out.length - 1] = m;
      }
      continue;
    }
    out.push(m);
  }
  return out;
}
