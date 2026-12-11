/**
 * Immersive practical campus — Matez architectural grid.
 * Connected suites around a central corridor, neat desk rows.
 */

export type RoomShape = "suite" | "oval" | "hub" | "balcony" | "utility";

export type RoomDef = {
  code: string;
  label: string;
  x: number;
  z: number;
  shape: RoomShape;
  r?: number;
  w?: number;
  d?: number;
  color: string;
  floor: "wood" | "tile" | "stone" | "deck";
  glass?: boolean;
  featured?: boolean;
  wallH?: number;
};

export const FEATURED_CODES = new Set([
  "LEGAL",
  "QUALITY",
  "RECEPTION",
  "COMMS",
  "EXEC_HR",
]);

/**
 * Building grid (world units):
 *   [======== الاستقبال ========]
 *   [اجتماع] [مطبخ] [ردهة] [خدمات]
 *   —— ممر مركزي ——
 *   [إدارة] [تسويق] [علاقات] [قانون]
 *   [تحليل] [تصميم] [جودة] [حسابات]
 */
export const PLAN_ROOMS: RoomDef[] = [
  {
    code: "RECEPTION",
    label: "الاستقبال",
    x: 0,
    z: -16.2,
    shape: "suite",
    w: 16,
    d: 6.2,
    color: "#c4a35a",
    floor: "deck",
    glass: true,
    featured: true,
    wallH: 10,
  },
  {
    code: "MEETING",
    label: "قاعة الاجتماعات",
    x: -15.2,
    z: -8.6,
    shape: "oval",
    r: 3.8,
    color: "#5b6b78",
    floor: "wood",
    glass: true,
    wallH: 10,
  },
  {
    code: "KITCHEN",
    label: "مطبخ",
    x: -6.6,
    z: -8.8,
    shape: "utility",
    w: 5.0,
    d: 4.2,
    color: "#7a8490",
    floor: "tile",
    wallH: 8,
  },
  {
    code: "LOUNGE",
    label: "الردهة",
    x: 2.4,
    z: -8.6,
    shape: "hub",
    w: 10.2,
    d: 5.0,
    color: "#9a8060",
    floor: "wood",
    wallH: 8,
  },
  {
    code: "BATH",
    label: "خدمات",
    x: 11.8,
    z: -8.8,
    shape: "utility",
    w: 4.0,
    d: 3.8,
    color: "#6e7680",
    floor: "tile",
    wallH: 8,
  },
  {
    code: "EXEC_HR",
    label: "الإدارة والموارد البشرية",
    x: -15.6,
    z: 0.8,
    shape: "suite",
    w: 11.2,
    d: 9.2,
    color: "#8a6d45",
    floor: "wood",
    glass: true,
    featured: true,
    wallH: 10,
  },
  {
    code: "MARKETING",
    label: "التسويق",
    x: -3.2,
    z: 0.8,
    shape: "suite",
    w: 10.6,
    d: 9.2,
    color: "#a06a3c",
    floor: "wood",
    glass: true,
    wallH: 10,
  },
  {
    code: "COMMS",
    label: "العلاقات والتواصل",
    x: 8.6,
    z: 0.8,
    shape: "suite",
    w: 9.6,
    d: 9.2,
    color: "#3f6578",
    floor: "wood",
    glass: true,
    featured: true,
    wallH: 10,
  },
  {
    code: "LEGAL",
    label: "الشؤون القانونية",
    x: 19.8,
    z: 0.8,
    shape: "suite",
    w: 10.0,
    d: 9.2,
    color: "#3d6b5c",
    floor: "wood",
    glass: true,
    featured: true,
    wallH: 10,
  },
  {
    code: "INTEL",
    label: "التحليل والمعلومات",
    x: -15.6,
    z: 12.6,
    shape: "suite",
    w: 11.2,
    d: 8.8,
    color: "#4f6456",
    floor: "wood",
    wallH: 10,
  },
  {
    code: "CREATIVE",
    label: "التصميم والمونتاج",
    x: -3.2,
    z: 12.6,
    shape: "suite",
    w: 10.6,
    d: 8.8,
    color: "#6d5a7a",
    floor: "wood",
    glass: true,
    wallH: 10,
  },
  {
    code: "QUALITY",
    label: "الجودة",
    x: 8.6,
    z: 12.6,
    shape: "suite",
    w: 9.6,
    d: 8.8,
    color: "#8a5c32",
    floor: "wood",
    featured: true,
    wallH: 10,
  },
  {
    code: "FINANCE",
    label: "الحسابات والمتابعة",
    x: 19.8,
    z: 12.6,
    shape: "suite",
    w: 10.0,
    d: 8.8,
    color: "#7a6840",
    floor: "wood",
    wallH: 10,
  },
];

