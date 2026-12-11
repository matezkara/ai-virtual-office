"use client";

import type { ReactNode } from "react";
import {
  BUILDING,
  FEATURED_CODES,
  HUB,
  PLAN_ROOMS,
  type RoomDef,
  type Vec2,
} from "./planGeometry";

export const WORLD = { minX: -13.8, maxX: 12.2, minZ: -11.6, maxZ: 9.4 };
export const SVG_W = 1180;
export const SVG_H = 860;

/** Mild isometric / ¾ company-floor projection (not flat top-down diagram). */
export function toSvg(p: Vec2): { x: number; y: number } {
  const nx = (p.x - WORLD.minX) / (WORLD.maxX - WORLD.minX);
  const nz = (p.z - WORLD.minZ) / (WORLD.maxZ - WORLD.minZ);
  const flatX = nx * SVG_W;
  const flatY = nz * SVG_H;
  // Shear + vertical squash → desks/rooms read with depth
  const x = flatX + (flatY - SVG_H * 0.5) * 0.14;
  const y = flatY * 0.78 + SVG_H * 0.1 + (flatX - SVG_W * 0.5) * 0.04;
  return { x, y };
}

function scaleX(w: number) {
  return (w / (WORLD.maxX - WORLD.minX)) * SVG_W * 0.92;
}
function scaleZ(d: number) {
  return (d / (WORLD.maxZ - WORLD.minZ)) * SVG_H * 0.72;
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
  opacity = 0.85
) {
  return (
    <path
      d={`M ${a.x} ${a.y} L ${b.x} ${b.y} L ${b.x} ${b.y - h} L ${a.x} ${a.y - h} Z`}
      fill={fill}
      opacity={opacity}
      stroke="#2c333c"
      strokeWidth={0.6}
    />
  );
}

function roomLabel(x: number, y: number, label: string, featured: boolean, accent: string) {
  const w = Math.max(88, label.length * 9);
  return (
    <g transform={`translate(0, ${-6})`}>
      <rect
        x={x - w / 2}
        y={y - 28}
        width={w}
        height={featured ? 26 : 18}
        rx={6}
        fill="#15202b"
        opacity={0.88}
        filter="url(#softShadow)"
      />
      <text
        x={x}
        y={y - 15}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={featured ? 12 : 11}
        fontWeight={800}
        fontFamily="var(--font-display)"
      >
        {label}
      </text>
      {featured && (
        <text x={x} y={y - 5} textAnchor="middle" fill={accent} fontSize={8} fontWeight={700}>
          ★ قسم بارز
        </text>
      )}
    </g>
  );
}

function deskSet(cx: number, cz: number, count: number, color: string) {
  const nodes: ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const ox = (i - (count - 1) / 2) * 1.15;
    const p = toSvg({ x: cx + ox, z: cz });
    nodes.push(
      <g key={i}>
        {/* desk top */}
        <path
          d={`M ${p.x - 18} ${p.y + 4}
              L ${p.x + 18} ${p.y + 2}
              L ${p.x + 16} ${p.y + 14}
              L ${p.x - 16} ${p.y + 16} Z`}
          fill="#6b5340"
          stroke="#3d3228"
          strokeWidth={1}
        />
        {/* desk front face */}
        <path
          d={`M ${p.x - 16} ${p.y + 16} L ${p.x + 16} ${p.y + 14} L ${p.x + 16} ${p.y + 22} L ${p.x - 16} ${p.y + 24} Z`}
          fill="#4a3a2c"
        />
        {/* monitor */}
        <rect x={p.x - 8} y={p.y - 6} width={16} height={11} rx={1.5} fill="#0f172a" stroke="#7eb8d4" strokeWidth={1} />
        <rect x={p.x - 6} y={p.y - 4} width={12} height={7} fill="#7eb8d4" opacity={0.4} />
        {/* chair */}
        <ellipse cx={p.x} cy={p.y + 28} rx={9} ry={5} fill={color} opacity={0.35} />
        <rect x={p.x - 7} y={p.y + 18} width={14} height={10} rx={3} fill="#3d4450" />
      </g>
    );
  }
  return <g opacity={0.92}>{nodes}</g>;
}

