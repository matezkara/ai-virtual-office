"use client";

import { Crown } from "lucide-react";
import type { OrgNode } from "@/lib/types";
import { levelLabel } from "@/lib/schedule";

type Props = {
  nodes: OrgNode[];
  onSelect?: (id: string) => void;
};

export default function OrgChart({ nodes, onSelect }: Props) {
  const ceoReports = nodes.filter((n) => n.reportsTo === "CEO");
  const byBoss = (bossName: string) => nodes.filter((n) => n.reportsTo === bossName);

  return (
    <div className="space-y-4 p-2">
      <div className="text-center">
        <div className="inline-flex flex-col items-center rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-2">
          <span className="text-xs text-[var(--muted)]">الهيكل الوظيفي</span>
          <span className="text-lg font-black">المدير التنفيذي (CEO)</span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ceoReports.map((head) => (
          <div
            key={head.id}
            className="rounded-2xl border border-[var(--line)] bg-black/20 p-3"
          >
            <button
              type="button"
              className="mb-2 flex w-full items-start gap-2 text-right"
              onClick={() => onSelect?.(head.id)}
            >
              {head.isDepartmentHead && (
                <Crown className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              )}
              <div>
                <div className="font-bold">{head.name}</div>
                <div className="text-[11px] text-[var(--muted)]">{head.role}</div>
                <div className="mt-0.5 text-[10px] text-amber-200/80">
                  {levelLabel(head.level)} · مستوى {head.level}
                </div>
              </div>
            </button>
            <ul className="mr-3 space-y-1 border-r border-[var(--line)] pr-3">
              {byBoss(head.name).map((child) => (
                <li key={child.id}>
                  <button
                    type="button"
                    className="w-full rounded-lg px-1 py-0.5 text-right text-sm hover:bg-white/5"
                    onClick={() => onSelect?.(child.id)}
                  >
                    <span className="font-semibold">{child.name}</span>
                    <span className="mr-2 text-[10px] text-[var(--muted)]">{child.role}</span>
                  </button>
                  <ul className="mr-2 space-y-0.5 border-r border-[var(--line)]/60 pr-2">
                    {byBoss(child.name).map((g) => (
                      <li key={g.id}>
                        <button
                          type="button"
                          className="w-full rounded-lg px-1 py-0.5 text-right text-xs hover:bg-white/5"
                          onClick={() => onSelect?.(g.id)}
                        >
                          {g.name}
                          <span className="mr-1 text-[10px] text-[var(--muted)]">{g.role}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
