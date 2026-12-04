"use client";

import type { AgentDTO, DepartmentDTO } from "@/lib/types";
import { Crown } from "lucide-react";
import { levelLabel } from "@/lib/schedule";

const ROOM_LAYOUT: { code: string; grid: string }[] = [
  { code: "EXEC_HR", grid: "col-span-2 row-span-2" },
  { code: "MARKETING", grid: "col-span-1 row-span-2" },
  { code: "COMMS", grid: "col-span-1 row-span-2" },
  { code: "RECEPTION", grid: "col-span-2 row-span-1" },
  { code: "INTEL", grid: "col-span-1 row-span-2" },
  { code: "CREATIVE", grid: "col-span-1 row-span-2" },
  { code: "LEGAL", grid: "col-span-1 row-span-2" },
  { code: "QUALITY", grid: "col-span-1 row-span-2" },
  { code: "FINANCE", grid: "col-span-2 row-span-1" },
  { code: "SHARED", grid: "col-span-2 row-span-1" },
];

const statusColor: Record<string, string> = {
  ACTIVE: "bg-emerald-500",
  BUSY: "bg-amber-500",
  TRAINING: "bg-violet-500",
  PENDING_APPROVAL: "bg-slate-400",
};

type Props = {
  departments: DepartmentDTO[];
  agents: AgentDTO[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export default function FloorPlan({ departments, agents, selectedId, onSelect }: Props) {
  return (
    <div className="grid h-full grid-cols-4 auto-rows-fr gap-3 p-2 min-h-[520px]">
      {ROOM_LAYOUT.map(({ code, grid }) => {
        const dept = departments.find((d) => d.code === code);
        const roomAgents = agents.filter(
          (a) => a.department?.code === code || a.departmentId === dept?.id
        );
        return (
          <div
            key={code}
            className={`panel relative flex flex-col overflow-hidden p-3 ${grid}`}
            style={{ boxShadow: `inset 0 0 0 2px ${dept?.color || "#334155"}33` }}
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-bold" style={{ color: dept?.color || "#93a4bd" }}>
                  {dept?.name || code}
                </div>
                {dept?.managerRole && (
                  <div className="text-[11px] text-[var(--muted)]">{dept.managerRole}</div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {roomAgents.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onSelect(a.id)}
                  className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 text-right transition ${
                    selectedId === a.id
                      ? "border-amber-400 bg-amber-400/10"
                      : "border-[var(--line)] hover:bg-white/5"
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${statusColor[a.status] || "bg-slate-500"}`}
                  />
                  <span className="text-sm font-semibold">{a.name}</span>
                  {a.isDepartmentHead && <Crown className="h-3.5 w-3.5 text-amber-400" />}
                  <span className="rounded bg-amber-400/15 px-1 text-[9px] text-amber-200">
                    L{a.level}
                  </span>
                  <span className="sr-only">{levelLabel(a.level)}</span>
                </button>
              ))}
              {roomAgents.length === 0 && (
                <span className="text-xs text-[var(--muted)]">مساحة مشتركة</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
