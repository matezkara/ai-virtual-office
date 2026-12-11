"use client";

import type { ReactNode } from "react";
import {
  BUILDING,
  FEATURED_CODES,
  HUB,
  PLAN_DESKS,
  PLAN_ROOMS,
  type RoomDef,
  type Vec2,
} from "./planGeometry";

export const WORLD = { minX: -13.6, maxX: 11.9, minZ: -11.4, maxZ: 9.2 };
export const SVG_W = 1100;
export const SVG_H = 840;

export function toSvg(p: Vec2): { x: number; y: number } {
  return {
    x: ((p.x - WORLD.minX) / (WORLD.maxX - WORLD.minX)) * SVG_W,
    y: ((p.z - WORLD.minZ) / (WORLD.maxZ - WORLD.minZ)) * SVG_H,
  };
}

function scaleX(w: number) {
  return (w / (WORLD.maxX - WORLD.minX)) * SVG_W;
}
function scaleZ(d: number) {
  return (d / (WORLD.maxZ - WORLD.minZ)) * SVG_H;
}

function floorFill(floor: RoomDef["floor"]) {
  if (floor === "tile") return "url(#tileFloor)";
  if (floor === "stone") return "url(#stoneFloor)";
  if (floor === "deck") return "url(#deckFloor)";
  return "url(#woodFloor)";
}

