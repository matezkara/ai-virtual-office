/**
 * Architectural office plan — cohesive organic footprint with glass pods,
 * reception balcony terrace, walnut floors, and a C-shaped living hub.
 */

export type RoomShape = "circle" | "rect" | "hub" | "balcony";

export type RoomDef = {
  code: string;
  label: string;
  x: number;
  z: number;
  shape: RoomShape;
  /** circle / hub / balcony radius */
  r?: number;
  /** rect size */
  w?: number;
  d?: number;
  /** accent for glass rim / label */
  color: string;
  floor: "wood" | "tile" | "stone" | "deck";
  glassArc?: boolean;
  featured?: boolean;
};

export const FEATURED_CODES = new Set([
  "LEGAL",
  "QUALITY",
  "RECEPTION",
  "COMMS",
  "EXEC_HR",
]);

/**
 * Layout (top-down, +z = south):
 *  - West: curved reception balcony / terrace
 *  - NW glass circle: meeting
 *  - N glass circle: exec + HR
 *  - Center C-hub: lounge
 *  - NE/E/SE circles: marketing, creative, legal
 *  - S rect suites: intel, finance, quality
 *  - SW: comms + kitchen
 */
export const PLAN_ROOMS: RoomDef[] = [
  {
    code: "RECEPTION",
    label: "الاستقبال · الشرفة",
    x: -10.6,
    z: -0.2,
    shape: "balcony",
    r: 2.85,
    w: 3.6,
    d: 5.8,
    color: "#c4a35a",
    floor: "deck",
    featured: true,
  },
  {
    code: "MEETING",
    label: "قاعة الاجتماعات",
    x: -5.4,
    z: -6.5,
    shape: "circle",
    r: 2.6,
    color: "#5b6b78",
    floor: "wood",
    glassArc: true,
  },
  {
    code: "KITCHEN",
    label: "مطبخ المكتب",
    x: -6.5,
    z: -2.5,
    shape: "rect",
    w: 3.0,
    d: 2.4,
    color: "#7a8490",
    floor: "tile",
  },
  {
    code: "EXEC_HR",
    label: "الإدارة والموارد",
    x: 0.1,
    z: -7.1,
    shape: "circle",
    r: 3.2,
    color: "#8a6d45",
    floor: "wood",
    glassArc: true,
    featured: true,
  },
  {
    code: "LOUNGE",
    label: "الردهة المشتركة",
    x: -0.3,
    z: -0.15,
    shape: "hub",
    r: 4.45,
    color: "#9a8060",
    floor: "wood",
  },
  {
    code: "MARKETING",
    label: "التسويق",
    x: 6.8,
    z: -5.3,
    shape: "circle",
    r: 2.7,
    color: "#a06a3c",
    floor: "wood",
    glassArc: true,
  },
  {
    code: "CREATIVE",
    label: "التصميم والمونتاج",
    x: 7.6,
    z: 0.55,
    shape: "circle",
    r: 2.6,
    color: "#6d5a7a",
    floor: "wood",
    glassArc: true,
  },
  {
    code: "LEGAL",
    label: "الشؤون القانونية",
    x: 6.3,
    z: 5.7,
    shape: "circle",
    r: 2.5,
    color: "#3d6b5c",
    floor: "wood",
    glassArc: true,
    featured: true,
  },
  {
    code: "INTEL",
    label: "التحليل والمعلومات",
    x: -6.9,
    z: 5.5,
    shape: "rect",
    w: 4.7,
    d: 3.5,
    color: "#4f6456",
    floor: "wood",
  },
  {
    code: "FINANCE",
    label: "الحسابات والمتابعة",
    x: -1.5,
    z: 6.35,
    shape: "rect",
    w: 4.1,
    d: 3.15,
    color: "#7a6840",
    floor: "wood",
  },
  {
    code: "QUALITY",
    label: "الجودة",
    x: 2.95,
    z: 6.5,
    shape: "rect",
    w: 3.5,
    d: 3.0,
    color: "#8a5c32",
    floor: "wood",
    featured: true,
  },
  {
    code: "COMMS",
    label: "العلاقات والتواصل",
    x: -7.35,
    z: 1.85,
    shape: "rect",
    w: 3.35,
    d: 2.75,
    color: "#3f6578",
    floor: "wood",
    featured: true,
  },
  {
    code: "BATH",
    label: "خدمات",
    x: 3.7,
    z: 2.85,
    shape: "rect",
    w: 2.0,
    d: 1.75,
    color: "#6e7680",
    floor: "tile",
  },
];

