"use client";

import type { ReactNode } from "react";
import {
  BUILDING,
  CORRIDORS,
  FEATURED_CODES,
  PLAN_ROOMS,
  type RoomDef,
  type Vec2,
} from "./planGeometry";

export const WORLD = { minX: -12.2, maxX: 12.2, minZ: -11.0, maxZ: 9.2 };
export const SVG_W = 1000;
export const SVG_H = 780;

export function toSvg(p: Vec2): { x: number; y: number } {
  return {
    x: ((p.x - WORLD.minX) / (WORLD.maxX - WORLD.minX)) * SVG_W,
    y: ((p.z - WORLD.minZ) / (WORLD.maxZ - WORLD.minZ)) * SVG_H,
  };
}

function rectSvg(x: number, z: number, w: number, d: number) {
  const tl = toSvg({ x: x, z: z });
  const br = toSvg({ x: x + w, z: z + d });
  return { x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y };
}

function roomFloor(r: RoomDef) {
  return rectSvg(r.x - r.w / 2, r.z - r.d / 2, r.w, r.d);
}

function doorGap(r: RoomDef) {
  const gap = 1.1;
  const half = gap / 2;
  if (r.door === "s") {
    return rectSvg(r.x - half, r.z + r.d / 2 - 0.12, gap, 0.35);
  }
  if (r.door === "n") {
    return rectSvg(r.x - half, r.z - r.d / 2 - 0.23, gap, 0.35);
  }
  if (r.door === "e") {
    return rectSvg(r.x + r.w / 2 - 0.12, r.z - half, 0.35, gap);
  }
  return rectSvg(r.x - r.w / 2 - 0.23, r.z - half, 0.35, gap);
}

function deskFurniture(cx: number, cz: number, color: string, key: string) {
  const p = toSvg({ x: cx, z: cz });
  const desk = toSvg({ x: cx - 0.55, z: cz + 0.15 });
  const deskBr = toSvg({ x: cx + 0.55, z: cz + 0.55 });
  return (
    <g key={key} opacity={0.55}>
      <rect
        x={desk.x}
        y={desk.y}
        width={deskBr.x - desk.x}
        height={deskBr.y - desk.y}
        rx={2}
        fill="#1e293b"
        stroke={color}
        strokeWidth={1}
      />
      <rect x={p.x - 6} y={p.y + 2} width={12} height={5} rx={1} fill="#0ea5e9" opacity={0.35} />
    </g>
  );
}

type Props = {
  /** Extra SVG children (agents) drawn above the plan */
  children?: ReactNode;
  showLegend?: boolean;
  className?: string;
};

