/** Shared orthographic top-down office geometry (world units). */

export type RoomDef = {
  code: string;
  label: string;
  /** center x,z and size */
  x: number;
  z: number;
  w: number;
  d: number;
  color: string;
  /** highlight new/featured departments */
  featured?: boolean;
  /** door center on room edge: 's'|'n'|'e'|'w' */
  door: "s" | "n" | "e" | "w";
};

/** Featured / must-see departments for Matez */
export const FEATURED_CODES = new Set(["LEGAL", "QUALITY", "RECEPTION", "COMMS"]);

export const PLAN_ROOMS: RoomDef[] = [
  {
    code: "RECEPTION",
    label: "الاستقبال",
    x: 0,
    z: -8.4,
    w: 6.5,
    d: 3.2,
    color: "#5b21b6",
    featured: true,
    door: "n",
  },
  {
    code: "EXEC_HR",
    label: "الإدارة والموارد البشرية",
    x: -8.4,
    z: -5.2,
    w: 5.6,
    d: 4.4,
    color: "#1e5a8a",
    door: "e",
  },
  {
    code: "MARKETING",
    label: "التسويق",
    x: -3.0,
    z: -5.2,
    w: 4.4,
    d: 4.4,
    color: "#c45c26",
    door: "s",
  },
  {
    code: "COMMS",
    label: "العلاقات والتواصل",
    x: 3.0,
    z: -5.2,
    w: 4.4,
    d: 4.4,
    color: "#0369a1",
    featured: true,
    door: "s",
  },
  {
    code: "LEGAL",
    label: "الشؤون القانونية",
    x: 8.4,
    z: -5.2,
    w: 5.4,
    d: 4.4,
    color: "#0f766e",
    featured: true,
    door: "w",
  },
  {
    code: "INTEL",
    label: "التحليل والمعلومات",
    x: -8.4,
    z: 0.6,
    w: 5.6,
    d: 4.2,
    color: "#2d6a4f",
    door: "e",
  },
  {
    code: "CREATIVE",
    label: "التصميم والمونتاج",
    x: -3.0,
    z: 0.6,
    w: 4.4,
    d: 4.2,
    color: "#7b2d8e",
    door: "s",
  },
  {
    code: "QUALITY",
    label: "الجودة",
    x: 3.0,
    z: 0.6,
    w: 4.4,
    d: 4.2,
    color: "#b45309",
    featured: true,
    door: "s",
  },
  {
    code: "FINANCE",
    label: "الحسابات والمتابعة",
    x: 8.4,
    z: 0.6,
    w: 5.4,
    d: 4.2,
    color: "#8b6914",
    door: "w",
  },
  {
    code: "MEETING",
    label: "غرفة الاجتماعات",
    x: -3.2,
    z: 6.2,
    w: 7.2,
    d: 4.0,
    color: "#334155",
    door: "n",
  },
  {
    code: "LOUNGE",
    label: "الاستراحة",
    x: 4.2,
    z: 6.2,
    w: 4.4,
    d: 4.0,
    color: "#475569",
    door: "n",
  },
  {
    code: "KITCHEN",
    label: "مطبخ",
    x: 8.8,
    z: 5.4,
    w: 2.8,
    d: 2.4,
    color: "#64748b",
    door: "w",
  },
  {
    code: "BATH",
    label: "حمام",
    x: 8.8,
    z: 7.6,
    w: 2.8,
    d: 2.0,
    color: "#64748b",
    door: "w",
  },
];

export const BUILDING = {
  x: -11.6,
  z: -10.4,
  w: 23.2,
  d: 19.0,
};

/** Main cross corridors (axis-aligned bands). */
export const CORRIDORS = {
  vertical: { x: -0.85, z: -10.4, w: 1.7, d: 19.0 },
  horizontalMid: { x: -11.6, z: -2.55, w: 23.2, d: 1.5 },
  horizontalSouth: { x: -11.6, z: 3.55, w: 23.2, d: 1.4 },
};

export type Vec2 = { x: number; z: number };

/** Desk slots keyed by agent name — inside featured + existing rooms. */
export const PLAN_DESKS: Record<string, Vec2> = {
  // Reception (front)
  دانة: { x: -1.4, z: -8.6 },
  باسم: { x: 0, z: -8.6 },
  ريم: { x: 1.4, z: -8.6 },
  // Exec
  كريم: { x: -9.8, z: -6.2 },
  ليلى: { x: -8.4, z: -6.2 },
  نور: { x: -7.0, z: -6.2 },
  // Marketing
  طارق: { x: -4.0, z: -6.2 },
  منى: { x: -3.0, z: -6.2 },
  سارة: { x: -2.0, z: -6.2 },
  // Comms
  لينا: { x: 2.0, z: -6.2 },
  ماجد: { x: 4.0, z: -6.2 },
  // Legal (featured)
  ياسر: { x: 7.2, z: -6.2 },
  هند: { x: 9.4, z: -6.2 },
  // Intel
  "د.زياد": { x: -9.8, z: -0.2 },
  رنا: { x: -8.4, z: -0.2 },
  فهد: { x: -7.0, z: -0.2 },
  // Creative
  آدم: { x: -4.0, z: -0.2 },
  مريم: { x: -3.0, z: -0.2 },
  عمر: { x: -2.0, z: -0.2 },
  // Quality (featured)
  سلمى: { x: 2.0, z: -0.2 },
  زياد: { x: 4.0, z: -0.2 },
  // Finance
  هشام: { x: 7.2, z: -0.2 },
  سامي: { x: 8.4, z: -0.2 },
  ندى: { x: 9.6, z: -0.2 },
};

export const PLAN_LOUNGE: Vec2[] = [
  { x: 3.2, z: 5.4 },
  { x: 4.6, z: 5.4 },
  { x: 3.2, z: 6.8 },
  { x: 4.6, z: 6.8 },
];

export const PLAN_IDLE: Vec2[] = [
  { x: -2.4, z: -9.6 },
  { x: 2.4, z: -9.6 },
  { x: 5.6, z: 7.4 },
];

export const PLAN_MEETING_SEATS: Vec2[] = (() => {
  const seats: Vec2[] = [];
  const cx = -3.2;
  const cz = 6.2;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    seats.push({ x: cx + Math.cos(a) * 2.0, z: cz + Math.sin(a) * 1.2 });
  }
  return seats;
})();

export const PLAN_RECEPTION_SPOT: Vec2 = { x: 0, z: -9.5 };

export const CORRIDOR_X = 0;

export function buildCorridorPath(from: Vec2, to: Vec2): Vec2[] {
  const path: Vec2[] = [{ ...from }];
  if (Math.abs(from.x - to.x) < 0.15 && Math.abs(from.z - to.z) < 0.15) return path;
  if (Math.abs(from.x - CORRIDOR_X) > 0.2) path.push({ x: CORRIDOR_X, z: from.z });
  if (Math.abs(from.z - to.z) > 0.2) path.push({ x: CORRIDOR_X, z: to.z });
  if (Math.abs(to.x - CORRIDOR_X) > 0.2) path.push({ ...to });
  else if (path[path.length - 1].z !== to.z || path[path.length - 1].x !== to.x) {
    path.push({ ...to });
  }
  return path;
}