function roomFurniture(r: RoomDef): ReactNode {
  const c = toSvg({ x: r.x, z: r.z });
  if (r.code === "MEETING") {
    return (
      <g opacity={0.75}>
        <ellipse
          cx={c.x}
          cy={c.y + 4}
          rx={scaleX((r.r || 2) * 0.48)}
          ry={scaleZ((r.r || 2) * 0.4)}
          fill="#8b6a42"
          stroke="#5c4630"
          strokeWidth={2}
        />
        <ellipse
          cx={c.x}
          cy={c.y + 4}
          rx={scaleX((r.r || 2) * 0.28)}
          ry={scaleZ((r.r || 2) * 0.22)}
          fill="#a67c52"
          opacity={0.55}
        />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const a = (deg * Math.PI) / 180;
          const rr = (r.r || 2) * 0.74;
          const p = toSvg({
            x: r.x + Math.cos(a) * rr,
            z: r.z + Math.sin(a) * rr * 0.88,
          });
          return (
            <ellipse
              key={deg}
              cx={p.x}
              cy={p.y}
              rx={7.5}
              ry={5.5}
              fill="#d9e2ea"
              stroke="#8aa0b0"
              strokeWidth={1.1}
            />
          );
        })}
      </g>
    );
  }
  if (r.code === "EXEC_HR") {
    return (
      <g opacity={0.7}>
        <ellipse
          cx={c.x}
          cy={c.y + 10}
          rx={scaleX((r.r || 2) * 0.52)}
          ry={scaleZ((r.r || 2) * 0.36)}
          fill="#c9b496"
          stroke="#a89070"
          strokeWidth={1.2}
        />
        <rect
          x={c.x - 26}
          y={c.y - 16}
          width={52}
          height={18}
          rx={5}
          fill="#7a5c38"
          stroke="#4a3824"
          strokeWidth={1.4}
        />
        <rect x={c.x - 10} y={c.y - 28} width={20} height={12} rx={2} fill="#1e293b" opacity={0.55} />
      </g>
    );
  }
  if (r.code === "LOUNGE" || r.shape === "hub") {
    const sofaA = toSvg({ x: r.x - 1.5, z: r.z - 0.15 });
    const sofaB = toSvg({ x: r.x + 0.95, z: r.z + 0.95 });
    const chair = toSvg({ x: r.x + 1.7, z: r.z - 1.05 });
    const table = toSvg({ x: r.x - 0.05, z: r.z + 0.2 });
    return (
      <g opacity={0.82}>
        <path
          d={`M ${c.x - scaleX(2.85)} ${c.y - scaleZ(0.9)}
              A ${scaleX(3.1)} ${scaleZ(3.1)} 0 0 1 ${c.x + scaleX(2.0)} ${c.y + scaleZ(2.15)}`}
          fill="none"
          stroke="#b9a48a"
          strokeWidth={16}
          strokeLinecap="round"
          opacity={0.55}
        />
        <rect
          x={sofaA.x}
          y={sofaA.y}
          width={scaleX(2.35)}
          height={scaleZ(0.9)}
          rx={12}
          fill="#cfc3b0"
          stroke="#9a8a72"
          strokeWidth={1.3}
        />
        <rect
          x={sofaB.x}
          y={sofaB.y}
          width={scaleX(1.55)}
          height={scaleZ(0.8)}
          rx={12}
          fill="#cfc3b0"
          stroke="#9a8a72"
          strokeWidth={1.3}
        />
        <ellipse
          cx={chair.x}
          cy={chair.y}
          rx={12}
          ry={10}
          fill="#ddd4c6"
          stroke="#9a8a72"
          strokeWidth={1}
        />
        <rect
          x={table.x - 16}
          y={table.y - 9}
          width={32}
          height={18}
          rx={4}
          fill="#8b6a42"
          stroke="#5c4630"
          strokeWidth={1.2}
        />
        <circle cx={table.x - 28} cy={table.y - 22} r={10} fill="#5f8f62" opacity={0.75} />
        <circle cx={table.x + 34} cy={table.y + 18} r={8} fill="#4f7a55" opacity={0.7} />
      </g>
    );
  }
  if (r.code === "KITCHEN") {
    const a = toSvg({ x: r.x - (r.w || 2) * 0.35, z: r.z - (r.d || 2) * 0.28 });
    return (
      <g opacity={0.65}>
        <rect
          x={a.x}
          y={a.y}
          width={scaleX((r.w || 3) * 0.72)}
          height={scaleZ(0.5)}
          rx={2}
          fill="#e8eef2"
          stroke="#9aa8b4"
          strokeWidth={1.1}
        />
        <rect
          x={a.x}
          y={a.y + scaleZ(0.85)}
          width={scaleX(0.55)}
          height={scaleZ((r.d || 2) * 0.48)}
          rx={2}
          fill="#e8eef2"
          stroke="#9aa8b4"
          strokeWidth={1.1}
        />
        <circle cx={a.x + scaleX(0.9)} cy={a.y + scaleZ(0.25)} r={4} fill="#7eb8d4" opacity={0.7} />
      </g>
    );
  }
  if (r.shape === "balcony" || r.code === "RECEPTION") {
    const desk = toSvg({ x: r.x + 0.15, z: r.z });
    const plantN = toSvg({ x: r.x + 0.7, z: r.z - 2.0 });
    const plantS = toSvg({ x: r.x + 0.7, z: r.z + 2.0 });
    return (
      <g opacity={0.85}>
        <rect
          x={desk.x - 10}
          y={desk.y - scaleZ(1.5)}
          width={scaleX(0.85)}
          height={scaleZ(3.0)}
          rx={4}
          fill="#6b5340"
          stroke="#3d3228"
          strokeWidth={1.2}
        />
        <circle cx={plantN.x} cy={plantN.y} r={11} fill="#5f8f62" opacity={0.8} />
        <circle cx={plantS.x} cy={plantS.y} r={9} fill="#4f7a55" opacity={0.75} />
        <rect
          x={desk.x - 28}
          y={desk.y - 8}
          width={18}
          height={16}
          rx={3}
          fill="#1e293b"
          opacity={0.45}
        />
      </g>
    );
  }
  if (r.shape === "circle") {
    return (
      <g opacity={0.6}>
        <ellipse
          cx={c.x}
          cy={c.y + 5}
          rx={scaleX((r.r || 2) * 0.58)}
          ry={scaleZ((r.r || 2) * 0.5)}
          fill="#c9b496"
          stroke="#a89070"
          strokeWidth={1.1}
        />
        <rect
          x={c.x - 18}
          y={c.y - 2}
          width={36}
          height={15}
          rx={3}
          fill="#243044"
          opacity={0.4}
        />
      </g>
    );
  }
  return (
    <g opacity={0.55}>
      <rect
        x={c.x - 20}
        y={c.y - 5}
        width={40}
        height={15}
        rx={3}
        fill="#243044"
        opacity={0.4}
      />
      <rect x={c.x - 8} y={c.y - 16} width={16} height={10} rx={1.5} fill="#0f172a" opacity={0.45} />
    </g>
  );
}

