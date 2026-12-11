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

export const WORLD = { minX: -24.5, maxX: 27.0, minZ: -21.5, maxZ: 19.0 };
export const SVG_W = 1640;
export const SVG_H = 1080;

/** Stronger isometric tilt — matches desk-bank refs */
export function toSvg(p: Vec2): { x: number; y: number } {
  const nx = (p.x - WORLD.minX) / (WORLD.maxX - WORLD.minX);
  const nz = (p.z - WORLD.minZ) / (WORLD.maxZ - WORLD.minZ);
  const flatX = nx * SVG_W;
  const flatY = nz * SVG_H;
  const x = flatX + (flatY - SVG_H * 0.5) * 0.12;
  const y = flatY * 0.82 + SVG_H * 0.08 + (flatX - SVG_W * 0.5) * 0.03;
  return { x, y };
}

function scaleX(w: number) {
  return (w / (WORLD.maxX - WORLD.minX)) * SVG_W * 0.94;
}
function scaleZ(d: number) {
  return (d / (WORLD.maxZ - WORLD.minZ)) * SVG_H * 0.78;
}

function zoneCorners(r: RoomDef) {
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

function softLabel(x: number, y: number, label: string, featured: boolean, accent: string) {
  const w = Math.max(96, label.length * 9);
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - 18}
        width={w}
        height={featured ? 20 : 15}
        rx={8}
        fill="#1a2330"
        opacity={0.72}
      />
      <text
        x={x}
        y={y - 8}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={featured ? 11 : 10}
        fontWeight={700}
        fontFamily="var(--font-display)"
      >
        {label}
      </text>
      {featured && (
        <text x={x} y={y + 1} textAnchor="middle" fill={accent} fontSize={7} fontWeight={700}>
          ★
        </text>
      )}
    </g>
  );
}

/** Long wood desk bank + monitors (isometric ref look) */
function deskBank(r: RoomDef) {
  const hw = (r.w || 8) / 2;
  const hd = (r.d || 6) / 2;
  const seats = Object.entries(PLAN_DESKS).filter(
    ([, d]) => Math.abs(d.x - r.x) <= hw && Math.abs(d.z - r.z) <= hd
  );
  if (!seats.length) return null;

  // Continuous bank behind the staggered seats
  const xs = seats.map(([, d]) => d.x);
  const zs = seats.map(([, d]) => d.z);
  const minX = Math.min(...xs) - 1.1;
  const maxX = Math.max(...xs) + 1.1;
  const zBank = Math.min(...zs) - 0.55;
  const a = toSvg({ x: minX, z: zBank });
  const b = toSvg({ x: maxX, z: zBank });
  const a2 = toSvg({ x: minX, z: zBank + 0.85 });
  const b2 = toSvg({ x: maxX, z: zBank + 0.85 });

  const monitors = seats.map(([name, d]) => {
    const m = toSvg({ x: d.x, z: d.z - 0.15 });
    return (
      <g key={`m-${name}`}>
        <rect
          x={m.x - 9}
          y={m.y - 14}
          width={18}
          height={11}
          rx={1.5}
          fill="#0f172a"
          stroke="#5ec8e8"
          strokeWidth={1.2}
        />
        <rect x={m.x - 7} y={m.y - 12} width={14} height={7} fill="#3db8d8" opacity={0.55} />
        <rect x={m.x - 2} y={m.y - 3} width={4} height={3} fill="#334155" />
      </g>
    );
  });

  return (
    <g>
      <path
        d={`M ${a.x} ${a.y} L ${b.x} ${b.y} L ${b2.x} ${b2.y} L ${a2.x} ${a2.y} Z`}
        fill="url(#lightWood)"
        stroke="#8a6a48"
        strokeWidth={1.4}
      />
      <path
        d={`M ${a2.x} ${a2.y} L ${b2.x} ${b2.y} L ${b2.x} ${b2.y + 8} L ${a2.x} ${a2.y + 8} Z`}
        fill="#6b5340"
        opacity={0.9}
      />
      {/* Low privacy screen along bank */}
      <path
        d={`M ${a.x} ${a.y - 6} L ${b.x} ${b.y - 6} L ${b.x} ${b.y - 2} L ${a.x} ${a.y - 2} Z`}
        fill="#e8eef2"
        opacity={0.85}
        stroke="#c5ced6"
      />
      {monitors}
    </g>
  );
}