function furniture(r: RoomDef): ReactNode {
  if (r.code === "MEETING") {
    const c = toSvg({ x: r.x, z: r.z });
    return (
      <g>
        <ellipse cx={c.x} cy={c.y + 6} rx={scaleX(1.35)} ry={scaleZ(0.95)} fill="#7a5a38" stroke="#4a3824" strokeWidth={2} />
        <ellipse cx={c.x} cy={c.y + 4} rx={scaleX(1.05)} ry={scaleZ(0.7)} fill="#a67c52" opacity={0.55} />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const a = (deg * Math.PI) / 180;
          const p = toSvg({
            x: r.x + Math.cos(a) * 1.7,
            z: r.z + Math.sin(a) * 1.35,
          });
          return (
            <g key={deg}>
              <ellipse cx={p.x} cy={p.y + 4} rx={10} ry={6} fill="#c5d0da" stroke="#7a8a98" />
              <rect x={p.x - 6} y={p.y - 6} width={12} height={10} rx={2} fill="#d9e2ea" />
            </g>
          );
        })}
      </g>
    );
  }
  if (r.code === "LOUNGE" || r.shape === "hub") {
    const sofa = toSvg({ x: r.x - 1.2, z: r.z + 0.4 });
    const table = toSvg({ x: r.x + 0.6, z: r.z - 0.3 });
    const plant = toSvg({ x: r.x + 2.2, z: r.z + 1.2 });
    return (
      <g>
        <path
          d={`M ${sofa.x - 28} ${sofa.y} L ${sofa.x + 36} ${sofa.y - 4} L ${sofa.x + 34} ${sofa.y + 14} L ${sofa.x - 26} ${sofa.y + 18} Z`}
          fill="#cfc3b0"
          stroke="#9a8a72"
        />
        <path
          d={`M ${sofa.x - 26} ${sofa.y + 18} L ${sofa.x + 34} ${sofa.y + 14} L ${sofa.x + 34} ${sofa.y + 26} L ${sofa.x - 26} ${sofa.y + 30} Z`}
          fill="#a89880"
        />
        <rect x={table.x - 14} y={table.y} width={28} height={16} rx={3} fill="#8b6a42" stroke="#5c4630" />
        <circle cx={plant.x} cy={plant.y} r={12} fill="#4f7a55" opacity={0.85} />
        <rect x={plant.x - 4} y={plant.y + 8} width={8} height={8} fill="#8b6914" />
      </g>
    );
  }
  if (r.shape === "balcony" || r.code === "RECEPTION") {
    const desk = toSvg({ x: r.x + 0.3, z: r.z });
    return (
      <g>
        <path
          d={`M ${desk.x - 8} ${desk.y - 40} L ${desk.x + 10} ${desk.y - 42} L ${desk.x + 10} ${desk.y + 42} L ${desk.x - 8} ${desk.y + 44} Z`}
          fill="#6b5340"
          stroke="#3d3228"
        />
        <path
          d={`M ${desk.x + 10} ${desk.y - 42} L ${desk.x + 18} ${desk.y - 40} L ${desk.x + 18} ${desk.y + 44} L ${desk.x + 10} ${desk.y + 42} Z`}
          fill="#4a3a2c"
        />
        <circle cx={desk.x - 22} cy={desk.y - 48} r={11} fill="#5f8f62" />
        <circle cx={desk.x - 22} cy={desk.y + 48} r={10} fill="#4f7a55" />
      </g>
    );
  }
  if (r.code === "KITCHEN") {
    const a = toSvg({ x: r.x - 0.7, z: r.z - 0.4 });
    return (
      <g>
        <rect x={a.x} y={a.y} width={scaleX(2.0)} height={14} rx={2} fill="#e8eef2" stroke="#9aa8b4" />
        <rect x={a.x} y={a.y + 22} width={14} height={scaleZ(1.2)} rx={2} fill="#e8eef2" stroke="#9aa8b4" />
      </g>
    );
  }
  const n = r.code === "EXEC_HR" ? 3 : r.w && r.w > 4.5 ? 3 : 2;
  return deskSet(r.x, r.z + (r.d || 3) * 0.08, n, r.color);
}