function roomLabel(
  x: number,
  y: number,
  label: string,
  featured: boolean,
  accent?: string
) {
  const w = Math.max(96, label.length * 8.5);
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - 10}
        width={w}
        height={featured ? 28 : 18}
        rx={7}
        fill="#1a2330"
        opacity={0.82}
        filter="url(#softShadow)"
      />
      <text
        x={x}
        y={y + 3}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={featured ? 11 : 10}
        fontWeight={800}
        fontFamily="var(--font-display)"
      >
        {label}
      </text>
      {featured && (
        <text
          x={x}
          y={y + 14}
          textAnchor="middle"
          fill={accent || "#c4a35a"}
          fontSize={8}
          fontWeight={700}
        >
          ★ بارز
        </text>
      )}
    </g>
  );
}

function glassMullions(cx: number, cy: number, rx: number, ry: number, count = 8) {
  const nodes: ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const x2 = cx + Math.cos(a) * rx;
    const y2 = cy + Math.sin(a) * ry;
    nodes.push(
      <line
        key={i}
        x1={cx}
        y1={cy}
        x2={x2}
        y2={y2}
        stroke="#d7e8f2"
        strokeWidth={1.1}
        opacity={0.35}
      />
    );
  }
  return nodes;
}

function renderRoom(r: RoomDef) {
  const c = toSvg({ x: r.x, z: r.z });
  const featured = FEATURED_CODES.has(r.code) || !!r.featured;
  const stroke = featured ? r.color : "#6d7a86";
  const strokeW = featured ? 3.4 : 2.4;

  if (r.shape === "balcony") {
    const rx = scaleX(r.r || 2.6);
    const ry = scaleZ((r.d || 5.5) / 2);
    const bodyW = scaleX((r.w || 3.4) * 0.95);
    return (
      <g key={r.code} filter="url(#softShadow)">
        {/* Balcony deck slab */}
        <path
          d={`M ${c.x + bodyW * 0.15} ${c.y - ry}
              Q ${c.x - rx * 1.05} ${c.y - ry * 0.55} ${c.x - rx * 1.05} ${c.y}
              Q ${c.x - rx * 1.05} ${c.y + ry * 0.55} ${c.x + bodyW * 0.15} ${c.y + ry}
              Q ${c.x + bodyW * 0.55} ${c.y + ry * 0.35} ${c.x + bodyW * 0.55} ${c.y}
              Q ${c.x + bodyW * 0.55} ${c.y - ry * 0.35} ${c.x + bodyW * 0.15} ${c.y - ry}
              Z`}
          fill={floorFill(r.floor)}
          stroke={stroke}
          strokeWidth={strokeW}
        />
        {/* Glass railing arc */}
        <path
          className="glass-shimmer"
          d={`M ${c.x + bodyW * 0.05} ${c.y - ry * 0.92}
              Q ${c.x - rx * 0.92} ${c.y - ry * 0.5} ${c.x - rx * 0.92} ${c.y}
              Q ${c.x - rx * 0.92} ${c.y + ry * 0.5} ${c.x + bodyW * 0.05} ${c.y + ry * 0.92}`}
          fill="none"
          stroke="url(#glassStroke)"
          strokeWidth={9}
          strokeLinecap="round"
          opacity={0.9}
        />
        <path
          d={`M ${c.x + bodyW * 0.05} ${c.y - ry * 0.92}
              Q ${c.x - rx * 0.92} ${c.y - ry * 0.5} ${c.x - rx * 0.92} ${c.y}
              Q ${c.x - rx * 0.92} ${c.y + ry * 0.5} ${c.x + bodyW * 0.05} ${c.y + ry * 0.92}`}
          fill="none"
          stroke="#f0f7fb"
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.55}
        />
        {/* Soft balcony glow */}
        <ellipse
          className="balcony-glow"
          cx={c.x - rx * 0.35}
          cy={c.y}
          rx={rx * 0.7}
          ry={ry * 0.55}
          fill="#c4a35a"
          opacity={0.12}
        />
        {roomFurniture(r)}
        {roomLabel(c.x - rx * 0.2, c.y - ry - 14, r.label, true, r.color)}
      </g>
    );
  }

  if (r.shape === "circle" || r.shape === "hub") {
    const rx = scaleX(r.r || 2);
    const ry = scaleZ(r.r || 2);
    return (
      <g key={r.code} filter="url(#softShadow)">
        {/* Outer structural ring */}
        <ellipse
          cx={c.x}
          cy={c.y}
          rx={rx + 4}
          ry={ry + 4}
          fill="#3d4450"
          opacity={0.22}
        />
        <ellipse
          cx={c.x}
          cy={c.y}
          rx={rx}
          ry={ry}
          fill={floorFill(r.floor)}
          stroke={stroke}
          strokeWidth={strokeW}
        />
        {/* Frosted glass wall ring */}
        <ellipse
          className={r.glassArc ? "glass-shimmer" : undefined}
          cx={c.x}
          cy={c.y}
          rx={rx - 3}
          ry={ry - 3}
          fill="url(#glassFill)"
          stroke="url(#glassStroke)"
          strokeWidth={r.shape === "hub" ? 11 : 7}
          opacity={r.shape === "hub" ? 0.35 : 0.55}
        />
        {r.glassArc && (
          <>
            {glassMullions(c.x, c.y, rx - 6, ry - 6, 7)}
            <path
              d={`M ${c.x - rx * 0.78} ${c.y - ry * 0.5}
                  A ${rx * 0.98} ${ry * 0.98} 0 0 1 ${c.x + rx * 0.88} ${c.y - ry * 0.12}`}
              fill="none"
              stroke="#f4fbff"
              strokeWidth={3.5}
              strokeLinecap="round"
              opacity={0.65}
            />
          </>
        )}
        {r.shape === "hub" && (
          <ellipse
            cx={c.x}
            cy={c.y}
            rx={rx - 18}
            ry={ry - 18}
            fill="none"
            stroke="#b9a48a"
            strokeWidth={10}
            strokeDasharray="28 14"
            opacity={0.45}
          />
        )}
        {roomFurniture(r)}
        {roomLabel(c.x, c.y - ry - 12, r.label, featured, r.color)}
      </g>
    );
  }

  const w = scaleX(r.w || 3);
  const h = scaleZ(r.d || 3);
  const x = c.x - w / 2;
  const y = c.y - h / 2;
  const round = Math.min(22, Math.min(w, h) * 0.22);
  return (
    <g key={r.code} filter="url(#softShadow)">
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={round}
        fill={floorFill(r.floor)}
        stroke={stroke}
        strokeWidth={strokeW}
      />
      <rect
        x={x + 5}
        y={y + 5}
        width={Math.max(0, w - 10)}
        height={Math.max(0, h - 10)}
        rx={Math.max(6, round - 6)}
        fill="none"
        stroke="#8aa0b0"
        strokeWidth={3.5}
        opacity={0.35}
      />
      {roomFurniture(r)}
      {roomLabel(c.x, y - 12, r.label, featured, r.color)}
    </g>
  );
}

