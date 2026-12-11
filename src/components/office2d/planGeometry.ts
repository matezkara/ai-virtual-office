/**
 * Modern open-plan campus (Matez refs: futuristic open / isometric desks / glass pods).
 * Soft zones + desk banks; wide walkways — not floating brown boxes.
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
 * Open floor zones around a wide central walkway.
 * Low glass / planter dividers (wallH ~4) keep immersion without box walls.
 */
export const PLAN_ROOMS: RoomDef[] = [
  {
    code: "RECEPTION",
    label: "الاستقبال",
    x: 0,
    z: -15.8,
    shape: "suite",
    w: 15,
    d: 5.8,
    color: "#c4a35a",
    floor: "deck",
    glass: true,
    featured: true,
    wallH: 4,
  },
  {
    code: "MEETING",
    label: "قاعة الاجتماعات",
    x: -14.8,
    z: -8.4,
    shape: "oval",
    r: 3.6,
    color: "#7a9a8a",
    floor: "wood",
    glass: true,
    wallH: 5,
  },
  {
    code: "KITCHEN",
    label: "مطبخ",
    x: -6.4,
    z: -8.6,
    shape: "utility",
    w: 4.8,
    d: 4.0,
    color: "#8a949e",
    floor: "tile",
    wallH: 3,
  },
  {
    code: "LOUNGE",
    label: "الردهة",
    x: 2.2,
    z: -8.4,
    shape: "hub",
    w: 9.8,
    d: 4.8,
    color: "#8a9a7a",
    floor: "wood",
    wallH: 3,
  },
  {
    code: "BATH",
    label: "خدمات",
    x: 11.4,
    z: -8.6,
    shape: "utility",
    w: 3.8,
    d: 3.6,
    color: "#7a8490",
    floor: "tile",
    wallH: 3,
  },
  {
    code: "EXEC_HR",
    label: "الإدارة والموارد البشرية",
    x: -15.2,
    z: 0.6,
    shape: "suite",
    w: 10.8,
    d: 8.8,
    color: "#6a8aaa",
    floor: "stone",
    glass: true,
    featured: true,
    wallH: 4,
  },
  {
    code: "MARKETING",
    label: "التسويق",
    x: -3.0,
    z: 0.6,
    shape: "suite",
    w: 10.2,
    d: 8.8,
    color: "#c48a5a",
    floor: "stone",
    glass: true,
    wallH: 4,
  },
  {
    code: "COMMS",
    label: "العلاقات والتواصل",
    x: 8.4,
    z: 0.6,
    shape: "suite",
    w: 9.2,
    d: 8.8,
    color: "#5a8aaa",
    floor: "stone",
    glass: true,
    featured: true,
    wallH: 4,
  },
  {
    code: "LEGAL",
    label: "الشؤون القانونية",
    x: 19.2,
    z: 0.6,
    shape: "suite",
    w: 9.6,
    d: 8.8,
    color: "#4a8a7a",
    floor: "stone",
    glass: true,
    featured: true,
    wallH: 4,
  },
  {
    code: "INTEL",
    label: "التحليل والمعلومات",
    x: -15.2,
    z: 12.2,
    shape: "suite",
    w: 10.8,
    d: 8.4,
    color: "#4a7a6a",
    floor: "stone",
    wallH: 4,
  },
  {
    code: "CREATIVE",
    label: "التصميم والمونتاج",
    x: -3.0,
    z: 12.2,
    shape: "suite",
    w: 10.2,
    d: 8.4,
    color: "#7a6a9a",
    floor: "stone",
    glass: true,
    wallH: 4,
  },
  {
    code: "QUALITY",
    label: "الجودة",
    x: 8.4,
    z: 12.2,
    shape: "suite",
    w: 9.2,
    d: 8.4,
    color: "#a07a4a",
    floor: "stone",
    featured: true,
    wallH: 4,
  },
  {
    code: "FINANCE",
    label: "الحسابات والمتابعة",
    x: 19.2,
    z: 12.2,
    shape: "suite",
    w: 9.6,
    d: 8.4,
    color: "#8a7a4a",
    floor: "stone",
    wallH: 4,
  },
];