function renderRoom(r: RoomDef) {
  const featured = FEATURED_CODES.has(r.code) || !!r.featured;
  const h = r.wallH || 22;
  const wall = r.glass ? "url(#glassWall)" : "#5a6570";
  const wallSide = r.glass ? "url(#glassWallSide)" : "#3d4450";
  const corners = suiteCorners(r);
  const { tl, tr, br, bl, c } = corners;

  if (r.shape === "oval") {
    const rx = scaleX(r.r || 2.5);
    const ry = scaleZ((r.r || 2.5) * 0.78);
    return (
      <g key={r.code} filter="url(#softShadow)">
        {/* south wall extrusion */}
        <ellipse cx={c.x} cy={c.y + 4} rx={rx} ry={ry} fill="#2c333c" opacity={0.25} />
        <path
          d={`M ${c.x - rx} ${c.y} A ${rx} ${ry} 0 0 0 ${c.x + rx} ${c.y}
              L ${c.x + rx} ${c.y - h} A ${rx} ${ry} 0 0 1 ${c.x - rx} ${c.y - h} Z`}
          fill={wall}
          opacity={0.55}
        />
        <ellipse cx={c.x} cy={c.y - h} rx={rx} ry={ry} fill={floorFill(r.floor)} stroke={r.color} strokeWidth={2.6} />
        <ellipse
          cx={c.x}
          cy={c.y - h}
          rx={rx - 6}
          ry={ry - 5}
          fill="url(#glassFill)"
          stroke="url(#glassStroke)"
          strokeWidth={5}
          opacity={0.45}
          className="glass-shimmer"
        />
        <g transform={`translate(0, ${-h})`}>{furniture(r)}</g>
        {roomLabel(c.x, c.y - h - ry + 8, r.label, featured, r.color)}
      </g>
    );
  }

  if (r.shape === "balcony") {
    const deck = [
      toSvg({ x: r.x - 1.9, z: r.z - 2.6 }),
      toSvg({ x: r.x + 1.5, z: r.z - 2.7 }),
      toSvg({ x: r.x + 1.7, z: r.z + 2.7 }),
      toSvg({ x: r.x - 1.9, z: r.z + 2.6 }),
      toSvg({ x: r.x - 2.6, z: r.z + 0.9 }),
      toSvg({ x: r.x - 2.6, z: r.z - 0.9 }),
    ];
    const poly = deck.map((p) => `${p.x},${p.y}`).join(" ");
    const polyUp = deck.map((p) => `${p.x},${p.y - h}`).join(" ");
    return (
      <g key={r.code} filter="url(#softShadow)">
        <polygon points={poly} fill="#2c333c" opacity={0.3} />
        {extrudedWall(deck[5], deck[0], h, wallSide, 0.7)}
        {extrudedWall(deck[0], deck[1], h, wall, 0.5)}
        {extrudedWall(deck[4], deck[5], h, wallSide, 0.75)}
        <polygon points={polyUp} fill={floorFill(r.floor)} stroke={r.color} strokeWidth={2.8} />
        <path
          className="glass-shimmer balcony-glow"
          d={`M ${deck[5].x} ${deck[5].y - h} Q ${deck[5].x - 18} ${c.y - h} ${deck[4].x} ${deck[4].y - h}`}
          fill="none"
          stroke="url(#glassStroke)"
          strokeWidth={8}
          strokeLinecap="round"
        />
        <g transform={`translate(0, ${-h})`}>{furniture(r)}</g>
        {roomLabel(c.x - 10, c.y - h - 50, r.label, true, r.color)}
      </g>
    );
  }

  // Soft suite / hub / utility — rounded parallelogram floor + extruded walls
  const roundHint = r.shape === "hub" ? 18 : r.shape === "utility" ? 8 : 14;
  const floorPath = `M ${tl.x + roundHint} ${tl.y}
    L ${tr.x - roundHint} ${tr.y}
    Q ${tr.x} ${tr.y} ${tr.x} ${tr.y + roundHint * 0.4}
    L ${br.x} ${br.y - roundHint * 0.4}
    Q ${br.x} ${br.y} ${br.x - roundHint} ${br.y}
    L ${bl.x + roundHint} ${bl.y}
    Q ${bl.x} ${bl.y} ${bl.x} ${bl.y - roundHint * 0.4}
    L ${tl.x} ${tl.y + roundHint * 0.4}
    Q ${tl.x} ${tl.y} ${tl.x + roundHint} ${tl.y} Z`;

  const up = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - h });

  return (
    <g key={r.code} filter="url(#softShadow)">
      {/* ground shadow */}
      <path d={floorPath} fill="#1e293b" opacity={0.22} transform="translate(6, 10)" />
      {/* walls (draw before floor top) */}
      {extrudedWall(bl, br, h, wallSide, 0.88)}
      {extrudedWall(br, tr, h, wall, r.glass ? 0.45 : 0.8)}
      {r.glass && (
        <path
          className="glass-shimmer"
          d={`M ${up(br).x} ${up(br).y} L ${up(tr).x} ${up(tr).y} L ${tr.x} ${tr.y} L ${br.x} ${br.y} Z`}
          fill="url(#glassFill)"
          opacity={0.5}
          stroke="url(#glassStroke)"
          strokeWidth={2}
        />
      )}
      {/* floor top slab */}
      <path
        d={`M ${up(tl).x + roundHint} ${up(tl).y}
          L ${up(tr).x - roundHint} ${up(tr).y}
          Q ${up(tr).x} ${up(tr).y} ${up(tr).x} ${up(tr).y + roundHint * 0.4}
          L ${up(br).x} ${up(br).y - roundHint * 0.4}
          Q ${up(br).x} ${up(br).y} ${up(br).x - roundHint} ${up(br).y}
          L ${up(bl).x + roundHint} ${up(bl).y}
          Q ${up(bl).x} ${up(bl).y} ${up(bl).x} ${up(bl).y - roundHint * 0.4}
          L ${up(tl).x} ${up(tl).y + roundHint * 0.4}
          Q ${up(tl).x} ${up(tl).y} ${up(tl).x + roundHint} ${up(tl).y} Z`}
        fill={floorFill(r.floor)}
        stroke={featured ? r.color : "#6d7a86"}
        strokeWidth={featured ? 2.8 : 1.8}
      />
      {/* soft rug */}
      {r.shape !== "utility" && (
        <ellipse
          cx={c.x}
          cy={c.y - h + 4}
          rx={scaleX((r.w || 4) * 0.28)}
          ry={scaleZ((r.d || 3) * 0.22)}
          fill="#c9b496"
          opacity={0.35}
        />
      )}
      <g transform={`translate(0, ${-h})`}>{furniture(r)}</g>
      {roomLabel(c.x, Math.min(up(tl).y, up(tr).y) + 6, r.label, featured, r.color)}
    </g>
  );
}