type Props = {
  children?: ReactNode;
  showLegend?: boolean;
  className?: string;
};

/** Architectural organic plan — walnut pods, frosted glass, reception balcony. */
export default function ArchitecturalFloor({ children, showLegend = true, className }: Props) {
  const hub = toSvg(HUB);
  const envelope = {
    cx: toSvg({ x: BUILDING.cx, z: BUILDING.cz }).x,
    cy: toSvg({ x: BUILDING.cx, z: BUILDING.cz }).y,
    rx: scaleX(BUILDING.rx),
    ry: scaleZ(BUILDING.rz),
  };

  return (
    <div className={`relative h-full min-h-[480px] w-full overflow-hidden ${className || ""}`}>
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="h-full w-full"
        role="img"
        aria-label="مخطط المكتب المعماري المنحني"
      >
        <defs>
          <pattern id="woodFloor" width="36" height="12" patternUnits="userSpaceOnUse">
            <rect width="36" height="12" fill="#a67c52" />
            <path d="M0 12 H36" stroke="#7a5a38" strokeWidth="1.1" opacity={0.9} />
            <path d="M0 6 H36" stroke="#b8956c" strokeWidth="0.7" opacity={0.5} />
            <path d="M10 0 V12" stroke="#8b6a42" strokeWidth="0.45" opacity={0.3} />
            <path d="M24 0 V12" stroke="#8b6a42" strokeWidth="0.4" opacity={0.22} />
            <path d="M3 1 Q 8 3 14 1" fill="none" stroke="#c4a574" strokeWidth="0.4" opacity={0.25} />
          </pattern>
          <radialGradient id="windowLight" cx="30%" cy="20%" r="70%">
            <stop offset="0%" stopColor="#fff8e8" stopOpacity="0.55" />
            <stop offset="45%" stopColor="#e8f0f6" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <pattern id="deckFloor" width="14" height="28" patternUnits="userSpaceOnUse">
            <rect width="14" height="28" fill="#8f7350" />
            <path d="M14 0 V28" stroke="#6f583c" strokeWidth="1.2" opacity={0.7} />
            <path d="M7 0 V28" stroke="#a08460" strokeWidth="0.5" opacity={0.35} />
          </pattern>
          <pattern id="tileFloor" width="20" height="20" patternUnits="userSpaceOnUse">
            <rect width="20" height="20" fill="#e4e9ee" />
            <path d="M20 0 H0 V20" fill="none" stroke="#c5ced6" strokeWidth="0.8" />
          </pattern>
          <pattern id="stoneFloor" width="18" height="18" patternUnits="userSpaceOnUse">
            <rect width="18" height="18" fill="#cfc7ba" />
            <path d="M18 0 H0 V18" fill="none" stroke="#b5ad9e" strokeWidth="0.85" />
          </pattern>
          <linearGradient id="siteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9aa8b4" />
            <stop offset="45%" stopColor="#b8c2cb" />
            <stop offset="100%" stopColor="#8f9ba6" />
          </linearGradient>
          <radialGradient id="yardGlow" cx="42%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#d5dde4" />
            <stop offset="55%" stopColor="#b4bfc9" />
            <stop offset="100%" stopColor="#7f8c98" />
          </radialGradient>
          <linearGradient id="glassStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#eaf6fc" />
            <stop offset="45%" stopColor="#7eb8d4" />
            <stop offset="100%" stopColor="#d7eef8" />
          </linearGradient>
          <linearGradient id="glassFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d7eef8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#7eb8d4" stopOpacity="0.12" />
          </linearGradient>
          <filter id="softShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#1e293b" floodOpacity="0.28" />
          </filter>
          <marker id="arrowTip" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#c4a35a" />
          </marker>
        </defs>

        {/* Cool architectural site with soft daylight */}
        <rect width={SVG_W} height={SVG_H} fill="url(#yardGlow)" />
        <rect width={SVG_W} height={SVG_H} fill="url(#windowLight)" />
        <ellipse
          cx={envelope.cx}
          cy={envelope.cy + 18}
          rx={envelope.rx + 40}
          ry={envelope.ry + 28}
          fill="#6d7a86"
          opacity={0.12}
        />

        {/* Organic building envelope with thick graphite wall */}
        <ellipse
          cx={envelope.cx}
          cy={envelope.cy}
          rx={envelope.rx + 6}
          ry={envelope.ry + 6}
          fill="#3d4450"
          opacity={0.35}
        />
        <ellipse
          cx={envelope.cx}
          cy={envelope.cy}
          rx={envelope.rx}
          ry={envelope.ry}
          fill="url(#siteGrad)"
          stroke="#2c333c"
          strokeWidth={7}
          filter="url(#softShadow)"
        />
        <ellipse
          cx={envelope.cx}
          cy={envelope.cy}
          rx={envelope.rx - 10}
          ry={envelope.ry - 10}
          fill="#c5cdd4"
          stroke="#8aa0b0"
          strokeWidth={2}
          opacity={0.55}
        />

        {/* Warm corridor bands through the hub */}
        <path
          d={`M ${toSvg({ x: -10.2, z: -0.2 }).x} ${toSvg({ x: -10.2, z: -0.2 }).y}
              Q ${hub.x - 36} ${hub.y - 8} ${hub.x} ${hub.y}
              Q ${hub.x + 90} ${hub.y - 28} ${toSvg({ x: 6.8, z: -5.3 }).x} ${toSvg({ x: 6.8, z: -5.3 }).y}`}
          fill="none"
          stroke="#a89070"
          strokeWidth={30}
          strokeLinecap="round"
          opacity={0.28}
        />
        <path
          d={`M ${hub.x} ${hub.y}
              Q ${hub.x + 18} ${hub.y + 78} ${toSvg({ x: -1.5, z: 6.35 }).x} ${toSvg({ x: -1.5, z: 6.35 }).y}`}
          fill="none"
          stroke="#a89070"
          strokeWidth={26}
          strokeLinecap="round"
          opacity={0.24}
        />

        {PLAN_ROOMS.filter((r) => r.shape === "hub").map(renderRoom)}
        {PLAN_ROOMS.filter((r) => r.shape !== "hub").map(renderRoom)}

        {Object.entries(PLAN_DESKS).map(([name, p]) => {
          const s = toSvg(p);
          return (
            <rect
              key={name}
              x={s.x - 8}
              y={s.y - 3}
              width={16}
              height={8}
              rx={2}
              fill="#1e293b"
              opacity={0.2}
            />
          );
        })}

        <g>
          <rect
            x={toSvg({ x: -12.0, z: -4.5 }).x - 42}
            y={toSvg({ x: -12.0, z: -4.5 }).y - 12}
            width={84}
            height={20}
            rx={6}
            fill="#1a2330"
            opacity={0.7}
          />
          <text
            x={toSvg({ x: -12.0, z: -4.5 }).x}
            y={toSvg({ x: -12.0, z: -4.5 }).y + 2}
            textAnchor="middle"
            fill="#f4f1ea"
            fontSize={11}
            fontWeight={800}
            fontFamily="var(--font-display)"
          >
            مدخل الاستقبال
          </text>
          <path
            d={`M ${toSvg({ x: -12.0, z: -4.1 }).x} ${toSvg({ x: -12.0, z: -4.1 }).y}
                L ${toSvg({ x: -11.2, z: -2.6 }).x} ${toSvg({ x: -11.2, z: -2.6 }).y}`}
            stroke="#c4a35a"
            strokeWidth={2.5}
            markerEnd="url(#arrowTip)"
          />
        </g>

        {children}
      </svg>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex flex-wrap gap-2 text-[10px] text-[#2c333c]">
          <span className="rounded-lg bg-[#d5dde4]/92 px-2.5 py-1 shadow-sm backdrop-blur">
            مخطط معماري · زجاج منحني · شرفة استقبال · خشب جوز
          </span>
          <span className="rounded-lg bg-[#c4a35a]/25 px-2.5 py-1 text-[#5c4630]">
            ★ إدارة · قانوني · جودة · استقبال · تواصل
          </span>
        </div>
      )}
    </div>
  );
}
