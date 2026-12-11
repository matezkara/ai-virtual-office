/**
 * Company floor layout — soft suites around a central lounge,
 * reception terrace west, meeting oval NW. World units for pathing.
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

export const PLAN_ROOMS: RoomDef[] = [
  {
    code: "RECEPTION",
    label: "الاستقبال",
    x: -10.4,
    z: -0.2,
    shape: "balcony",
    w: 3.8,
    d: 5.6,
    color: "#c4a35a",
    floor: "deck",
    glass: true,
    featured: true,
    wallH: 22,
  },
  {
    code: "MEETING",
    label: "قاعة الاجتماعات",
    x: -5.2,
    z: -6.3,
    shape: "oval",
    r: 2.7,
    color: "#5b6b78",
    floor: "wood",
    glass: true,
    wallH: 26,
  },
  {
    code: "KITCHEN",
    label: "مطبخ",
    x: -6.4,
    z: -2.4,
    shape: "utility",
    w: 2.9,
    d: 2.3,
    color: "#7a8490",
    floor: "tile",
    wallH: 18,
  },
  {
    code: "EXEC_HR",
    label: "الإدارة والموارد",
    x: 0.2,
    z: -6.9,
    shape: "suite",
    w: 6.2,
    d: 4.6,
    color: "#8a6d45",
    floor: "wood",
    glass: true,
    featured: true,
    wallH: 28,
  },
  {
    code: "LOUNGE",
    label: "الردهة",
    x: -0.2,
    z: 0.1,
    shape: "hub",
    w: 7.4,
    d: 5.8,
    color: "#9a8060",
    floor: "wood",
    wallH: 16,
  },
  {
    code: "MARKETING",
    label: "التسويق",
    x: 6.9,
    z: -5.2,
    shape: "suite",
    w: 5.0,
    d: 4.2,
    color: "#a06a3c",
    floor: "wood",
    glass: true,
    wallH: 24,
  },
  {
    code: "CREATIVE",
    label: "التصميم والمونتاج",
    x: 7.5,
    z: 0.6,
    shape: "suite",
    w: 4.8,
    d: 4.0,
    color: "#6d5a7a",
    floor: "wood",
    glass: true,
    wallH: 24,
  },
  {
    code: "LEGAL",
    label: "الشؤون القانونية",
    x: 6.4,
    z: 5.6,
    shape: "suite",
    w: 4.6,
    d: 3.8,
    color: "#3d6b5c",
    floor: "wood",
    glass: true,
    featured: true,
    wallH: 24,
  },
  {
    code: "INTEL",
    label: "التحليل والمعلومات",
    x: -6.8,
    z: 5.4,
    shape: "suite",
    w: 4.8,
    d: 3.6,
    color: "#4f6456",
    floor: "wood",
    wallH: 22,
  },
  {
    code: "FINANCE",
    label: "الحسابات والمتابعة",
    x: -1.4,
    z: 6.3,
    shape: "suite",
    w: 4.2,
    d: 3.3,
    color: "#7a6840",
    floor: "wood",
    wallH: 22,
  },
  {
    code: "QUALITY",
    label: "الجودة",
    x: 3.0,
    z: 6.4,
    shape: "suite",
    w: 3.6,
    d: 3.1,
    color: "#8a5c32",
    floor: "wood",
    featured: true,
    wallH: 22,
  },
  {
    code: "COMMS",
    label: "العلاقات والتواصل",
    x: -7.3,
    z: 1.8,
    shape: "suite",
    w: 3.5,
    d: 2.9,
    color: "#3f6578",
    floor: "wood",
    featured: true,
    wallH: 22,
  },
  {
    code: "BATH",
    label: "خدمات",
    x: 3.7,
    z: 2.8,
    shape: "utility",
    w: 2.0,
    d: 1.7,
    color: "#6e7680",
    floor: "tile",
    wallH: 16,
  },
];

export const BUILDING = {
  cx: 0.1,
  cz: 0.1,
  rx: 12.8,
  rz: 10.8,
};

export type Vec2 = { x: number; z: number };

export const HUB: Vec2 = { x: -0.2, z: 0.1 };

function ring(cx: number, cz: number, r: number, count: number, start = -Math.PI / 2): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * Math.PI * 2;
    out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }
  return out;
}

export const PLAN_DESKS: Record<string, Vec2> = {
  دانة: { x: -10.8, z: -1.85 },
  باسم: { x: -10.5, z: -0.05 },
  ريم: { x: -10.8, z: 1.75 },
  كريم: { x: -1.6, z: -7.7 },
  ليلى: { x: 1.1, z: -7.7 },
  نور: { x: -0.2, z: -5.7 },
  طارق: { x: 5.7, z: -6.1 },
  منى: { x: 7.9, z: -6.1 },
  سارة: { x: 6.8, z: -4.1 },
  لينا: { x: -8.1, z: 1.2 },
  ماجد: { x: -6.5, z: 2.4 },
  ياسر: { x: 5.4, z: 5.0 },
  هند: { x: 7.4, z: 6.3 },
  "د.زياد": { x: -8.1, z: 4.7 },
  رنا: { x: -6.5, z: 4.9 },
  فهد: { x: -5.3, z: 6.1 },
  آدم: { x: 6.5, z: -0.5 },
  مريم: { x: 8.5, z: 0.3 },
  عمر: { x: 7.2, z: 1.8 },
  سلمى: { x: 2.2, z: 5.7 },
  زياد: { x: 3.8, z: 7.0 },
  هشام: { x: -2.7, z: 5.5 },
  سامي: { x: -1.1, z: 6.9 },
  ندى: { x: 0.2, z: 5.6 },
};

export const PLAN_LOUNGE: Vec2[] = [
  { x: -2.2, z: -1.2 },
  { x: 1.6, z: -1.4 },
  { x: -2.0, z: 1.6 },
  { x: 1.8, z: 1.4 },
  { x: 0.0, z: -2.2 },
];

export const PLAN_IDLE: Vec2[] = [
  { x: -10.2, z: -2.5 },
  { x: -9.3, z: 2.3 },
  { x: 2.9, z: -0.3 },
];

export const PLAN_MEETING_SEATS: Vec2[] = ring(-5.2, -6.3, 1.45, 10);

export const PLAN_RECEPTION_SPOT: Vec2 = { x: -10.4, z: -2.7 };

export const CORRIDOR_X = HUB.x;

export function buildCorridorPath(from: Vec2, to: Vec2): Vec2[] {
  const path: Vec2[] = [{ ...from }];
  if (Math.abs(from.x - to.x) < 0.2 && Math.abs(from.z - to.z) < 0.2) return path;

  const nearHub = (p: Vec2) => Math.hypot(p.x - HUB.x, p.z - HUB.z) < 2.5;
  if (!nearHub(from)) {
    path.push({ x: (from.x + HUB.x) / 2, z: (from.z + HUB.z) / 2 });
    path.push({ ...HUB });
  } else if (Math.hypot(from.x - HUB.x, from.z - HUB.z) > 0.35) {
    path.push({ ...HUB });
  }
  if (!nearHub(to)) {
    path.push({ x: (to.x + HUB.x) / 2, z: (to.z + HUB.z) / 2 });
  }
  path.push({ ...to });
  return path;
}