function planterEdge(r: RoomDef) {
  const { tl, tr, br, bl } = zoneCorners(r);
  // Soft planter strip along south edge of zone
  const midL = { x: (bl.x + tl.x) / 2, y: (bl.y + tl.y) / 2 };
  const midR = { x: (br.x + tr.x) / 2, y: (br.y + tr.y) / 2 };
  return (
    <g opacity={0.9}>
      <path
        d={`M ${bl.x} ${bl.y} L ${br.x} ${br.y} L ${br.x} ${br.y - 7} L ${bl.x} ${bl.y - 7} Z`}
        fill="#3d4a3a"
      />
      <circle cx={(bl.x + br.x) / 2 - 18} cy={bl.y - 10} r={6} fill="#4f7a55" />
      <circle cx={(bl.x + br.x) / 2} cy={bl.y - 11} r={7} fill="#5a8a60" />
      <circle cx={(bl.x + br.x) / 2 + 18} cy={bl.y - 10} r={6} fill="#4f7a55" />
      <path
        d={`M ${midL.x} ${midL.y} L ${midR.x} ${midR.y}`}
        fill="none"
        stroke="#c4a35a"
        strokeWidth={2}
        opacity={0.35}
      />
    </g>
  );
}

function zoneFurniture(r: RoomDef): ReactNode {
  if (r.code === "MEETING") {
    const c = toSvg({ x: r.x, z: r.z });
    return (
      <g>
        {/* Glass pod ring */}
        <ellipse
          cx={c.x}
          cy={c.y}
          rx={scaleX(r.r || 3)}
          ry={scaleZ((r.r || 3) * 0.75)}
          fill="url(#glassFill)"
          stroke="#7a9a8a"
          strokeWidth={3}
          className="glass-shimmer"
          opacity={0.55}
        />
        <ellipse
          cx={c.x}
          cy={c.y + 2}
          rx={scaleX(1.35)}
          ry={scaleZ(0.9)}
          fill="url(#lightWood)"
          stroke="#8a6a48"
          strokeWidth={1.5}
        />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const a = (deg * Math.PI) / 180;
          const p = toSvg({
            x: r.x + Math.cos(a) * 2.0,
            z: r.z + Math.sin(a) * 1.55,
          });
          return (
            <ellipse key={deg} cx={p.x} cy={p.y} rx={7} ry={5} fill="#9aa8b4" stroke="#6a7884" />
          );
        })}
      </g>
    );
  }
  if (r.code === "LOUNGE" || r.shape === "hub") {
    const nest1 = toSvg({ x: r.x - 2.2, z: r.z + 0.3 });
    const nest2 = toSvg({ x: r.x + 2.0, z: r.z - 0.2 });
    const rug = toSvg({ x: r.x, z: r.z });
    return (
      <g>
        <ellipse cx={rug.x} cy={rug.y} rx={scaleX(3.2)} ry={scaleZ(1.6)} fill="#c4b49a" opacity={0.45} />
        {/* Collaboration nest */}
        <ellipse cx={nest1.x} cy={nest1.y} rx={28} ry={18} fill="#6a7a6a" opacity={0.55} stroke="#4a5a4a" />
        <ellipse cx={nest1.x} cy={nest1.y} rx={10} ry={7} fill="url(#lightWood)" />
        <ellipse cx={nest2.x} cy={nest2.y} rx={26} ry={16} fill="#7a8a7a" opacity={0.5} stroke="#5a6a5a" />
        <ellipse cx={nest2.x} cy={nest2.y} rx={9} ry={6} fill="url(#lightWood)" />
        <circle cx={rug.x + 40} cy={rug.y + 8} r={11} fill="#4f7a55" />
      </g>
    );
  }
  if (r.code === "RECEPTION") {
    const desk = toSvg({ x: r.x, z: r.z + 0.3 });
    return (
      <g>
        <path
          d={`M ${desk.x - 80} ${desk.y - 4} L ${desk.x + 80} ${desk.y - 8} L ${desk.x + 74} ${desk.y + 10} L ${desk.x - 74} ${desk.y + 14} Z`}
          fill="url(#lightWood)"
          stroke="#8a6a48"
        />
        <path
          d={`M ${desk.x - 74} ${desk.y + 14} L ${desk.x + 74} ${desk.y + 10} L ${desk.x + 74} ${desk.y + 20} L ${desk.x - 74} ${desk.y + 24} Z`}
          fill="#6b5340"
        />
        <circle cx={desk.x - 95} cy={desk.y - 12} r={12} fill="#4f7a55" />
        <circle cx={desk.x + 95} cy={desk.y - 14} r={11} fill="#5a8a60" />
        <ellipse cx={desk.x} cy={desk.y + 32} rx={60} ry={14} fill="#d4c4a8" opacity={0.35} />
      </g>
    );
  }
  if (r.code === "KITCHEN") {
    const a = toSvg({ x: r.x - 1.0, z: r.z - 0.5 });
    return (
      <g>
        <rect x={a.x} y={a.y} width={scaleX(2.6)} height={12} rx={2} fill="#e8eef2" stroke="#9aa8b4" />
        <rect x={a.x} y={a.y + 18} width={14} height={scaleZ(1.2)} rx={2} fill="#e8eef2" stroke="#9aa8b4" />
      </g>
    );
  }
  if (r.code === "INTEL") {
    // Data wall accent
    const wall = toSvg({ x: r.x - (r.w || 8) * 0.35, z: r.z - (r.d || 6) * 0.28 });
    return (
      <g>
        {deskBank(r)}
        <rect
          x={wall.x - 8}
          y={wall.y - 28}
          width={52}
          height={32}
          rx={3}
          fill="#0f172a"
          stroke="#5ec8e8"
          strokeWidth={1.5}
          className="glass-shimmer"
        />
        <rect x={wall.x - 4} y={wall.y - 24} width={20} height={10} fill="#3db8d8" opacity={0.4} />
        <rect x={wall.x + 18} y={wall.y - 24} width={20} height={10} fill="#5ec8e8" opacity={0.35} />
        <rect x={wall.x - 4} y={wall.y - 10} width={44} height={8} fill="#2a9bb8" opacity={0.3} />
      </g>
    );
  }
  return (
    <g>
      {deskBank(r)}
      {planterEdge(r)}
    </g>
  );
}

