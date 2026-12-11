"use client";

import type { ReactNode } from "react";
import {
  BUILDING,
  CORRIDOR_Z,
  FEATURED_CODES,
  HUB,
  PLAN_DESKS,
  PLAN_ROOMS,
  type RoomDef,
  type Vec2,
} from "./planGeometry";

export const WORLD = { minX: -25.0, maxX: 28.0, minZ: -22.0, maxZ: 19.5 };
export const SVG_W = 1600;
export const SVG_H = 1080;

export function toSvg(p: Vec2): { x: number; y: number } {
  const nx = (p.x - WORLD.minX) / (WORLD.maxX - WORLD.minX);
  const nz = (p.z - WORLD.minZ) / (WORLD.maxZ - WORLD.minZ);
  const flatX = nx * SVG_W;
  const flatY = nz * SVG_H;
  const x = flatX + (flatY - SVG_H * 0.5) * 0.04;
  const y = flatY * 0.95 + SVG_H * 0.025 + (flatX - SVG_W * 0.5) * 0.012;
  return { x, y };
}

function scaleX(w: number) {
  return (w / (WORLD.maxX - WORLD.minX)) * SVG_W * 0.96;
}
function scaleZ(d: number) {
  return (d / (WORLD.maxZ - WORLD.minZ)) * SVG_H * 0.9;
}

function floorFill(floor: RoomDef["floor"]) {
  if (floor === "tile") return "url(#tileFloor)";
  if (floor === "stone") return "url(#stoneFloor)";
  if (floor === "deck") return "url(#deckFloor)";
  return "url(#woodFloor)";
}

function suiteCorners(r: RoomDef) {
  const hw = (r.w || (r.r || 2) * 1.7) / 2;
  const hd = (r.d || (r.r || 2) * 1.5) / 2;
  return {
    tl: toSvg({ x: r.x - hw, z: r.z - hd }),
    tr: toSvg({ x: r.x + hw, z: r.z - hd }),
    br: toSvg({ x: r.x + hw, z: r.z + hd }),
    bl: toSvg({ x: r.x - hw, z: r.z + hd }),
    c: toSvg({ x: r.x, z: r.z }),
    hw,
    hd,
  };
}

function extrudedWall(
  a: { x: number; y: number },
  b: { x: number; y: number },
  h: number,
  fill: string,
  opacity = 0.94
) {
  return (
    <path
      d={`M ${a.x} ${a.y} L ${b.x} ${b.y} L ${b.x} ${b.y - h} L ${a.x} ${a.y - h} Z`}
      fill={fill}
      opacity={opacity}
      stroke="#1a2028"
      strokeWidth={0.85}
    />
  );
}

function roomLabel(x: number, y: number, label: string, featured: boolean, accent: string) {
  const w = Math.max(108, label.length * 9.5);
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - 22}
        width={w}
        height={featured ? 22 : 16}
        rx={4}
        fill="#15202b"
        opacity={0.92}
        filter="url(#softShadow)"
      />
      <text
        x={x}
        y={y - 11}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={featured ? 12 : 11}
        fontWeight={800}
        fontFamily="var(--font-display)"
      >
        {label}
      </text>
      {featured && (
        <text x={x} y={y - 2} textAnchor="middle" fill={accent} fontSize={7.5} fontWeight={700}>
          ★ قسم بارز
        </text>
      )}
    </g>
  );
}

/** Workstation: desk + monitor; person sits just south (higher z) of this */
function desksForRoom(r: RoomDef, color: string) {
  const hw = (r.w || (r.r || 2) * 2) / 2;
  const hd = (r.d || (r.r || 2) * 2) / 2;
  const nodes: ReactNode[] = [];
  for (const [name, desk] of Object.entries(PLAN_DESKS)) {
    if (Math.abs(desk.x - r.x) > hw || Math.abs(desk.z - r.z) > hd) continue;
    // Desk slab in front of the seated person (slightly north = lower z)
    const p = toSvg({ x: desk.x, z: desk.z - 0.35 });
    nodes.push(
      <g key={name}>
        <path
          d={`M ${p.x - 16} ${p.y} L ${p.x + 16} ${p.y - 2} L ${p.x + 14} ${p.y + 11} L ${p.x - 14} ${p.y + 13} Z`}
          fill="#6b5340"
          stroke="#3d3228"
          strokeWidth={1}
        />
        <path
          d={`M ${p.x - 14} ${p.y + 13} L ${p.x + 14} ${p.y + 11} L ${p.x + 14} ${p.y + 18} L ${p.x - 14} ${p.y + 20} Z`}
          fill="#4a3a2c"
        />
        <rect x={p.x - 7} y={p.y - 8} width={14} height={10} rx={1.2} fill="#0f172a" stroke="#7eb8d4" strokeWidth={1} />
        <rect x={p.x - 5} y={p.y - 6} width={10} height={6} fill="#7eb8d4" opacity={0.4} />
        <rect x={p.x - 2} y={p.y + 2} width={4} height={3} fill="#334155" />
        <ellipse cx={p.x} cy={p.y + 22} rx={7} ry={3.5} fill={color} opacity={0.2} />
      </g>
    );
  }
  return <g opacity={0.95}>{nodes}</g>;
}

