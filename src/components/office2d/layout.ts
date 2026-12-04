import { motionPhase, type MotionPhase } from "@/lib/schedule";

export type Vec2 = { x: number; z: number };

export const CORRIDOR_X = 0;

export const ROOMS: Record<
  string,
  { label: string; x: number; z: number; w: number; d: number; color: string }
> = {
  EXEC_HR: { label: "الإدارة والموارد", x: -8.2, z: -6.2, w: 5.8, d: 4.2, color: "#1e5a8a" },
  MARKETING: { label: "التسويق", x: -2.6, z: -6.2, w: 4.2, d: 4.2, color: "#c45c26" },
  COMMS: { label: "العلاقات والتواصل", x: 3.2, z: -6.2, w: 4.4, d: 4.2, color: "#0369a1" },
  RECEPTION: { label: "الاستقبال", x: 8.5, z: -6.2, w: 4.2, d: 4.2, color: "#4c1d95" },
  INTEL: { label: "التحليل", x: -8.2, z: -0.6, w: 5.8, d: 4.0, color: "#2d6a4f" },
  CREATIVE: { label: "التصميم", x: -2.2, z: -0.6, w: 4.6, d: 4.0, color: "#7b2d8e" },
  LEGAL: { label: "الشؤون القانونية", x: 3.6, z: -0.6, w: 4.2, d: 4.0, color: "#0f766e" },
  QUALITY: { label: "الجودة", x: 8.5, z: -0.6, w: 4.2, d: 4.0, color: "#b45309" },
  FINANCE: { label: "الحسابات", x: -8.2, z: 5.2, w: 5.8, d: 4.0, color: "#8b6914" },
  MEETING: { label: "غرفة الاجتماعات", x: 1.2, z: 5.4, w: 5.8, d: 4.2, color: "#334155" },
  LOUNGE: { label: "استراحة", x: 7.2, z: 5.4, w: 3.6, d: 4.2, color: "#475569" },
  KITCHEN: { label: "مطبخ", x: 10.6, z: 4.4, w: 2.2, d: 2.2, color: "#64748b" },
  BATH: { label: "حمام", x: 10.6, z: 6.8, w: 2.2, d: 2.0, color: "#64748b" },
};

/** Desk slots keyed by agent name (seed-stable). */
export const DESKS: Record<string, Vec2> = {
  كريم: { x: -9.5, z: -7.0 },
  ليلى: { x: -8.2, z: -7.0 },
  نور: { x: -6.9, z: -7.0 },
  طارق: { x: -3.6, z: -7.0 },
  منى: { x: -2.6, z: -7.0 },
  سارة: { x: -1.6, z: -7.0 },
  لينا: { x: 2.2, z: -7.0 },
  ماجد: { x: 4.0, z: -7.0 },
  دانة: { x: 7.5, z: -7.0 },
  باسم: { x: 8.5, z: -7.0 },
  ريم: { x: 9.5, z: -7.0 },
  "د.زياد": { x: -9.5, z: -1.4 },
  رنا: { x: -8.2, z: -1.4 },
  فهد: { x: -6.9, z: -1.4 },
  آدم: { x: -3.4, z: -1.4 },
  مريم: { x: -2.2, z: -1.4 },
  عمر: { x: -1.0, z: -1.4 },
  ياسر: { x: 2.6, z: -1.4 },
  هند: { x: 4.4, z: -1.4 },
  سلمى: { x: 7.5, z: -1.4 },
  زياد: { x: 9.2, z: -1.4 },
  هشام: { x: -9.5, z: 4.4 },
  سامي: { x: -8.2, z: 4.4 },
  ندى: { x: -6.9, z: 4.4 },
};

export const LOUNGE_SPOTS: Vec2[] = [
  { x: 6.4, z: 4.6 },
  { x: 7.6, z: 4.6 },
  { x: 6.4, z: 6.0 },
  { x: 7.6, z: 6.0 },
  { x: 8.4, z: 5.2 },
];

/** Off-shift idle spots near reception / lounge edges */
export const IDLE_SPOTS: Vec2[] = [
  { x: 8.0, z: -8.4 },
  { x: 9.2, z: -8.4 },
  { x: 6.8, z: 7.0 },
  { x: -0.6, z: 7.2 },
];

export const MEETING_SEATS: Vec2[] = (() => {
  const seats: Vec2[] = [];
  const cx = 1.2;
  const cz = 5.4;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    seats.push({ x: cx + Math.cos(a) * 1.7, z: cz + Math.sin(a) * 1.2 });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    seats.push({ x: cx + Math.cos(a) * 2.4, z: cz + Math.sin(a) * 1.7 });
  }
  return seats;
})();

export const RECEPTION: Vec2 = { x: 8.5, z: -8.5 };

/** Axis-aligned corridor path: desk → corridor → target corridor → target */
export function buildPath(from: Vec2, to: Vec2): Vec2[] {
  const path: Vec2[] = [{ ...from }];
  if (Math.abs(from.x - to.x) < 0.15 && Math.abs(from.z - to.z) < 0.15) return path;
  if (Math.abs(from.x - CORRIDOR_X) > 0.2) {
    path.push({ x: CORRIDOR_X, z: from.z });
  }
  if (Math.abs(from.z - to.z) > 0.2) {
    path.push({ x: CORRIDOR_X, z: to.z });
  }
  if (Math.abs(to.x - CORRIDOR_X) > 0.2) {
    path.push({ ...to });
  } else if (path[path.length - 1].z !== to.z || path[path.length - 1].x !== to.x) {
    path.push({ ...to });
  }
  return path;
}

export type AgentPhase = MotionPhase;

export function agentPhase(
  status: string,
  inLiveMeeting: boolean,
  nowMs: number,
  agentId: string,
  shiftStart = 0,
  shiftEnd = 24,
  hasOpenTask = false
): AgentPhase {
  return motionPhase({
    status,
    inLiveMeeting,
    nowMs,
    agentId,
    shiftStart,
    shiftEnd,
    hasOpenTask,
  });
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

export function idleFor(agentId: string): Vec2 {
  return IDLE_SPOTS[hashId(agentId) % IDLE_SPOTS.length];
}
