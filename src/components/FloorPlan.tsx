"use client";

import { useMemo } from "react";
import type { AgentDTO, DepartmentDTO } from "@/lib/types";
import { Crown } from "lucide-react";
import ArchitecturalFloor, { toSvg } from "./office2d/ArchitecturalFloor";
import { FEATURED_CODES } from "./office2d/planGeometry";
import { deskFor } from "./office2d/layout";

const statusColor: Record<string, string> = {
  ACTIVE: "#22c55e",
  BUSY: "#f59e0b",
  TRAINING: "#a78bfa",
  PENDING_APPROVAL: "#94a3b8",
};

type Props = {
  departments: DepartmentDTO[];
  agents: AgentDTO[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export default function FloorPlan({ departments, agents, selectedId, onSelect }: Props) {
  const featured = useMemo(
    () =>
      departments.filter((d) => FEATURED_CODES.has(d.code)).sort((a, b) =>
        a.name.localeCompare(b.name, "ar")
      ),
    [departments]
  );

  return (
    <div className="flex h-full min-h-[520px] flex-col gap-2">
      {/* Unmistakable department strip for Legal / Quality / Reception / Comms */}
      <div className="flex flex-wrap gap-2 px-1">
        {featured.map((d) => {
          const count = agents.filter(
            (a) => a.department?.code === d.code || a.departmentId === d.id
          ).length;
          return (
            <div
              key={d.id}
              className="flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-sm font-bold"
              style={{ borderColor: d.color, background: `${d.color}22` }}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
              <span style={{ color: d.color }}>{d.name}</span>
              <span className="text-[11px] font-normal text-[var(--muted)]">
                {d.managerRole || ""} · {count} موظف
              </span>
            </div>
          );
        })}
        {featured.length === 0 && (
          <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs text-amber-100">
            الأقسام الجديدة لم تُحمَّل بعد — حدّث الصفحة أو أعد تشغيل البذرة
          </div>
        )}
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-[var(--line)] bg-[#e8eef5]">
        <ArchitecturalFloor showLegend>
          {agents.map((a) => {
            const pos = deskFor(a.name);
            const { x, y } = toSvg(pos);
            const selected = a.id === selectedId;
            const color = a.department?.color || statusColor[a.status] || "#64748b";
            return (
              <g
                key={a.id}
                transform={`translate(${x}, ${y})`}
                style={{ cursor: "pointer" }}
                onClick={() => onSelect(a.id)}
              >
                {selected && (
                  <circle r={16} fill="none" stroke="#f59e0b" strokeWidth={2.5} />
                )}
                <circle
                  r={10}
                  fill={color}
                  stroke="#0f172a"
                  strokeWidth={FEATURED_CODES.has(a.department?.code || "") ? 2.5 : 1.5}
                />
                <text
                  y={-14}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontSize={10}
                  fontWeight={700}
                >
                  {a.name}
                </text>
                {a.isDepartmentHead && (
                  <text y={4} textAnchor="middle" fontSize={9} fill="#fbbf24">
                    ★
                  </text>
                )}
                <title>{`${a.name} · ${a.role} · ${a.department?.name || ""}`}</title>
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
