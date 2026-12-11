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

export const WORLD = { minX: -13.2, maxX: 11.6, minZ: -11.2, maxZ: 9.0 };
export const SVG_W = 1080;
export const SVG_H = 820;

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
  return "url(#woodFloor)";
}

function roomFurniture(r: RoomDef): ReactNode {
  const c = toSvg({ x: r.x, z: r.z });
  if (r.code === "MEETING") {
    return (
      <g opacity={0.55}>
        <ellipse
          cx={c.x}
          cy={c.y + 6}
          rx={scaleX((r.r || 2) * 0.45)}
          ry={scaleZ((r.r || 2) * 0.38)}
          fill="#c4a574"
          stroke="#8b7355"
          strokeWidth={1.5}
        />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const a = (deg * Math.PI) / 180;
          const rr = (r.r || 2) * 0.72;
          const p = toSvg({
            x: r.x + Math.cos(a) * rr,
            z: r.z + Math.sin(a) * rr * 0.85,
          });
          return (
            <ellipse
              key={deg}
              cx={p.x}
              cy={p.y}
              rx={7}
              ry={5}
              fill="#ebe4d8"
              stroke="#b7a48a"
              strokeWidth={1}
            />
          );
        })}
      </g>
    );
  }
  if (r.code === "EXEC_HR") {
    return (
      <g opacity={0.55}>
        <ellipse
          cx={c.x}
          cy={c.y + 8}
          rx={scaleX((r.r || 2) * 0.5)}
          ry={scaleZ((r.r || 2) * 0.35)}
          fill="#e6d9c4"
          stroke="#d0bfa5"
          strokeWidth={1}
        />
        <rect
          x={c.x - 22}
          y={c.y - 18}
          width={44}
          height={16}
          rx={6}
          fill="#c4a574"
          stroke="#8b7355"
          strokeWidth={1.2}
        />
      </g>
    );
  }
  if (r.code === "LOUNGE" || r.shape === "hub") {
    // Sofa cluster like the living room
    const sofaA = toSvg({ x: r.x - 1.4, z: r.z - 0.2 });
    const sofaB = toSvg({ x: r.x + 0.9, z: r.z + 0.9 });
    const chair = toSvg({ x: r.x + 1.6, z: r.z - 1.0 });
    const table = toSvg({ x: r.x - 0.1, z: r.z + 0.15 });
    return (
      <g opacity={0.7}>
        <rect
          x={sofaA.x}
          y={sofaA.y}
          width={scaleX(2.2)}
          height={scaleZ(0.85)}
          rx={10}
          fill="#e8dfd0"
          stroke="#c4b49a"
          strokeWidth={1.2}
        />
        <rect
          x={sofaB.x}
          y={sofaB.y}
          width={scaleX(1.5)}
          height={scaleZ(0.75)}
          rx={10}
          fill="#e8dfd0"
          stroke="#c4b49a"
          strokeWidth={1.2}
        />
        <ellipse
          cx={chair.x}
          cy={chair.y}
          rx={11}
          ry={9}
          fill="#f0ebe3"
          stroke="#c4b49a"
          strokeWidth={1}
        />
        <rect
          x={table.x - 14}
          y={table.y - 8}
          width={28}
          height={16}
          rx={3}
          fill="#d9c4a0"
          stroke="#a89070"
          strokeWidth={1}
        />
        {/* Inner curved wall hint (C-shape) */}
        <path
          d={`M ${c.x - scaleX(2.6)} ${c.y - scaleZ(1.2)}
              A ${scaleX(2.8)} ${scaleZ(2.8)} 0 0 1 ${c.x + scaleX(1.8)} ${c.y + scaleZ(2.0)}`}
          fill="none"
          stroke="#d6c7b0"
          strokeWidth={14}
          strokeLinecap="round"
          opacity={0.85}
        />
      </g>
    );
  }
  if (r.code === "KITCHEN") {
    const a = toSvg({ x: r.x - (r.w || 2) * 0.35, z: r.z - (r.d || 2) * 0.25 });
    return (
      <g opacity={0.55}>
        <rect
          x={a.x}
          y={a.y}
          width={scaleX((r.w || 3) * 0.7)}
          height={scaleZ(0.55)}
          rx={2}
          fill="#f5f2ec"
          stroke="#c9bba8"
          strokeWidth={1}
        />
        <rect
          x={a.x}
          y={a.y + scaleZ(0.9)}
          width={scaleX(0.55)}
          height={scaleZ((r.d || 2) * 0.45)}
          rx={2}
          fill="#f5f2ec"
          stroke="#c9bba8"
          strokeWidth={1}
        />
      </g>
    );
  }
  if (r.code === "RECEPTION") {
    const bench = toSvg({ x: r.x - 0.9, z: r.z + 1.4 });
    const plant = toSvg({ x: r.x + 0.9, z: r.z - 1.8 });
    return (
      <g opacity={0.7}>
        <rect
          x={bench.x}
          y={bench.y}
          width={scaleX(1.8)}
          height={scaleZ(0.45)}
          rx={4}
          fill="#c4a574"
          stroke="#8b7355"
          strokeWidth={1}
        />
        <circle cx={plant.x} cy={plant.y} r={9} fill="#7d9b6e" opacity={0.7} />
        <circle cx={plant.x + 16} cy={plant.y + 18} r={7} fill="#6f8f62" opacity={0.65} />
      </g>
    );
  }
  // Generic circular pod: rug + desk
  if (r.shape === "circle") {
    return (
      <g opacity={0.5}>
        <ellipse
          cx={c.x}
          cy={c.y + 4}
          rx={scaleX((r.r || 2) * 0.55)}
          ry={scaleZ((r.r || 2) * 0.48)}
          fill="#e6d9c4"
          stroke="#d0bfa5"
          strokeWidth={1}
        />
        <rect
          x={c.x - 16}
          y={c.y - 4}
          width={32}
          height={14}
          rx={3}
          fill="#1e293b"
          opacity={0.35}
        />
      </g>
    );
  }
  // Rect rooms: simple desks
  return (
    <g opacity={0.45}>
      <rect
        x={c.x - 18}
        y={c.y - 6}
        width={36}
        height={14}
        rx={3}
        fill="#1e293b"
        opacity={0.35}
      />
    </g>
  );
}