function renderZone(r: RoomDef) {
  const featured = FEATURED_CODES.has(r.code) || !!r.featured;
  const { tl, tr, br, bl, c } = zoneCorners(r);
  const h = r.wallH || 4;

  if (r.shape === "oval") {
    const rx = scaleX(r.r || 2.5);
    const ry = scaleZ((r.r || 2.5) * 0.78);
    return (
      <g key={r.code} filter="url(#softShadow)">
        <ellipse cx={c.x} cy={c.y + 3} rx={rx} ry={ry} fill="#1e293b" opacity={0.1} />
        {/* Low glass extrusion */}
        <path
          d={`M ${c.x - rx} ${c.y} A ${rx} ${ry} 0 0 0 ${c.x + rx} ${c.y}
              L ${c.x + rx} ${c.y - h} A ${rx} ${ry} 0 0 1 ${c.x - rx} ${c.y - h} Z`}
          fill="url(#glassWall)"
          opacity={0.45}
        />
        <ellipse
          cx={c.x}
          cy={c.y - h}
          rx={rx}
          ry={ry}
          fill="#eef2f5"
          stroke={r.color}
          strokeWidth={2.5}
        />
        <g transform={`translate(0, ${-h})`}>{zoneFurniture(r)}</g>
        {softLabel(c.x, c.y - h - ry + 2, r.label, featured, r.color)}
      </g>
    );
  }

  // Open zone: soft rug + glass rim (not heavy brown box)
  const up = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - h });
  return (
    <g key={r.code} filter="url(#softShadow)">
      <path
        d={`M ${tl.x} ${tl.y} L ${tr.x} ${tr.y} L ${br.x} ${br.y} L ${bl.x} ${bl.y} Z`}
        fill="#0f172a"
        opacity={0.06}
        transform="translate(2, 4)"
      />
      {/* Subtle glass partition band */}
      <path
        d={`M ${bl.x} ${bl.y} L ${br.x} ${br.y} L ${up(br).x} ${up(br).y} L ${up(bl).x} ${up(bl).y} Z`}
        fill={r.glass ? "url(#glassWallSide)" : "#c5ced6"}
        opacity={r.glass ? 0.4 : 0.35}
      />
      <path
        d={`M ${up(tl).x} ${up(tl).y} L ${up(tr).x} ${up(tr).y} L ${up(br).x} ${up(br).y} L ${up(bl).x} ${up(bl).y} Z`}
        fill={r.floor === "tile" ? "url(#tileFloor)" : r.floor === "deck" ? "url(#deckFloor)" : "url(#stoneFloor)"}
        stroke={featured ? r.color : "#b0bac4"}
        strokeWidth={featured ? 2.4 : 1.4}
        opacity={0.95}
      />
      {/* Soft accent wash */}
      <ellipse
        cx={c.x}
        cy={c.y - h}
        rx={scaleX((r.w || 4) * 0.32)}
        ry={scaleZ((r.d || 3) * 0.22)}
        fill={r.color}
        opacity={0.08}
      />
      <g transform={`translate(0, ${-h})`}>{zoneFurniture(r)}</g>
      {softLabel(c.x, Math.min(up(tl).y, up(tr).y) + 4, r.label, featured, r.color)}
    </g>
  );
}