/** Soft organic outer envelope. */
export const BUILDING = {
  cx: 0.1,
  cz: 0.05,
  rx: 12.6,
  rz: 10.7,
};

export type Vec2 = { x: number; z: number };

export const HUB: Vec2 = { x: -0.3, z: -0.15 };

function ring(cx: number, cz: number, r: number, count: number, start = -Math.PI / 2): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * Math.PI * 2;
    out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }
  return out;
}

export const PLAN_DESKS: Record<string, Vec2> = {
  دانة: { x: -10.8, z: -1.55 },
  باسم: { x: -10.55, z: -0.1 },
  ريم: { x: -10.8, z: 1.35 },
  كريم: { x: -1.0, z: -7.75 },
  ليلى: { x: 0.85, z: -7.9 },
  نور: { x: 0.05, z: -6.05 },
  طارق: { x: 6.0, z: -5.95 },
  منى: { x: 7.65, z: -5.95 },
  سارة: { x: 6.85, z: -4.35 },
  لينا: { x: -8.0, z: 1.45 },
  ماجد: { x: -6.75, z: 2.25 },
  ياسر: { x: 5.55, z: 5.25 },
  هند: { x: 7.1, z: 6.3 },
  "د.زياد": { x: -7.95, z: 4.9 },
  رنا: { x: -6.7, z: 5.1 },
  فهد: { x: -5.45, z: 5.95 },
  آدم: { x: 6.8, z: -0.25 },
  مريم: { x: 8.4, z: 0.45 },
  عمر: { x: 7.4, z: 1.65 },
  سلمى: { x: 2.35, z: 5.9 },
  زياد: { x: 3.55, z: 6.9 },
  هشام: { x: -2.55, z: 5.7 },
  سامي: { x: -1.35, z: 6.75 },
  ندى: { x: -0.15, z: 5.9 },
};

export const PLAN_LOUNGE: Vec2[] = [
  { x: -1.55, z: -0.85 },
  { x: 0.9, z: -1.05 },
  { x: -1.15, z: 1.05 },
  { x: 1.05, z: 0.85 },
  { x: -0.3, z: -1.85 },
];

export const PLAN_IDLE: Vec2[] = [
  { x: -10.3, z: -2.55 },
  { x: -9.4, z: 2.35 },
  { x: 2.9, z: -0.35 },
];

export const PLAN_MEETING_SEATS: Vec2[] = ring(-5.4, -6.5, 1.4, 10);

export const PLAN_RECEPTION_SPOT: Vec2 = { x: -10.6, z: -2.85 };

export const CORRIDOR_X = HUB.x;

/** Walk via the central living hub instead of a hard grid corridor. */
export function buildCorridorPath(from: Vec2, to: Vec2): Vec2[] {
  const path: Vec2[] = [{ ...from }];
  if (Math.abs(from.x - to.x) < 0.2 && Math.abs(from.z - to.z) < 0.2) return path;

  const nearHub = (p: Vec2) => Math.hypot(p.x - HUB.x, p.z - HUB.z) < 2.4;
  if (!nearHub(from)) {
    path.push({
      x: (from.x + HUB.x) / 2,
      z: (from.z + HUB.z) / 2,
    });
    path.push({ ...HUB });
  } else if (Math.hypot(from.x - HUB.x, from.z - HUB.z) > 0.35) {
    path.push({ ...HUB });
  }

  if (!nearHub(to)) {
    path.push({
      x: (to.x + HUB.x) / 2,
      z: (to.z + HUB.z) / 2,
    });
  }
  path.push({ ...to });
  return path;
}