export const BUILDING = {
  cx: 2.0,
  cz: -0.6,
  rx: 28.5,
  rz: 23.2,
};

export type Vec2 = { x: number; z: number };

export const HUB: Vec2 = { x: 2.4, z: -8.6 };

function ring(cx: number, cz: number, r: number, count: number, start = -Math.PI / 2): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * Math.PI * 2;
    out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }
  return out;
}

/**
 * Neat desk rows — people sit facing their monitor (desk slightly "north" of seat).
 * Spaced ~3.2u apart so rooms don't look packed.
 */
export const PLAN_DESKS: Record<string, Vec2> = {
  // Reception — behind counter, spaced
  دانة: { x: -4.2, z: -16.6 },
  باسم: { x: 0.0, z: -15.4 },
  ريم: { x: 4.2, z: -16.6 },
  // EXEC_HR — single neat row facing corridor
  كريم: { x: -18.8, z: -1.4 },
  ليلى: { x: -15.6, z: -1.4 },
  نور: { x: -12.4, z: -1.4 },
  // MARKETING
  طارق: { x: -6.4, z: -1.4 },
  منى: { x: -3.2, z: -1.4 },
  سارة: { x: 0.0, z: -1.4 },
  // COMMS
  لينا: { x: 6.0, z: -1.2 },
  ماجد: { x: 10.4, z: -1.2 },
  // LEGAL
  ياسر: { x: 17.4, z: -1.2 },
  هند: { x: 21.6, z: -1.2 },
  // INTEL
  "د.زياد": { x: -18.8, z: 10.4 },
  رنا: { x: -15.6, z: 10.4 },
  فهد: { x: -12.4, z: 10.4 },
  // CREATIVE
  آدم: { x: -6.4, z: 10.4 },
  مريم: { x: -3.2, z: 10.4 },
  عمر: { x: 0.0, z: 10.4 },
  // QUALITY
  سلمى: { x: 6.0, z: 10.6 },
  زياد: { x: 10.4, z: 10.6 },
  // FINANCE
  هشام: { x: 17.2, z: 10.4 },
  سامي: { x: 19.8, z: 10.4 },
  ندى: { x: 22.4, z: 10.4 },
};

export const PLAN_LOUNGE: Vec2[] = [
  { x: -1.0, z: -9.4 },
  { x: 2.4, z: -7.6 },
  { x: 5.6, z: -9.4 },
  { x: 1.0, z: -10.0 },
  { x: 4.0, z: -7.2 },
];

export const PLAN_IDLE: Vec2[] = [
  { x: -7.5, z: -12.8 },
  { x: 7.5, z: -12.8 },
  { x: 2.4, z: 5.4 },
];

export const PLAN_MEETING_SEATS: Vec2[] = ring(-15.2, -8.6, 2.2, 10);

export const PLAN_RECEPTION_SPOT: Vec2 = { x: 0, z: -18.6 };

export const CORRIDOR_X = HUB.x;

/** Central walking spine between north & south office rows */
export const CORRIDOR_Z = 5.6;

export function buildCorridorPath(from: Vec2, to: Vec2): Vec2[] {
  const path: Vec2[] = [{ ...from }];
  if (Math.abs(from.x - to.x) < 0.3 && Math.abs(from.z - to.z) < 0.3) return path;

  const midZ = CORRIDOR_Z;
  if (Math.abs(from.z - midZ) > 1.4) {
    path.push({ x: from.x, z: midZ });
  }
  if (Math.abs(from.x - to.x) > 1.0) {
    path.push({ x: to.x, z: midZ });
  }
  path.push({ ...to });
  return path;
}

export function wallLiftFor(pos: Vec2): number {
  let best = 10;
  let bestDist = Infinity;
  for (const r of PLAN_ROOMS) {
    const hw = (r.w || (r.r || 2) * 2) / 2;
    const hd = (r.d || (r.r || 2) * 2) / 2;
    const inside =
      Math.abs(pos.x - r.x) <= hw + 0.4 && Math.abs(pos.z - r.z) <= hd + 0.4;
    const d = Math.hypot(pos.x - r.x, pos.z - r.z);
    if (inside && d < bestDist) {
      bestDist = d;
      best = r.wallH || 10;
    }
  }
  return best;
}