type Props = {
  children?: ReactNode;
  showLegend?: boolean;
  className?: string;
};

/** Modern open-plan office — wood banks, glass pods, planters, warm light. */
export default function ArchitecturalFloor({ children, showLegend = true, className }: Props) {
  const hub = toSvg(HUB);
  const plate = {
    tl: toSvg({ x: BUILDING.cx - BUILDING.rx, z: BUILDING.cz - BUILDING.rz }),
    tr: toSvg({ x: BUILDING.cx + BUILDING.rx, z: BUILDING.cz - BUILDING.rz }),
    br: toSvg({ x: BUILDING.cx + BUILDING.rx, z: BUILDING.cz + BUILDING.rz }),
    bl: toSvg({ x: BUILDING.cx - BUILDING.rx, z: BUILDING.cz + BUILDING.rz }),
  };
  const sorted = [...PLAN_ROOMS].sort((a, b) => a.z - b.z || a.x - b.x);
  const corridorL = toSvg({ x: -21, z: CORRIDOR_Z });
  const corridorR = toSvg({ x: 24, z: CORRIDOR_Z });
  const windowA = toSvg({ x: BUILDING.cx + BUILDING.rx - 1.2, z: BUILDING.cz - BUILDING.rz + 2 });
  const windowB = toSvg({ x: BUILDING.cx + BUILDING.rx - 1.2, z: BUILDING.cz + BUILDING.rz - 2 });

  return (
    <div className={`relative h-full min-h-[700px] w-full overflow-hidden ${className || ""}`}>
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="h-full w-full"
        role="img"
        aria-label="مكتب مفتوح حديث — ممرات ومكاتب خشب"
      >
        <defs>
          <pattern id="lightWood" width="48" height="12" patternUnits="userSpaceOnUse">
            <rect width="48" height="12" fill="#d2b48c" />
            <path d="M0 12 H48" stroke="#b8956c" strokeWidth="1" />
            <path d="M0 6 H48" stroke="#e0c8a8" strokeWidth="0.6" opacity={0.6} />
          </pattern>
          <pattern id="deckFloor" width="16" height="28" patternUnits="userSpaceOnUse">
            <rect width="16" height="28" fill="#c4a882" />
            <path d="M16 0 V28" stroke="#9a7a55" strokeWidth="1.1" />
          </pattern>
          <pattern id="tileFloor" width="20" height="20" patternUnits="userSpaceOnUse">
            <rect width="20" height="20" fill="#e8eef2" />
            <path d="M20 0 H0 V20" fill="none" stroke="#d0d8e0" strokeWidth="0.7" />
          </pattern>
          <pattern id="stoneFloor" width="36" height="36" patternUnits="userSpaceOnUse">
            <rect width="36" height="36" fill="#d8dde3" />
            <path d="M0 18 H36 M18 0 V36" stroke="#c8ced6" strokeWidth="0.5" />
          </pattern>
          <pattern id="concreteFloor" width="48" height="48" patternUnits="userSpaceOnUse">
            <rect width="48" height="48" fill="#cfd5dc" />
            <path d="M0 24 H48 M24 0 V48" stroke="#c0c6ce" strokeWidth="0.45" />
          </pattern>
          <linearGradient id="siteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8fa0ae" />
            <stop offset="40%" stopColor="#c5cdd4" />
            <stop offset="100%" stopColor="#6f7f8c" />
          </linearGradient>
          <linearGradient id="warmSun" x1="100%" y1="0%" x2="0%" y2="80%">
            <stop offset="0%" stopColor="#ffd9a0" stopOpacity="0.55" />
            <stop offset="35%" stopColor="#ffe8c8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#000" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="cityGlow" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f0a060" stopOpacity="0.7" />
            <stop offset="50%" stopColor="#6a8ab0" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#1a2330" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="glassStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f2fbff" />
            <stop offset="50%" stopColor="#7eb8d4" />
            <stop offset="100%" stopColor="#e8f6fc" />
          </linearGradient>
          <linearGradient id="glassFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#eaf6fc" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#7eb8d4" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="glassWall" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d7eef8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#5f8fad" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="glassWallSide" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#cfe6f2" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#8ab0c4" stopOpacity="0.35" />
          </linearGradient>
          <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="1" dy="2" stdDeviation="2" floodColor="#0f172a" floodOpacity="0.22" />
          </filter>
        </defs>

        <rect width={SVG_W} height={SVG_H} fill="url(#siteGrad)" />
        <rect width={SVG_W} height={SVG_H} fill="url(#warmSun)" />

        {/* Building plate — light concrete campus */}
        <path
          d={`M ${plate.tl.x + 5} ${plate.tl.y + 6} L ${plate.tr.x + 5} ${plate.tr.y + 6} L ${plate.br.x + 5} ${plate.br.y + 6} L ${plate.bl.x + 5} ${plate.bl.y + 6} Z`}
          fill="#0f172a"
          opacity={0.12}
        />
        <path
          d={`M ${plate.tl.x} ${plate.tl.y} L ${plate.tr.x} ${plate.tr.y} L ${plate.br.x} ${plate.br.y} L ${plate.bl.x} ${plate.bl.y} Z`}
          fill="url(#concreteFloor)"
          stroke="#2a313a"
          strokeWidth={8}
          filter="url(#softShadow)"
        />
        <path
          d={`M ${plate.tl.x + 12} ${plate.tl.y + 10} L ${plate.tr.x - 12} ${plate.tr.y + 10} L ${plate.br.x - 12} ${plate.br.y - 10} L ${plate.bl.x + 12} ${plate.bl.y - 10} Z`}
          fill="#dce2e8"
          opacity={0.65}
        />

        {/* Floor-to-ceiling window strip (warm city light) */}
        <path
          d={`M ${windowA.x} ${windowA.y} L ${windowB.x} ${windowB.y} L ${windowB.x + 18} ${windowB.y} L ${windowA.x + 18} ${windowA.y} Z`}
          fill="url(#cityGlow)"
          opacity={0.85}
          className="glass-shimmer"
        />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const t = i / 6;
          const x = windowA.x + (windowB.x - windowA.x) * t;
          const y = windowA.y + (windowB.y - windowA.y) * t;
          return (
            <path
              key={i}
              d={`M ${x} ${y} L ${x + 18} ${y}`}
              stroke="#1a2330"
              strokeWidth={1.2}
              opacity={0.35}
            />
          );
        })}

        {/* Wide central walkway */}
        <path
          d={`M ${corridorL.x} ${corridorL.y} L ${corridorR.x} ${corridorR.y}`}
          fill="none"
          stroke="#e8e4dc"
          strokeWidth={64}
          strokeLinecap="round"
          opacity={0.75}
        />
        <path
          d={`M ${corridorL.x} ${corridorL.y} L ${corridorR.x} ${corridorR.y}`}
          fill="none"
          stroke="#f4f0e8"
          strokeWidth={40}
          strokeLinecap="round"
          opacity={0.55}
        />
        {/* Lobby spine */}
        <path
          d={`M ${toSvg({ x: 0, z: -18 }).x} ${toSvg({ x: 0, z: -18 }).y}
              Q ${hub.x} ${hub.y} ${toSvg({ x: 2.2, z: CORRIDOR_Z }).x} ${toSvg({ x: 2.2, z: CORRIDOR_Z }).y}`}
          fill="none"
          stroke="#e8e4dc"
          strokeWidth={48}
          strokeLinecap="round"
          opacity={0.5}
        />

        {/* Scattered floor plants along corridor */}
        {[-16, -8, 0, 8, 16].map((x) => {
          const p = toSvg({ x, z: CORRIDOR_Z + 1.4 });
          return <circle key={x} cx={p.x} cy={p.y} r={8} fill="#4f7a55" opacity={0.75} />;
        })}

        {sorted.map(renderZone)}

        {children}
      </svg>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex flex-wrap gap-2 text-[10px] text-[#1a2330]">
          <span className="rounded-lg bg-[#e8eef4]/92 px-2.5 py-1 shadow-sm backdrop-blur">
            مكتب مفتوح · مكاتب خشب · زجاج ونباتات · ممرات واسعة · ضوء دافئ
          </span>
        </div>
      )}
    </div>
  );
}