function officeExtras(r: RoomDef): ReactNode {
  if (r.shape === "utility" || r.shape === "oval") return null;
  const plant1 = toSvg({ x: r.x - (r.w || 4) * 0.38, z: r.z + (r.d || 3) * 0.32 });
  const plant2 = toSvg({ x: r.x + (r.w || 4) * 0.38, z: r.z + (r.d || 3) * 0.32 });
  const cab = toSvg({ x: r.x + (r.w || 4) * 0.35, z: r.z - (r.d || 3) * 0.32 });
  return (
    <g opacity={0.9}>
      <circle cx={plant1.x} cy={plant1.y} r={9} fill="#4f7a55" />
      <rect x={plant1.x - 3} y={plant1.y + 6} width={6} height={6} fill="#8b6914" />
      <circle cx={plant2.x} cy={plant2.y} r={8} fill="#5a8a60" />
      <rect x={plant2.x - 3} y={plant2.y + 5} width={6} height={5} fill="#8b6914" />
      <rect x={cab.x - 10} y={cab.y - 4} width={20} height={14} rx={1} fill="#5a6570" stroke="#3d4450" />
      <path d={`M ${cab.x} ${cab.y - 4} V ${cab.y + 10}`} stroke="#3d4450" strokeWidth={1} />
    </g>
  );
}

function furniture(r: RoomDef): ReactNode {
  if (r.code === "MEETING") {
    const c = toSvg({ x: r.x, z: r.z });
    return (
      <g>
        <ellipse cx={c.x} cy={c.y + 4} rx={scaleX(1.7)} ry={scaleZ(1.15)} fill="#7a5a38" stroke="#4a3824" strokeWidth={2} />
        <ellipse cx={c.x} cy={c.y + 2} rx={scaleX(1.3)} ry={scaleZ(0.82)} fill="#a67c52" opacity={0.5} />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const a = (deg * Math.PI) / 180;
          const p = toSvg({
            x: r.x + Math.cos(a) * 2.35,
            z: r.z + Math.sin(a) * 1.85,
          });
          return (
            <g key={deg}>
              <ellipse cx={p.x} cy={p.y + 2} rx={8} ry={4.5} fill="#c5d0da" stroke="#7a8a98" />
              <rect x={p.x - 4.5} y={p.y - 4} width={9} height={8} rx={1.5} fill="#d9e2ea" />
            </g>
          );
        })}
      </g>
    );
  }
  if (r.code === "LOUNGE" || r.shape === "hub") {
    const sofa = toSvg({ x: r.x - 2.0, z: r.z + 0.5 });
    const table = toSvg({ x: r.x + 1.4, z: r.z - 0.4 });
    const plant = toSvg({ x: r.x + 3.6, z: r.z + 1.1 });
    return (
      <g>
        <path
          d={`M ${sofa.x - 34} ${sofa.y} L ${sofa.x + 42} ${sofa.y - 3} L ${sofa.x + 40} ${sofa.y + 12} L ${sofa.x - 32} ${sofa.y + 15} Z`}
          fill="#cfc3b0"
          stroke="#9a8a72"
        />
        <rect x={table.x - 16} y={table.y} width={32} height={14} rx={3} fill="#8b6a42" stroke="#5c4630" />
        <circle cx={plant.x} cy={plant.y} r={10} fill="#4f7a55" opacity={0.85} />
      </g>
    );
  }
  if (r.code === "RECEPTION") {
    const desk = toSvg({ x: r.x, z: r.z + 0.5 });
    return (
      <g>
        <path
          d={`M ${desk.x - 88} ${desk.y - 6} L ${desk.x + 88} ${desk.y - 10} L ${desk.x + 82} ${desk.y + 8} L ${desk.x - 82} ${desk.y + 12} Z`}
          fill="#6b5340"
          stroke="#3d3228"
        />
        <path
          d={`M ${desk.x - 82} ${desk.y + 12} L ${desk.x + 82} ${desk.y + 8} L ${desk.x + 82} ${desk.y + 18} L ${desk.x - 82} ${desk.y + 22} Z`}
          fill="#4a3a2c"
        />
        <circle cx={desk.x - 105} cy={desk.y - 14} r={11} fill="#5f8f62" />
        <circle cx={desk.x + 105} cy={desk.y - 16} r={10} fill="#4f7a55" />
        {/* Lobby rug */}
        <ellipse cx={desk.x} cy={desk.y + 36} rx={70} ry={16} fill="#8a6d45" opacity={0.25} />
      </g>
    );
  }
  if (r.code === "KITCHEN") {
    const a = toSvg({ x: r.x - 1.1, z: r.z - 0.6 });
    return (
      <g>
        <rect x={a.x} y={a.y} width={scaleX(2.8)} height={12} rx={2} fill="#e8eef2" stroke="#9aa8b4" />
        <rect x={a.x} y={a.y + 18} width={15} height={scaleZ(1.4)} rx={2} fill="#e8eef2" stroke="#9aa8b4" />
      </g>
    );
  }
  return (
    <g>
      {desksForRoom(r, r.color)}
      {officeExtras(r)}
    </g>
  );
}

