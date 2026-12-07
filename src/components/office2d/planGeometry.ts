/**
 * Organic luxury office plan — circular pods around a C-shaped living hub,
 * inspired by a curved residential floor plan (wood floors, glass arcs).
 */

export type RoomShape = "circle" | "rect" | "hub";

export type RoomDef = {
  code: string;
  label: string;
  x: number;
  z: number;
  shape: RoomShape;
  /** circle / hub radius */
  r?: number;
  /** rect size */
  w?: number;
  d?: number;
  /** accent (walls / labels) — floors stay warm wood/tile */
  color: string;
  floor: "wood" | "tile" | "stone";
  glassArc?: boolean;
  featured?: boolean;
};

export const FEATURED_CODES = new Set(["LEGAL", "QUALITY", "RECEPTION", "COMMS", "EXEC_HR"]);

/**
 * Layout (top-down, +z = south):
 *  - Left balcony/terrace → reception entrance
 *  - Top-left glass circle → meeting
 *  - Top center circle → exec
 *  - Center C-hub → lounge / collaboration
 *  - Right circles → marketing, creative, legal
 *  - Bottom rects → intel, finance, quality/comms
 */
export const PLAN_ROOMS: RoomDef[] = [
  {
    code: "RECEPTION",
    label: "الاستقبال · الشرفة",
    x: -10.2,
    z: -0.4,
    shape: "rect",
    w: 3.4,
    d: 5.6,
    color: "#8b7355",
    floor: "stone",
    featured: true,
  },
  {
    code: "MEETING",
    label: "قاعة الاجتماعات",
    x: -5.6,
    z: -6.4,
    shape: "circle",
    r: 2.55,
    color: "#6b5b4a",
    floor: "wood",
    glassArc: true,
  },
  {
    code: "KITCHEN",
    label: "مطبخ المكتب",
    x: -6.4,
    z: -2.6,
    shape: "rect",
    w: 3.2,
    d: 2.6,
    color: "#9a8b78",
    floor: "tile",
  },
  {
    code: "EXEC_HR",
    label: "الإدارة والموارد",
    x: -0.2,
    z: -7.0,
    shape: "circle",
    r: 3.15,
    color: "#7a6548",
    floor: "wood",
    glassArc: true,
    featured: true,
  },
  {
    code: "LOUNGE",
    label: "الردهة المشتركة",
    x: -0.4,
    z: -0.2,
    shape: "hub",
    r: 4.35,
    color: "#a89070",
    floor: "wood",
  },
  {
    code: "MARKETING",
    label: "التسويق",
    x: 6.6,
    z: -5.2,
    shape: "circle",
    r: 2.65,
    color: "#8c6240",
    floor: "wood",
    glassArc: true,
  },
  {
    code: "CREATIVE",
    label: "التصميم والمونتاج",
    x: 7.4,
    z: 0.6,
    shape: "circle",
    r: 2.55,
    color: "#7d5a6d",
    floor: "wood",
    glassArc: true,
  },
  {
    code: "LEGAL",
    label: "الشؤون القانونية",
    x: 6.2,
    z: 5.6,
    shape: "circle",
    r: 2.45,
    color: "#4d6b5c",
    floor: "wood",
    glassArc: true,
    featured: true,
  },
  {
    code: "INTEL",
    label: "التحليل والمعلومات",
    x: -6.8,
    z: 5.4,
    shape: "rect",
    w: 4.6,
    d: 3.6,
    color: "#5a6b52",
    floor: "wood",
  },
  {
    code: "FINANCE",
    label: "الحسابات",
    x: -1.6,
    z: 6.2,
    shape: "rect",
    w: 4.0,
    d: 3.2,
    color: "#8a7340",
    floor: "wood",
  },
  {
    code: "QUALITY",
    label: "الجودة",
    x: 2.8,
    z: 6.4,
    shape: "rect",
    w: 3.4,
    d: 3.0,
    color: "#9a6b3a",
    floor: "wood",
    featured: true,
  },
  {
    code: "COMMS",
    label: "العلاقات والتواصل",
    x: -7.2,
    z: 1.8,
    shape: "rect",
    w: 3.4,
    d: 2.8,
    color: "#4a6d7c",
    floor: "wood",
    featured: true,
  },
  {
    code: "BATH",
    label: "خدمات",
    x: 3.6,
    z: 2.8,
    shape: "rect",
    w: 2.0,
    d: 1.8,
    color: "#9aa0a6",
    floor: "tile",
  },
];

/** Soft outer envelope (not a hard rectangle building). */
export const BUILDING = {
  cx: 0,
  cz: 0,
  rx: 12.4,
  rz: 10.6,
};

export type Vec2 = { x: number; z: number };

/** Hub center used for pathfinding through the living lounge. */
export const HUB: Vec2 = { x: -0.4, z: -0.2 };

function ring(cx: number, cz: number, r: number, count: number, start = -Math.PI / 2): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * Math.PI * 2;
    out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }
  return out;
}

/** Desk slots keyed by agent name — inside organic rooms. */
export const PLAN_DESKS: Record<string, Vec2> = {
  // Reception terrace
  دانة: { x: -10.4, z: -1.6 },
  باسم: { x: -10.2, z: -0.2 },
  ريم: { x: -10.4, z: 1.2 },
  // Exec circle
  كريم: { x: -1.1, z: -7.6 },
  ليلى: { x: 0.7, z: -7.8 },
  نور: { x: -0.2, z: -6.0 },
  // Marketing circle
  طارق: { x: 5.8, z: -5.8 },
  منى: { x: 7.4, z: -5.8 },
  سارة: { x: 6.6, z: -4.3 },
  // Comms
  لينا: { x: -7.8, z: 1.4 },
  ماجد: { x: -6.6, z: 2.2 },
  // Legal circle
  ياسر: { x: 5.5, z: 5.2 },
  هند: { x: 7.0, z: 6.2 },
  // Intel
  "د.زياد": { x: -7.8, z: 4.8 },
  رنا: { x: -6.6, z: 5.0 },
  فهد: { x: -5.4, z: 5.8 },
  // Creative circle
  آدم: { x: 6.6, z: -0.2 },
  مريم: { x: 8.2, z: 0.4 },
  عمر: { x: 7.2, z: 1.6 },
  // Quality
  سلمى: { x: 2.2, z: 5.8 },
  زياد: { x: 3.4, z: 6.8 },
  // Finance
  هشام: { x: -2.6, z: 5.6 },
  سامي: { x: -1.4, z: 6.6 },
  ندى: { x: -0.2, z: 5.8 },
};

export const PLAN_LOUNGE: Vec2[] = [
  { x: -1.6, z: -0.8 },
  { x: 0.8, z: -1.0 },
  { x: -1.2, z: 1.0 },
  { x: 1.0, z: 0.8 },
  { x: -0.4, z: -1.8 },
];

export const PLAN_IDLE: Vec2[] = [
  { x: -10.0, z: -2.4 },
  { x: -9.2, z: 2.2 },
  { x: 2.8, z: -0.4 },
];

export const PLAN_MEETING_SEATS: Vec2[] = ring(-5.6, -6.4, 1.35, 10);

export const PLAN_RECEPTION_SPOT: Vec2 = { x: -10.2, z: -2.8 };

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
