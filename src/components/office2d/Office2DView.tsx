"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AgentDTO, TaskDTO } from "@/lib/types";
import AvatarFigure from "./AvatarFigure";
import {
  MEETING_SEATS,
  RECEPTION,
  ROOMS,
  agentPhase,
  buildPath,
  deskFor,
  idleFor,
  loungeFor,
  type Vec2,
} from "./layout";

type Props = {
  agents: AgentDTO[];
  tasks?: TaskDTO[];
  selectedId: string | null;
  liveAttendeeIds: string[];
  liveActive: boolean;
  onSelect: (id: string) => void;
};

const WORLD = { minX: -12, maxX: 12.5, minZ: -11, maxZ: 9 };
const SVG_W = 960;
const SVG_H = 760;

function toSvg(p: Vec2): { x: number; y: number } {
  return {
    x: ((p.x - WORLD.minX) / (WORLD.maxX - WORLD.minX)) * SVG_W,
    y: ((p.z - WORLD.minZ) / (WORLD.maxZ - WORLD.minZ)) * SVG_H,
  };
}

function roomRect(code: string) {
  const r = ROOMS[code];
  if (!r) return null;
  const tl = toSvg({ x: r.x - r.w / 2, z: r.z - r.d / 2 });
  const br = toSvg({ x: r.x + r.w / 2, z: r.z + r.d / 2 });
  return { x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y, label: r.label, color: r.color };
}

function targetFor(
  agent: AgentDTO,
  liveSet: Set<string>,
  nowMs: number,
  meetingIndex: number,
  openTaskIds: Set<string>
): Vec2 {
  const phase = agentPhase(
    agent.status,
    liveSet.has(agent.id),
    nowMs,
    agent.id,
    agent.shiftStart,
    agent.shiftEnd,
    openTaskIds.has(agent.id)
  );
  if (phase === "meeting") return MEETING_SEATS[meetingIndex % MEETING_SEATS.length];
  if (phase === "pending") return RECEPTION;
  if (phase === "training") {
    const desk = deskFor(agent.name);
    return { x: desk.x, z: desk.z + 0.5 };
  }
  if (phase === "break") return loungeFor(agent.id);
  if (phase === "idle") return idleFor(agent.id);
  return deskFor(agent.name);
}

function stepToward(from: Vec2, to: Vec2, step: number): Vec2 {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dist = Math.hypot(dx, dz);
  if (dist <= step || dist < 0.01) return { ...to };
  return { x: from.x + (dx / dist) * step, z: from.z + (dz / dist) * step };
}