function renderRoom(r: RoomDef) {
  const featured = FEATURED_CODES.has(r.code) || !!r.featured;
  const h = r.wallH || 10;
  const wall = r.glass ? "url(#glassWall)" : "#3a4450";
  const wallSide = r.glass ? "url(#glassWallSide)" : "#2a313a";
  const { tl, tr, br, bl, c } = suiteCorners(r);
  const up = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - h });
  const southMid = { x: (bl.x + br.x) / 2, y: (bl.y + br.y) / 2 };

  if (r.shape === "oval") {
    const rx = scaleX(r.r || 2.5);
    const ry = scaleZ((r.r || 2.5) * 0.82);
    return (
      <g key={r.code} filter="url(#softShadow)">
        <ellipse cx={c.x} cy={c.y + 3} rx={rx} ry={ry} fill="#1e293b" opacity={0.16} />
        <path
          d={`M ${c.x - rx} ${c.y} A ${rx} ${ry} 0 0 0 ${c.x + rx} ${c.y}
              L ${c.x + rx} ${c.y - h} A ${rx} ${ry} 0 0 1 ${c.x - rx} ${c.y - h} Z`}
          fill={wall}
          opacity={0.55}
        />
        <ellipse cx={c.x} cy={c.y - h} rx={rx} ry={ry} fill={floorFill(r.floor)} stroke={r.color} strokeWidth={3.5} />
        <g transform={`translate(0, ${-h})`}>{furniture(r)}</g>
        {roomLabel(c.x, c.y - h - ry + 4, r.label, featured, r.color)}
      </g>
    );
  }

  return (
    <g key={r.code} filter="url(#softShadow)">
      <path
        d={`M ${tl.x} ${tl.y} L ${tr.x} ${tr.y} L ${br.x} ${br.y} L ${bl.x} ${bl.y} Z`}
        fill="#0f172a"
        opacity={0.12}
        transform="translate(3, 5)"
      />
      {extrudedWall(bl, br, h, wallSide, 0.95)}
      {extrudedWall(br, tr, h, wall, r.glass ? 0.48 : 0.9)}
      {extrudedWall(tl, tr, h, wall, r.glass ? 0.4 : 0.8)}
      {extrudedWall(tl, bl, h, wallSide, 0.78)}
      {r.glass && (
        <path
          className="glass-shimmer"
          d={`M ${up(br).x} ${up(br).y} L ${up(tr).x} ${up(tr).y} L ${tr.x} ${tr.y} L ${br.x} ${br.y} Z`}
          fill="url(#glassFill)"
          opacity={0.42}
          stroke="url(#glassStroke)"
          strokeWidth={1.8}
        />
      )}
      <path
        d={`M ${up(tl).x} ${up(tl).y} L ${up(tr).x} ${up(tr).y} L ${up(br).x} ${up(br).y} L ${up(bl).x} ${up(bl).y} Z`}
        fill={floorFill(r.floor)}
        stroke={featured ? r.color : "#2a313a"}
        strokeWidth={featured ? 3.8 : 3}
      />
      {/* Door to corridor */}
      {r.shape !== "utility" && (
        <rect
          x={southMid.x - 14}
          y={southMid.y - h - 1}
          width={28}
          height={6}
          fill="#c9b8a0"
          opacity={0.95}
        />
      )}
      {r.shape !== "utility" && (
        <ellipse
          cx={c.x}
          cy={c.y - h + 2}
          rx={scaleX((r.w || 4) * 0.16)}
          ry={scaleZ((r.d || 3) * 0.1)}
          fill="#c9b496"
          opacity={0.2}
        />
      )}
      <g transform={`translate(0, ${-h})`}>{furniture(r)}</g>
      {roomLabel(c.x, Math.min(up(tl).y, up(tr).y) + 2, r.label, featured, r.color)}
    </g>
  );
}