type Props = {
  children?: ReactNode;
  showLegend?: boolean;
  className?: string;
};

/** ¾ / isometric company floor — wood suites, glass walls, depth. */
export default function ArchitecturalFloor({ children, showLegend = true, className }: Props) {
  const hub = toSvg(HUB);
  const envelope = {
    cx: toSvg({ x: BUILDING.cx, z: BUILDING.cz }).x,
    cy: toSvg({ x: BUILDING.cx, z: BUILDING.cz }).y,
    rx: scaleX(BUILDING.rx),
    ry: scaleZ(BUILDING.rz),
  };

  // Painter's algorithm: north rooms first (higher wall occlusion)
  const sorted = [...PLAN_ROOMS].sort((a, b) => a.z - b.z || a.x - b.x);

  return (
    <div className={`relative h-full min-h-[520px] w-full overflow-hidden ${className || ""}`}>
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="h-full w-full"
        role="img"
        aria-label="مكتب الشركة بمنظور شبه ثلاثي الأبعاد"
      >
        <defs>
          <pattern id="woodFloor" width="40" height="14" patternUnits="userSpaceOnUse">
            <rect width="40" height="14" fill="#a67c52" />
            <path d="M0 14 H40" stroke="#6f5134" strokeWidth="1.2" />
            <path d="M0 7 H40" stroke="#b8956c" strokeWidth="0.7" opacity={0.55} />
            <path d="M12 0 V14" stroke="#8b6a42" strokeWidth="0.5" opacity={0.3} />
            <path d="M28 0 V14" stroke="#8b6a42" strokeWidth="0.4" opacity={0.22} />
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
          <linearGradient id="siteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8fa0ae" />
            <stop offset="50%" stopColor="#b7c2cc" />
            <stop offset="100%" stopColor="#6f7f8c" />
          </linearGradient>
          <radialGradient id="dayLight" cx="28%" cy="18%" r="75%">
            <stop offset="0%" stopColor="#fff6e0" stopOpacity="0.55" />
            <stop offset="40%" stopColor="#dce8f2" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="glassStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f2fbff" />
            <stop offset="50%" stopColor="#7eb8d4" />
            <stop offset="100%" stopColor="#e8f6fc" />
          </linearGradient>
          <linearGradient id="glassFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#eaf6fc" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#7eb8d4" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="glassWall" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d7eef8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#5f8fad" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="glassWallSide" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9ec5d8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#4a6578" stopOpacity="0.5" />
          </linearGradient>
          <filter id="softShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.35" />
          </filter>
        </defs>

        <rect width={SVG_W} height={SVG_H} fill="url(#siteGrad)" />
        <rect width={SVG_W} height={SVG_H} fill="url(#dayLight)" />

        {/* Building plate */}
        <ellipse
          cx={envelope.cx + 8}
          cy={envelope.cy + 18}
          rx={envelope.rx + 36}
          ry={envelope.ry + 28}
          fill="#1e293b"
          opacity={0.18}
        />
        <ellipse
          cx={envelope.cx}
          cy={envelope.cy}
          rx={envelope.rx}
          ry={envelope.ry}
          fill="#c5cdd4"
          stroke="#2c333c"
          strokeWidth={6}
          filter="url(#softShadow)"
        />
        <ellipse
          cx={envelope.cx}
          cy={envelope.cy}
          rx={envelope.rx - 12}
          ry={envelope.ry - 10}
          fill="#d5dde4"
          opacity={0.7}
        />

        {/* Corridor wash through hub */}
        <path
          d={`M ${toSvg({ x: -10, z: 0 }).x} ${toSvg({ x: -10, z: 0 }).y}
              Q ${hub.x} ${hub.y} ${toSvg({ x: 7, z: -5 }).x} ${toSvg({ x: 7, z: -5 }).y}`}
          fill="none"
          stroke="#a89070"
          strokeWidth={34}
          strokeLinecap="round"
          opacity={0.22}
        />

        {sorted.map(renderRoom)}

        {children}
      </svg>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex flex-wrap gap-2 text-[10px] text-[#1a2330]">
          <span className="rounded-lg bg-[#e8eef4]/92 px-2.5 py-1 shadow-sm backdrop-blur">
            منظور مكتبي · مكاتب خشب · جدران زجاج · موظفون حقيقيون
          </span>
        </div>
      )}
    </div>
  );
}
