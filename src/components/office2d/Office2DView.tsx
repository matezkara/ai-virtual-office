"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AgentDTO, TaskDTO } from "@/lib/types";
import AvatarFigure from "./AvatarFigure";
import ArchitecturalFloor, { toSvg } from "./ArchitecturalFloor";
import { wallLiftFor } from "./planGeometry";
import { currentTaskFor } from "@/lib/staffView";
import {
  MEETING_SEATS,
  RECEPTION,
  agentPhase,
  buildPath,
  deskFor,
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
    return { x: desk.x, z: desk.z + 0.45 };
  }
  if (phase === "break") return loungeFor(agent.id);
  // Idle (on or off shift) and working: sit at own desk — no corridor packing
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
      if (!positions.current[a.id]) positions.current[a.id] = deskFor(a.name);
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
          const stepped = stepToward(cur, next, 1.55 * dt);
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

  const hour = new Date(nowMs).getHours();

  return (
    <div className="relative h-full min-h-[700px] w-full overflow-hidden rounded-2xl border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
      {liveActive && (
        <div className="absolute inset-x-0 top-0 z-10 bg-blue-600/90 px-3 py-1.5 text-center text-sm font-bold text-white">
          اجتماع مباشر — المختصون في غرفة الاجتماعات
        </div>
      )}
      <div className="absolute left-2 top-2 z-10 rounded-lg bg-[#1a2330]/75 px-2.5 py-1 text-[10px] text-[#e9eef5] shadow backdrop-blur">
        داخل المكتب · {String(hour).padStart(2, "0")}:00
      </div>

      <ArchitecturalFloor showLegend className="bg-[#9aa8b4]">
        {agents.map((a) => {
          const pos = positions.current[a.id] || deskFor(a.name);
          const { x, y } = toSvg(pos);
          const lift = wallLiftFor(pos);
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
              transform={`translate(${x}, ${y - lift})`}
              style={{ cursor: "pointer" }}
              onClick={() => onSelect(a.id)}
            >
              <AvatarFigure
                gender={a.gender}
                status={a.status}
                phase={phase}
                level={a.level}
                selected={selected}
                talking={selected}
                name={a.name}
                deptColor={a.department?.color || undefined}
                role={a.role}
                taskLabel={currentTaskFor(a.id, tasks)?.title || null}
              />
              <title>{`${a.name} · ${a.role} · ${currentTaskFor(a.id, tasks)?.title || phase}`}</title>
            </g>
          );
        })}
      </ArchitecturalFloor>
    </div>
  );
}