export default function Office2DView({
  agents,
  tasks = [],
  selectedId,
  liveAttendeeIds,
  liveActive,
  onSelect,
}: Props) {
  const liveSet = useMemo(() => new Set(liveAttendeeIds), [liveAttendeeIds]);
  const openTaskIds = useMemo(() => {
    const s = new Set<string>();
    for (const t of tasks) {
      if (
        t.assignedToId &&
        (t.status === "IN_PROGRESS" ||
          t.status === "PENDING" ||
          t.status === "AWAITING_CEO_APPROVAL")
      ) {
        s.add(t.assignedToId);
      }
    }
    return s;
  }, [tasks]);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const positions = useRef<Record<string, Vec2>>({});
  const paths = useRef<Record<string, Vec2[]>>({});
  const lastTarget = useRef<Record<string, string>>({});
  const [, setTick] = useState(0);

  useEffect(() => {
    const t = Date.now();
    let meetingIdx = 0;
    for (const a of agents) {
      if (!positions.current[a.id]) {
        positions.current[a.id] = deskFor(a.name);
      }
      const target = targetFor(a, liveSet, t, meetingIdx, openTaskIds);
      if (liveSet.has(a.id)) meetingIdx += 1;
      const key = `${target.x.toFixed(1)},${target.z.toFixed(1)}`;
      if (lastTarget.current[a.id] !== key) {
        paths.current[a.id] = buildPath(positions.current[a.id], target);
        lastTarget.current[a.id] = key;
      }
    }
    const ids = new Set(agents.map((a) => a.id));
    for (const id of Object.keys(positions.current)) {
      if (!ids.has(id)) {
        delete positions.current[id];
        delete paths.current[id];
        delete lastTarget.current[id];
      }
    }
  }, [agents, liveSet, openTaskIds]);

  // Soft motion ~12fps — only walk when target (phase) changes
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (ts: number) => {
      raf = requestAnimationFrame(loop);
      if (ts - last < 80) return;
      const dt = Math.min(0.2, (ts - last) / 1000);
      last = ts;
      const now = Date.now();
      setNowMs(now);

      let meetingIdx = 0;
      let moved = false;
      for (const a of agents) {
        const target = targetFor(a, liveSet, now, meetingIdx, openTaskIds);
        if (liveSet.has(a.id)) meetingIdx += 1;
        const key = `${target.x.toFixed(1)},${target.z.toFixed(1)}`;
        const cur = positions.current[a.id] || deskFor(a.name);

        if (lastTarget.current[a.id] !== key) {
          paths.current[a.id] = buildPath(cur, target);
          lastTarget.current[a.id] = key;
        }

        let path = paths.current[a.id];
        if (!path?.length) {
          paths.current[a.id] = buildPath(cur, target);
          path = paths.current[a.id];
        }

        if (path.length > 1) {
          const next = path[1];
          // Softer walking speed — not frantic
          const stepped = stepToward(cur, next, 1.6 * dt);
          positions.current[a.id] = stepped;
          if (Math.hypot(stepped.x - next.x, stepped.z - next.z) < 0.12) {
            path.shift();
            paths.current[a.id] = path;
          }
          moved = true;
        } else {
          positions.current[a.id] = cur;
        }
      }
      if (moved) setTick((n) => (n + 1) % 1000);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [agents, liveSet, openTaskIds]);

  const rooms = useMemo(
    () =>
      Object.keys(ROOMS)
        .map((code) => ({ code, ...roomRect(code)! }))
        .filter(Boolean),
    []
  );

  const hour = new Date(nowMs).getHours();

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-2xl border border-[var(--line)] bg-[#0f172a]">
      {liveActive && (
        <div className="absolute inset-x-0 top-0 z-10 bg-blue-600/90 px-3 py-1.5 text-center text-sm font-bold text-white">
          اجتماع مباشر — المختصون في غرفة الاجتماعات
        </div>
      )}
      <div className="absolute left-2 top-2 z-10 rounded bg-black/50 px-2 py-1 text-[10px] text-slate-300">
        تشغيل 24 ساعة · الساعة {String(hour).padStart(2, "0")}:00
      </div>

      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="h-full w-full"
        role="img"
        aria-label="محاكي المكتب ثنائي الأبعاد"
      >
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={SVG_W} height={SVG_H} fill="#0b1220" />
        <rect width={SVG_W} height={SVG_H} fill="url(#grid)" />

        {(() => {
          const a = toSvg({ x: -1.0, z: WORLD.minZ });
          const b = toSvg({ x: 1.0, z: WORLD.maxZ });
          return (
            <rect
              x={a.x}
              y={a.y}
              width={b.x - a.x}
              height={b.y - a.y}
              fill="#1e293b"
              opacity={0.9}
            />
          );
        })()}

        {rooms.map((r) => (
          <g key={r.code}>
            <rect
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              rx={10}
              fill={`${r.color}33`}
              stroke={r.color}
              strokeWidth={2}
            />
            <text
              x={r.x + r.w / 2}
              y={r.y + 16}
              textAnchor="middle"
              fill="#cbd5e1"
              fontSize={11}
              fontWeight={700}
            >
              {r.label}
            </text>
          </g>
        ))}

        {agents.map((a) => {
          const pos = positions.current[a.id] || deskFor(a.name);
          const { x, y } = toSvg(pos);
          const selected = a.id === selectedId;
          const phase = agentPhase(
            a.status,
            liveSet.has(a.id),
            nowMs,
            a.id,
            a.shiftStart,
            a.shiftEnd,
            openTaskIds.has(a.id)
          );
          return (
            <g
              key={a.id}
              transform={`translate(${x}, ${y})`}
              style={{ cursor: "pointer" }}
              onClick={() => onSelect(a.id)}
            >
              <AvatarFigure
                gender={a.gender}
                status={a.status}
                phase={phase}
                level={a.level}
                selected={selected}
                name={a.name}
              />
              <title>{`${a.name} · ${a.role} · ${phase} · مستوى ${a.level}`}</title>
            </g>
          );
        })}
      </svg>

      <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex flex-wrap gap-2 text-[10px] text-slate-300">
        <span className="rounded bg-black/40 px-2 py-1">محاكي 2D · حركات حسب الوردية</span>
        <span className="rounded bg-black/40 px-2 py-1">مكتب / استراحة / اجتماع / خارج الوردية</span>
        <span className="rounded bg-black/40 px-2 py-1">شارة ذهبية = مستوى النمو</span>
      </div>
    </div>
  );
}