function renderRoom(r: RoomDef) {
  const c = toSvg({ x: r.x, z: r.z });
  const featured = FEATURED_CODES.has(r.code) || r.featured;
  const stroke = featured ? r.color : "#a89880";
  const strokeW = featured ? 3.2 : 2.2;

  if (r.shape === "circle" || r.shape === "hub") {
    const rx = scaleX(r.r || 2);
    const ry = scaleZ(r.r || 2);
    return (
      <g key={r.code} filter="url(#softShadow)">
        <ellipse
          cx={c.x}
          cy={c.y}
          rx={rx}
          ry={ry}
          fill={floorFill(r.floor)}
          stroke={stroke}
          strokeWidth={strokeW}
        />
        {/* Inner wall ring */}
        <ellipse
          cx={c.x}
          cy={c.y}
          rx={rx - 5}
          ry={ry - 5}
          fill="none"
          stroke="#d8cbb8"
          strokeWidth={r.shape === "hub" ? 10 : 4}
          opacity={0.55}
        />
        {r.glassArc && (
          <path
            d={`M ${c.x - rx * 0.75} ${c.y - ry * 0.55}
                A ${rx * 0.95} ${ry * 0.95} 0 0 1 ${c.x + rx * 0.85} ${c.y - ry * 0.15}`}
            fill="none"
            stroke="#9ec5d8"
            strokeWidth={7}
            strokeLinecap="round"
            opacity={0.75}
          />
        )}
        {roomFurniture(r)}
        <text
          x={c.x}
          y={c.y - ry + 22}
          textAnchor="middle"
          fill="#4a4035"
          fontSize={featured ? 13 : 11}
          fontWeight={800}
        >
          {r.label}
        </text>
        {featured && (
          <text
            x={c.x}
            y={c.y - ry + 36}
            textAnchor="middle"
            fill={r.color}
            fontSize={10}
            fontWeight={700}
          >
            ★ قسم بارز
          </text>
        )}
      </g>
    );
  }

  const w = scaleX(r.w || 3);
  const h = scaleZ(r.d || 3);
  const x = c.x - w / 2;
  const y = c.y - h / 2;
  return (
    <g key={r.code} filter="url(#softShadow)">
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r.code === "RECEPTION" ? 8 : 6}
        fill={floorFill(r.floor)}
        stroke={stroke}
        strokeWidth={strokeW}
      />
      <rect
        x={x + 4}
        y={y + 4}
        width={Math.max(0, w - 8)}
        height={Math.max(0, h - 8)}
        rx={4}
        fill="none"
        stroke="#d8cbb8"
        strokeWidth={2}
        opacity={0.45}
      />
      {roomFurniture(r)}
      <text
        x={c.x}
        y={y + 18}
        textAnchor="middle"
        fill="#4a4035"
        fontSize={featured ? 12 : 11}
        fontWeight={800}
      >
        {r.label}
      </text>
    </g>
  );
}

type Props = {
  children?: ReactNode;
  showLegend?: boolean;
  className?: string;
};

