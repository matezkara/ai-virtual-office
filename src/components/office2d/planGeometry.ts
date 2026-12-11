/**
 * Spacious practical campus — Matez architectural grid.
 * Connected rectangular suites, wide corridors, desks well spaced.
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
 * Large campus (world units). Rooms sized so 2–3 staff leave walking space.
 *
 *              [======== الاستقبال ========]
 *         [اجتماع] [مطبخ] [ردهة] [خدمات]
 *         [إدارة] [تسويق] [علاقات] [قانون]
 *         [تحليل] [تصميم] [جودة] [حسابات]
 */
export const PLAN_ROOMS: RoomDef[] = [
  {
    code: "RECEPTION",
    label: "الاستقبال",
    x: 0,
    z: -16.5,
    shape: "suite",
    w: 16,
    d: 6.5,
    color: "#c4a35a",
    floor: "deck",
    glass: true,
    featured: true,
    wallH: 8,
  },
  {
    code: "MEETING",
    label: "قاعة الاجتماعات",
    x: -15.5,
    z: -8.8,
    shape: "oval",
    r: 4.0,
    color: "#5b6b78",
    floor: "wood",
    glass: true,
    wallH: 8,
  },
  {
    code: "KITCHEN",
    label: "مطبخ",
    x: -6.8,
    z: -9.0,
    shape: "utility",
    w: 5.2,
    d: 4.4,
    color: "#7a8490",
    floor: "tile",
    wallH: 6,
  },
  {
    code: "LOUNGE",
    label: "الردهة",
    x: 2.5,
    z: -8.8,
    shape: "hub",
    w: 10.5,
    d: 5.2,
    color: "#9a8060",
    floor: "wood",
    wallH: 6,
  },
  {
    code: "BATH",
    label: "خدمات",
    x: 12.2,
    z: -9.0,
    shape: "utility",
    w: 4.2,
    d: 4.0,
    color: "#6e7680",
    floor: "tile",
    wallH: 6,
  },
  // North department row — large suites
  {
    code: "EXEC_HR",
    label: "الإدارة والموارد البشرية",
    x: -15.8,
    z: 0.5,
    shape: "suite",
    w: 11.5,
    d: 9.5,
    color: "#8a6d45",
    floor: "wood",
    glass: true,
    featured: true,
    wallH: 8,
  },
  {
    code: "MARKETING",
    label: "التسويق",
    x: -3.2,
    z: 0.5,
    shape: "suite",
    w: 11.0,
    d: 9.5,
    color: "#a06a3c",
    floor: "wood",
    glass: true,
    wallH: 8,
  },
  {
    code: "COMMS",
    label: "العلاقات والتواصل",
    x: 9.0,
    z: 0.5,
    shape: "suite",
    w: 10.0,
    d: 9.5,
    color: "#3f6578",
    floor: "wood",
    glass: true,
    featured: true,
    wallH: 8,
  },
  {
    code: "LEGAL",
    label: "الشؤون القانونية",
    x: 20.5,
    z: 0.5,
    shape: "suite",
    w: 10.5,
    d: 9.5,
    color: "#3d6b5c",
    floor: "wood",
    glass: true,
    featured: true,
    wallH: 8,
  },
  // South department row
  {
    code: "INTEL",
    label: "التحليل والمعلومات",
    x: -15.8,
    z: 12.8,
    shape: "suite",
    w: 11.5,
    d: 9.0,
    color: "#4f6456",
    floor: "wood",
    wallH: 8,
  },
  {
    code: "CREATIVE",
    label: "التصميم والمونتاج",
    x: -3.2,
    z: 12.8,
    shape: "suite",
    w: 11.0,
    d: 9.0,
    color: "#6d5a7a",
    floor: "wood",
    glass: true,
    wallH: 8,
  },
  {
    code: "QUALITY",
    label: "الجودة",
    x: 9.0,
    z: 12.8,
    shape: "suite",
    w: 10.0,
    d: 9.0,
    color: "#8a5c32",
    floor: "wood",
    featured: true,
    wallH: 8,
  },
  {
    code: "FINANCE",
    label: "الحسابات والمتابعة",
    x: 20.5,
    z: 12.8,
    shape: "suite",
    w: 10.5,
    d: 9.0,
    color: "#7a6840",
    floor: "wood",
    wallH: 8,
  },
];

