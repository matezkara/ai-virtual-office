export type Vec2 = { x: number; z: number };

export const CORRIDOR_X = 0;

export const ROOMS: Record<
  string,
  { label: string; x: number; z: number; w: number; d: number; color: string }
> = {
  EXEC_HR: { label: "الإدارة العامة والموارد البشرية", x: -7.5, z: -5.5, w: 7, d: 5.5, color: "#1e5a8a" },
  MARKETING: { label: "إدارة التسويق والعلاقات", x: 7.5, z: -5.5, w: 7, d: 5.5, color: "#c45c26" },
  INTEL: { label: "فريق التحليل وجمع المعلومات", x: -7.5, z: 1.5, w: 7, d: 5, color: "#2d6a4f" },
  CREATIVE: { label: "فريق التصميم والمونتاج", x: 7.5, z: 1.5, w: 7, d: 5, color: "#7b2d8e" },
  FINANCE: { label: "قسم الحسابات والمتابعة", x: -7.5, z: 8, w: 7, d: 4.5, color: "#8b6914" },
  MEETING: { label: "غرفة الاجتماعات", x: 3.5, z: 8.2, w: 5.5, d: 4.2, color: "#334155" },
  LOUNGE: { label: "غرفة استراحة", x: 8.8, z: 8.2, w: 3.2, d: 4.2, color: "#475569" },
  KITCHEN: { label: "مطبخ", x: -1.8, z: 9.2, w: 2.6, d: 2.4, color: "#64748b" },
  BATH: { label: "حمام", x: -1.8, z: 6.6, w: 2.6, d: 2, color: "#64748b" },
};

/** Desk slots keyed by agent name (seed-stable). */
export const DESKS: Record<string, Vec2> = {
  كريم: { x: -9.2, z: -6.8 },
  ليلى: { x: -7.5, z: -6.8 },
  نور: { x: -5.8, z: -6.8 },
  طارق: { x: 5.8, z: -6.8 },
  منى: { x: 7.5, z: -6.8 },
  سارة: { x: 9.2, z: -6.8 },
  "د.زياد": { x: -9.2, z: 0.2 },
  رنا: { x: -7.5, z: 0.2 },
  فهد: { x: -5.8, z: 0.2 },
  آدم: { x: 5.8, z: 0.2 },
  مريم: { x: 7.5, z: 0.2 },
  عمر: { x: 9.2, z: 0.2 },
  هشام: { x: -9.2, z: 7.2 },
  سامي: { x: -7.5, z: 7.2 },
  ندى: { x: -5.8, z: 7.2 },
};

export const LOUNGE_SPOTS: Vec2[] = [
  { x: 8.2, z: 7.5 },
  { x: 9.4, z: 7.5 },
  { x: 8.2, z: 8.8 },
  { x: 9.4, z: 8.8 },
];

export const MEETING_SEATS: Vec2[] = (() => {
  const seats: Vec2[] = [];
  const cx = 3.5;
  const cz = 8.2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    seats.push({ x: cx + Math.cos(a) * 1.55, z: cz + Math.sin(a) * 1.1 });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    seats.push({ x: cx + Math.cos(a) * 2.2, z: cz + Math.sin(a) * 1.55 });
  }
  return seats;
})();

export const RECEPTION: Vec2 = { x: 0, z: -9.2 };

/** Axis-aligned corridor path: desk → corridor → target corridor → target */
export function buildPath(from: Vec2, to: Vec2): Vec2[] {
  const path: Vec2[] = [{ ...from }];
  if (Math.abs(from.x - to.x) < 0.15 && Math.abs(from.z - to.z) < 0.15) return path;
  // exit to corridor
  if (Math.abs(from.x - CORRIDOR_X) > 0.2) {
    path.push({ x: CORRIDOR_X, z: from.z });
  }
  // travel along corridor
  if (Math.abs(from.z - to.z) > 0.2) {
    path.push({ x: CORRIDOR_X, z: to.z });
  }
  // enter target
  if (Math.abs(to.x - CORRIDOR_X) > 0.2) {
    path.push({ ...to });
  } else if (path[path.length - 1].z !== to.z || path[path.length - 1].x !== to.x) {
    path.push({ ...to });
  }
  return path;
}

export type AgentPhase = "desk" | "break" | "meeting" | "pending" | "training";

export function agentPhase(
  status: string,
  inLiveMeeting: boolean,
  nowMs: number,
  agentId: string
): AgentPhase {
  if (inLiveMeeting) return "meeting";
  if (status === "PENDING_APPROVAL") return "pending";
  if (status === "TRAINING") return "training";
  if (status === "BUSY") return "desk";
  // ACTIVE: rare breaks (~every 90s, ~12s duration), deterministic per agent
  const hash = hashId(agentId);
  const cycle = 90000;
  const offset = (hash * 7919) % cycle;
  const t = (nowMs + offset) % cycle;
  if (t < 12000) return "break";
  return "desk";
}

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h + id.charCodeAt(i) * (i + 1)) | 0;
  return Math.abs(h);
}

export function deskFor(name: string): Vec2 {
  return DESKS[name] || RECEPTION;
}

export function loungeFor(agentId: string): Vec2 {
  return LOUNGE_SPOTS[hashId(agentId) % LOUNGE_SPOTS.length];
}