export const BUILDING = {
  cx: 2.0,
  cz: -0.4,
  rx: 28.0,
  rz: 22.5,
};

export type Vec2 = { x: number; z: number };

export const HUB: Vec2 = { x: 2.2, z: -8.4 };

function ring(cx: number, cz: number, r: number, count: number, start = -Math.PI / 2): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * Math.PI * 2;
    out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }
  return out;
}

/**
 * Compact desk banks — staff sit closer so the floor reads as one team.
 * ~2.1 spacing within a bank (was ~3.4).
 */
export const PLAN_DESKS: Record<string, Vec2> = {
  دانة: { x: -2.4, z: -15.6 },
  باسم: { x: 0.0, z: -14.6 },
  ريم: { x: 2.4, z: -15.6 },
  كريم: { x: -13.2, z: -0.6 },
  ليلى: { x: -11.0, z: 0.4 },
  نور: { x: -8.8, z: -0.6 },
  طارق: { x: -4.6, z: -0.6 },
  منى: { x: -2.4, z: 0.4 },
  سارة: { x: -0.2, z: -0.6 },
  لينا: { x: 3.2, z: -0.6 },
  ماجد: { x: 5.4, z: 0.4 },
  ياسر: { x: 11.2, z: -0.6 },
  هند: { x: 13.4, z: 0.4 },
  "د.زياد": { x: -13.2, z: 8.4 },
  رنا: { x: -11.0, z: 9.4 },
  فهد: { x: -8.8, z: 8.4 },
  آدم: { x: -4.6, z: 8.4 },
  مريم: { x: -2.4, z: 9.4 },
  عمر: { x: -0.2, z: 8.4 },
  سلمى: { x: 3.2, z: 8.4 },
  زياد: { x: 5.4, z: 9.4 },
  هشام: { x: 11.0, z: 8.4 },
  سامي: { x: 13.2, z: 9.4 },
  ندى: { x: 15.4, z: 8.4 },
};

export const PLAN_LOUNGE: Vec2[] = [
  { x: -0.8, z: -9.2 },
  { x: 2.2, z: -7.4 },
  { x: 5.2, z: -9.2 },
  { x: 1.0, z: -9.8 },
  { x: 3.8, z: -7.0 },
];

export const PLAN_IDLE: Vec2[] = [
  { x: -7.0, z: -12.4 },
  { x: 7.0, z: -12.4 },
  { x: 2.2, z: 5.2 },
];

export const PLAN_MEETING_SEATS: Vec2[] = ring(-14.8, -8.4, 2.1, 10);

export const PLAN_RECEPTION_SPOT: Vec2 = { x: 0, z: -18.0 };

export const CORRIDOR_X = HUB.x;
export const CORRIDOR_Z = 5.4;

export function buildCorridorPath(from: Vec2, to: Vec2): Vec2[] {
  const path: Vec2[] = [{ ...from }];
  if (Math.abs(from.x - to.x) < 0.3 && Math.abs(from.z - to.z) < 0.3) return path;
  const midZ = CORRIDOR_Z;
  if (Math.abs(from.z - midZ) > 1.4) path.push({ x: from.x, z: midZ });
  if (Math.abs(from.x - to.x) > 1.0) path.push({ x: to.x, z: midZ });
  path.push({ ...to });
  return path;
}

export function wallLiftFor(pos: Vec2): number {
  let best = 4;
  let bestDist = Infinity;
  for (const r of PLAN_ROOMS) {
    const hw = (r.w || (r.r || 2) * 2) / 2;
    const hd = (r.d || (r.r || 2) * 2) / 2;
    const inside =
      Math.abs(pos.x - r.x) <= hw + 0.5 && Math.abs(pos.z - r.z) <= hd + 0.5;
    const d = Math.hypot(pos.x - r.x, pos.z - r.z);
    if (inside && d < bestDist) {
      bestDist = d;
      best = r.wallH || 4;
    }
  }
  return best;
}