export const BUILDING = {
  cx: 2.2,
  cz: -0.5,
  rx: 29.5,
  rz: 24.0,
};

export type Vec2 = { x: number; z: number };

export const HUB: Vec2 = { x: 2.5, z: -8.8 };

function ring(cx: number, cz: number, r: number, count: number, start = -Math.PI / 2): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * Math.PI * 2;
    out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }
  return out;
}

/** Desks far apart inside large rooms */
export const PLAN_DESKS: Record<string, Vec2> = {
  دانة: { x: -4.5, z: -17.2 },
  باسم: { x: 0.0, z: -15.8 },
  ريم: { x: 4.5, z: -17.2 },
  كريم: { x: -19.2, z: -1.8 },
  ليلى: { x: -15.8, z: -1.8 },
  نور: { x: -12.4, z: -1.8 },
  طارق: { x: -6.6, z: -1.8 },
  منى: { x: -3.2, z: -1.8 },
  سارة: { x: 0.2, z: -1.8 },
  لينا: { x: 6.2, z: -1.6 },
  ماجد: { x: 11.0, z: -1.6 },
  ياسر: { x: 17.6, z: -1.6 },
  هند: { x: 22.6, z: -1.6 },
  "د.زياد": { x: -19.2, z: 10.6 },
  رنا: { x: -15.8, z: 10.6 },
  فهد: { x: -12.4, z: 10.6 },
  آدم: { x: -6.6, z: 10.6 },
  مريم: { x: -3.2, z: 10.6 },
  عمر: { x: 0.2, z: 10.6 },
  سلمى: { x: 6.2, z: 10.8 },
  زياد: { x: 11.0, z: 10.8 },
  هشام: { x: 17.4, z: 10.6 },
  سامي: { x: 20.5, z: 10.6 },
  ندى: { x: 23.6, z: 10.6 },
};

export const PLAN_LOUNGE: Vec2[] = [
  { x: -1.2, z: -9.6 },
  { x: 2.5, z: -7.8 },
  { x: 6.0, z: -9.6 },
  { x: 1.0, z: -10.2 },
  { x: 4.2, z: -7.4 },
];

export const PLAN_IDLE: Vec2[] = [
  { x: -8.0, z: -13.0 },
  { x: 8.0, z: -13.0 },
  { x: 2.5, z: 5.5 },
];

export const PLAN_MEETING_SEATS: Vec2[] = ring(-15.5, -8.8, 2.4, 10);

export const PLAN_RECEPTION_SPOT: Vec2 = { x: 0, z: -19.0 };

export const CORRIDOR_X = HUB.x;

export function buildCorridorPath(from: Vec2, to: Vec2): Vec2[] {
  const path: Vec2[] = [{ ...from }];
  if (Math.abs(from.x - to.x) < 0.3 && Math.abs(from.z - to.z) < 0.3) return path;

  const midZ = 5.8;
  if (Math.abs(from.z - midZ) > 1.4) {
    path.push({ x: from.x, z: midZ });
  }
  if (Math.abs(from.x - to.x) > 1.0) {
    path.push({ x: to.x, z: midZ });
  }
  path.push({ ...to });
  return path;
}

/** Wall-height lift used when placing avatars on elevated floors */
export function wallLiftFor(pos: Vec2): number {
  let best = 8;
  let bestDist = Infinity;
  for (const r of PLAN_ROOMS) {
    const hw = (r.w || (r.r || 2) * 2) / 2;
    const hd = (r.d || (r.r || 2) * 2) / 2;
    const inside =
      Math.abs(pos.x - r.x) <= hw + 0.4 && Math.abs(pos.z - r.z) <= hd + 0.4;
    const d = Math.hypot(pos.x - r.x, pos.z - r.z);
    if (inside && d < bestDist) {
      bestDist = d;
      best = r.wallH || 8;
    }
  }
  return best;
}