/** Believable orthographic top-down office plan: walls, corridors, labeled rooms. */
export default function ArchitecturalFloor({ children, showLegend = true, className }: Props) {
  const building = rectSvg(BUILDING.x, BUILDING.z, BUILDING.w, BUILDING.d);
  const vCorr = rectSvg(
    CORRIDORS.vertical.x,
    CORRIDORS.vertical.z,
    CORRIDORS.vertical.w,
    CORRIDORS.vertical.d
  );
  const hMid = rectSvg(
    CORRIDORS.horizontalMid.x,
    CORRIDORS.horizontalMid.z,
    CORRIDORS.horizontalMid.w,
    CORRIDORS.horizontalMid.d
  );
  const hSouth = rectSvg(
    CORRIDORS.horizontalSouth.x,
    CORRIDORS.horizontalSouth.z,
    CORRIDORS.horizontalSouth.w,
    CORRIDORS.horizontalSouth.d
  );

  return (
    <div className={`relative h-full min-h-[480px] w-full overflow-hidden ${className || ""}`}>
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="h-full w-full"
        role="img"
        aria-label="مخطط المكتب من الأعلى"
      >
        <defs>
          <pattern id="floor-hatch" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#cbd5e1" strokeWidth="0.6" opacity="0.25" />
          </pattern>
          <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="1.2" floodOpacity="0.25" />
          </filter>
        </defs>

        {/* Building exterior */}
        <rect width={SVG_W} height={SVG_H} fill="#e8eef5" />
        <rect
          x={building.x}
          y={building.y}
          width={building.w}
          height={building.h}
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth={5}
        />
        <rect
          x={building.x}
          y={building.y}
          width={building.w}
          height={building.h}
          fill="url(#floor-hatch)"
        />

        {/* Corridors */}
        <rect x={vCorr.x} y={vCorr.y} width={vCorr.w} height={vCorr.h} fill="#dbe3ee" />
        <rect x={hMid.x} y={hMid.y} width={hMid.w} height={hMid.h} fill="#dbe3ee" />
        <rect x={hSouth.x} y={hSouth.y} width={hSouth.w} height={hSouth.h} fill="#dbe3ee" />

        {/* Rooms */}
        {PLAN_ROOMS.map((r) => {
          const f = roomFloor(r);
          const door = doorGap(r);
          const featured = FEATURED_CODES.has(r.code) || r.featured;
          return (
            <g key={r.code} filter="url(#softShadow)">
              <rect
                x={f.x}
                y={f.y}
                width={f.w}
                height={f.h}
                fill={`${r.color}22`}
                stroke={r.color}
                strokeWidth={featured ? 3.5 : 2.2}
              />
              {/* Interior wall thickness illusion */}
              <rect
                x={f.x + 3}
                y={f.y + 3}
                width={Math.max(0, f.w - 6)}
                height={Math.max(0, f.h - 6)}
                fill="none"
                stroke="#0f172a"
                strokeWidth={0.8}
                opacity={0.25}
              />
              {/* Door opening (corridor color) */}
              <rect x={door.x} y={door.y} width={door.w} height={door.h} fill="#dbe3ee" />
              {/* Label */}
              <text
                x={f.x + f.w / 2}
                y={f.y + 18}
                textAnchor="middle"
                fill="#0f172a"
                fontSize={featured ? 13 : 11}
                fontWeight={800}
              >
                {r.label}
              </text>
              {featured && (
                <text
                  x={f.x + f.w / 2}
                  y={f.y + 32}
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
        })}

        {/* Sample desks inside rooms for architectural feel */}
        {PLAN_ROOMS.filter((r) => !["KITCHEN", "BATH", "MEETING", "LOUNGE"].includes(r.code)).map(
          (r) => {
            const desks: ReactNode[] = [];
            const cols = 2;
            const rows = r.code === "RECEPTION" ? 1 : 2;
            for (let row = 0; row < rows; row++) {
              for (let col = 0; col < cols; col++) {
                const dx = r.x - r.w * 0.22 + col * (r.w * 0.35);
                const dz = r.z - r.d * 0.15 + row * (r.d * 0.28);
                desks.push(deskFurniture(dx, dz, r.color, `${r.code}-${row}-${col}`));
              }
            }
            return desks;
          }
        )}

        {/* Meeting table */}
        {(() => {
          const t = toSvg({ x: -4.6, z: 5.5 });
          const b = toSvg({ x: -1.8, z: 6.9 });
          return (
            <ellipse
              cx={(t.x + b.x) / 2}
              cy={(t.y + b.y) / 2}
              rx={(b.x - t.x) / 2}
              ry={(b.y - t.y) / 2}
              fill="#334155"
              opacity={0.45}
            />
          );
        })()}

        {/* Lounge sofas */}
        {(() => {
          const a = toSvg({ x: 3.2, z: 5.2 });
          const b = toSvg({ x: 5.4, z: 5.9 });
          return (
            <rect
              x={a.x}
              y={a.y}
              width={b.x - a.x}
              height={b.y - a.y}
              rx={6}
              fill="#64748b"
              opacity={0.4}
            />
          );
        })()}

        {/* North entrance mark at reception */}
        {(() => {
          const a = toSvg({ x: -1.2, z: -10.35 });
          const b = toSvg({ x: 1.2, z: -9.9 });
          return (
            <g>
              <rect
                x={a.x}
                y={a.y}
                width={b.x - a.x}
                height={b.y - a.y}
                fill="#5b21b6"
                opacity={0.35}
              />
              <text
                x={(a.x + b.x) / 2}
                y={a.y - 4}
                textAnchor="middle"
                fill="#4c1d95"
                fontSize={11}
                fontWeight={800}
              >
                مدخل الاستقبال
              </text>
            </g>
          );
        })()}

        {children}
      </svg>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex flex-wrap gap-2 text-[10px] text-slate-700">
          <span className="rounded bg-white/80 px-2 py-1 shadow">مخطط علوي حقيقي · جدران وممرات وأبواب</span>
          <span className="rounded bg-violet-100 px-2 py-1 text-violet-900">★ قانوني · جودة · استقبال · تواصل</span>
        </div>
      )}
    </div>
  );
}
