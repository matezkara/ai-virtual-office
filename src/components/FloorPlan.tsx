"use client";

import { useMemo } from "react";
import type { AgentDTO, DepartmentDTO, TaskDTO } from "@/lib/types";
import { Crown } from "lucide-react";
import { currentTaskFor } from "@/lib/staffView";
import ArchitecturalFloor, { toSvg } from "./office2d/ArchitecturalFloor";
import AvatarFigure from "./office2d/AvatarFigure";
import { FEATURED_CODES, wallLiftFor } from "./office2d/planGeometry";
import { deskFor } from "./office2d/layout";

type Props = {
  departments: DepartmentDTO[];
  agents: AgentDTO[];
  tasks?: TaskDTO[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export default function FloorPlan({
  departments,
  agents,
  tasks = [],
  selectedId,
  onSelect,
}: Props) {
  const featured = useMemo(
    () =>
      departments.filter((d) => FEATURED_CODES.has(d.code)).sort((a, b) =>
        a.name.localeCompare(b.name, "ar")
      ),
    [departments]
  );

  return (
    <div className="flex h-full min-h-[700px] flex-col gap-2">
      <div className="flex flex-wrap gap-2 px-1">
        {featured.map((d) => {
          const count = agents.filter(
            (a) => a.department?.code === d.code || a.departmentId === d.id
          ).length;
          return (
            <div
              key={d.id}
              className="flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-bold"
              style={{ borderColor: `${d.color}88`, background: `${d.color}18` }}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
              <span style={{ color: d.color }}>{d.name}</span>
              <span className="text-[11px] font-normal text-[var(--muted)]">
                {d.managerRole || ""} · {count} موظف
              </span>
            </div>
          );
        })}
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-[var(--line)] bg-[#9aa8b4]">
        <ArchitecturalFloor showLegend>
          {agents.map((a) => {
            const pos = deskFor(a.name);
            const { x, y } = toSvg(pos);
            const lift = wallLiftFor(pos);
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
                  phase={
                    a.status === "BUSY"
                      ? "desk"
                      : a.status === "TRAINING"
                        ? "training"
                        : a.status === "PENDING_APPROVAL"
                          ? "pending"
                          : "idle"
                  }
                  level={a.level}
                  selected={a.id === selectedId}
                  talking={a.id === selectedId}
                  name={a.name}
                  deptColor={a.department?.color || undefined}
                  role={a.role}
                  taskLabel={currentTaskFor(a.id, tasks)?.title || null}
                />
                <title>{`${a.name} · ${a.role} · ${currentTaskFor(a.id, tasks)?.title || "بدون مهمة"}`}</title>
              </g>
            );
          })}
        </ArchitecturalFloor>
      </div>

      <div className="flex flex-wrap gap-2 px-1 text-[11px] text-[var(--muted)]">
        {departments
          .filter((d) => d.code !== "SHARED")
          .map((d) => (
            <span key={d.id} className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: d.color }} />
              {d.name}
              {FEATURED_CODES.has(d.code) ? " ★" : ""}
            </span>
          ))}
        <span className="inline-flex items-center gap-1 text-amber-200/80">
          <Crown className="h-3 w-3" /> رئيس قسم
        </span>
      </div>
    </div>
  );
}