/** Organic curved office plan — wood pods, glass arcs, central living hub. */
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
        aria-label="مخطط المكتب المنحني من الأعلى"
      >
        <defs>
          <pattern id="woodFloor" width="28" height="10" patternUnits="userSpaceOnUse">
            <rect width="28" height="10" fill="#e8dcc8" />
            <path d="M0 10 H28" stroke="#d5c4a8" strokeWidth="0.8" opacity="0.7" />
            <path d="M0 5 H28" stroke="#dfd0b8" strokeWidth="0.5" opacity="0.45" />
          </pattern>
          <pattern id="tileFloor" width="22" height="22" patternUnits="userSpaceOnUse">
            <rect width="22" height="22" fill="#efeae2" />
            <path d="M22 0 H0 V22" fill="none" stroke="#ddd4c6" strokeWidth="0.7" />
          </pattern>
          <pattern id="stoneFloor" width="18" height="18" patternUnits="userSpaceOnUse">
            <rect width="18" height="18" fill="#d9d2c5" />
            <path d="M18 0 H0 V18" fill="none" stroke="#c5bbaa" strokeWidth="0.8" />
          </pattern>
          <radialGradient id="yardGlow" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#f7f1e6" />
            <stop offset="55%" stopColor="#ebe2d2" />
            <stop offset="100%" stopColor="#cfc3ae" />
          </radialGradient>
          <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1.6" floodColor="#6b5b4a" floodOpacity="0.22" />
          </filter>
        </defs>

        {/* Soft site background */}
        <rect width={SVG_W} height={SVG_H} fill="url(#yardGlow)" />

        {/* Organic building envelope */}
        <ellipse
          cx={envelope.cx}
          cy={envelope.cy}
          rx={envelope.rx}
          ry={envelope.ry}
          fill="#f3ebe0"
          stroke="#8b7355"
          strokeWidth={5}
          filter="url(#softShadow)"
        />
        <ellipse
          cx={envelope.cx}
          cy={envelope.cy}
          rx={envelope.rx - 8}
          ry={envelope.ry - 8}
          fill="#efe6d8"
          stroke="#d8cbb8"
          strokeWidth={2}
          opacity={0.9}
        />

        {/* Curved connector paths (warm corridor bands) */}
        <path
          d={`M ${toSvg({ x: -10.2, z: -0.4 }).x} ${toSvg({ x: -10.2, z: -0.4 }).y}
              Q ${hub.x - 40} ${hub.y - 10} ${hub.x} ${hub.y}
              Q ${hub.x + 80} ${hub.y - 30} ${toSvg({ x: 6.6, z: -5.2 }).x} ${toSvg({ x: 6.6, z: -5.2 }).y}`}
          fill="none"
          stroke="#e2d5c0"
          strokeWidth={28}
          strokeLinecap="round"
          opacity={0.85}
        />
        <path
          d={`M ${hub.x} ${hub.y}
              Q ${hub.x + 20} ${hub.y + 70} ${toSvg({ x: -1.6, z: 6.2 }).x} ${toSvg({ x: -1.6, z: 6.2 }).y}`}
          fill="none"
          stroke="#e2d5c0"
          strokeWidth={24}
          strokeLinecap="round"
          opacity={0.8}
        />

        {/* Rooms: hub first (under), then others */}
        {PLAN_ROOMS.filter((r) => r.shape === "hub").map(renderRoom)}
        {PLAN_ROOMS.filter((r) => r.shape !== "hub").map(renderRoom)}

        {/* Tiny desk markers for occupied spots */}
        {Object.entries(PLAN_DESKS).map(([name, p]) => {
          const s = toSvg(p);
          return (
            <rect
              key={name}
              x={s.x - 7}
              y={s.y - 3}
              width={14}
              height={7}
              rx={1.5}
              fill="#2a3340"
              opacity={0.22}
            />
          );
        })}

        {/* Entrance caption near balcony */}
        <text
          x={toSvg({ x: -10.2, z: -3.6 }).x}
          y={toSvg({ x: -10.2, z: -3.6 }).y}
          textAnchor="middle"
          fill="#6b5b4a"
          fontSize={12}
          fontWeight={800}
        >
          مدخل الاستقبال
        </text>

        {children}
      </svg>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex flex-wrap gap-2 text-[10px] text-[#5c5346]">
          <span className="rounded-full bg-[#f7f1e6]/90 px-2 py-1 shadow">
            تصميم منحني · غرف دائرية · خشب وزجاج
          </span>
          <span className="rounded-full bg-[#efe2cc]/95 px-2 py-1 text-[#7a6548]">
            ★ إدارة · قانوني · جودة · استقبال · تواصل
          </span>
        </div>
      )}
    </div>
  );
}