type Props = {
  children?: ReactNode;
  showLegend?: boolean;
  className?: string;
};

export default function ArchitecturalFloor({ children, showLegend = true, className }: Props) {
  const hub = toSvg(HUB);
  const plate = {
    tl: toSvg({ x: BUILDING.cx - BUILDING.rx, z: BUILDING.cz - BUILDING.rz }),
    tr: toSvg({ x: BUILDING.cx + BUILDING.rx, z: BUILDING.cz - BUILDING.rz }),
    br: toSvg({ x: BUILDING.cx + BUILDING.rx, z: BUILDING.cz + BUILDING.rz }),
    bl: toSvg({ x: BUILDING.cx - BUILDING.rx, z: BUILDING.cz + BUILDING.rz }),
  };
  const sorted = [...PLAN_ROOMS].sort((a, b) => a.z - b.z || a.x - b.x);

  const corridorL = toSvg({ x: -22, z: CORRIDOR_Z });
  const corridorR = toSvg({ x: 25, z: CORRIDOR_Z });
  const lobby = toSvg({ x: 0, z: -19.5 });

  return (
    <div className={`relative h-full min-h-[700px] w-full overflow-hidden ${className || ""}`}>
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="h-full w-full"
        role="img"
        aria-label="مبنى المكتب المعماري الواقعي"
      >
        <defs>
          <pattern id="woodFloor" width="40" height="14" patternUnits="userSpaceOnUse">
            <rect width="40" height="14" fill="#a67c52" />
            <path d="M0 14 H40" stroke="#6f5134" strokeWidth="1.2" />
            <path d="M0 7 H40" stroke="#b8956c" strokeWidth="0.7" opacity={0.55} />
          </pattern>
          <pattern id="deckFloor" width="16" height="32" patternUnits="userSpaceOnUse">
            <rect width="16" height="32" fill="#8f7350" />
            <path d="M16 0 V32" stroke="#5c4630" strokeWidth="1.3" />
          </pattern>
          <pattern id="tileFloor" width="18" height="18" patternUnits="userSpaceOnUse">
            <rect width="18" height="18" fill="#e4e9ee" />
            <path d="M18 0 H0 V18" fill="none" stroke="#c5ced6" strokeWidth="0.8" />
          </pattern>
          <pattern id="stoneFloor" width="18" height="18" patternUnits="userSpaceOnUse">
            <rect width="18" height="18" fill="#cfc7ba" />
            <path d="M18 0 H0 V18" fill="none" stroke="#b5ad9e" strokeWidth="0.85" />
          </pattern>
          <pattern id="carpetHall" width="36" height="36" patternUnits="userSpaceOnUse">
            <rect width="36" height="36" fill="#d2c8ba" />
            <path d="M0 18 H36 M18 0 V36" stroke="#c0b4a4" strokeWidth="0.55" />
          </pattern>
          <linearGradient id="siteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7f909e" />
            <stop offset="55%" stopColor="#aeb8c2" />
            <stop offset="100%" stopColor="#657480" />
          </linearGradient>
          <radialGradient id="dayLight" cx="30%" cy="12%" r="70%">
            <stop offset="0%" stopColor="#fff6e0" stopOpacity="0.42" />
            <stop offset="50%" stopColor="#dce8f2" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="glassStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f2fbff" />
            <stop offset="50%" stopColor="#7eb8d4" />
            <stop offset="100%" stopColor="#e8f6fc" />
          </linearGradient>
          <linearGradient id="glassFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#eaf6fc" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#7eb8d4" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="glassWall" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d7eef8" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#5f8fad" stopOpacity="0.38" />
          </linearGradient>
          <linearGradient id="glassWallSide" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9ec5d8" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#4a6578" stopOpacity="0.48" />
          </linearGradient>
          <filter id="softShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="1.5" dy="3" stdDeviation="2.4" floodColor="#0f172a" floodOpacity="0.28" />
          </filter>
        </defs>

        <rect width={SVG_W} height={SVG_H} fill="url(#siteGrad)" />
        <rect width={SVG_W} height={SVG_H} fill="url(#dayLight)" />

        {/* Building footprint + outer walls — enter a real structure */}
        <path
          d={`M ${plate.tl.x + 6} ${plate.tl.y + 8} L ${plate.tr.x + 6} ${plate.tr.y + 8} L ${plate.br.x + 6} ${plate.br.y + 8} L ${plate.bl.x + 6} ${plate.bl.y + 8} Z`}
          fill="#0f172a"
          opacity={0.18}
        />
        <path
          d={`M ${plate.tl.x} ${plate.tl.y} L ${plate.tr.x} ${plate.tr.y} L ${plate.br.x} ${plate.br.y} L ${plate.bl.x} ${plate.bl.y} Z`}
          fill="#b8c2ca"
          stroke="#1a2028"
          strokeWidth={11}
          filter="url(#softShadow)"
        />
        {/* Exterior wall band (low extrusion for building feel) */}
        {extrudedWall(plate.bl, plate.br, 8, "#2c333c", 0.9)}
        {extrudedWall(plate.br, plate.tr, 8, "#3a4450", 0.72)}
        {/* Interior carpet */}
        <path
          d={`M ${plate.tl.x + 14} ${plate.tl.y + 12} L ${plate.tr.x - 14} ${plate.tr.y + 12} L ${plate.br.x - 14} ${plate.br.y - 12} L ${plate.bl.x + 14} ${plate.bl.y - 12} Z`}
          fill="url(#carpetHall)"
          opacity={0.92}
        />

        {/* Main corridor — continuous hallway through the building */}
        <path
          d={`M ${corridorL.x} ${corridorL.y}
              L ${corridorR.x} ${corridorR.y}`}
          fill="none"
          stroke="#b8a078"
          strokeWidth={58}
          strokeLinecap="round"
          opacity={0.42}
        />
        <path
          d={`M ${corridorL.x} ${corridorL.y}
              L ${corridorR.x} ${corridorR.y}`}
          fill="none"
          stroke="#d4c4a8"
          strokeWidth={36}
          strokeLinecap="round"
          opacity={0.55}
        />
        {/* Lobby spine to reception */}
        <path
          d={`M ${lobby.x} ${lobby.y}
              Q ${hub.x} ${hub.y} ${toSvg({ x: 2.4, z: CORRIDOR_Z }).x} ${toSvg({ x: 2.4, z: CORRIDOR_Z }).y}`}
          fill="none"
          stroke="#a89070"
          strokeWidth={42}
          strokeLinecap="round"
          opacity={0.32}
        />
        {/* Entrance */}
        <rect
          x={lobby.x - 28}
          y={lobby.y - 8}
          width={56}
          height={10}
          rx={2}
          fill="#c4a35a"
          opacity={0.75}
        />
        <text
          x={lobby.x}
          y={lobby.y - 14}
          textAnchor="middle"
          fill="#1a2330"
          fontSize={11}
          fontWeight={800}
          fontFamily="var(--font-display)"
        >
          مدخل المبنى
        </text>

        {sorted.map(renderRoom)}

        {children}
      </svg>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex flex-wrap gap-2 text-[10px] text-[#1a2330]">
          <span className="rounded-lg bg-[#e8eef4]/92 px-2.5 py-1 shadow-sm backdrop-blur">
            مبنى مكتبي · ممر مركزي · مكاتب مرتّبة · خامل بلا مهمة / يعمل عند التكليف
          </span>
        </div>
      )}
    </div>
  );
}
