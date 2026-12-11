"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export type TaskProgressState = {
  active: boolean;
  percent: number;
  label: string;
  etaSeconds: number;
  startedAt: number;
};

const STAGES: { at: number; label: string }[] = [
  { at: 0, label: "استلام المهمة…" },
  { at: 12, label: "تحليل المتطلبات…" },
  { at: 35, label: "صياغة المخرجات…" },
  { at: 62, label: "مراجعة الجودة…" },
  { at: 82, label: "التجهيز للتسليم…" },
  { at: 95, label: "لحظات أخيرة…" },
];

/** Typical Live AI task latency used for ETA + smooth progress. */
export const DEFAULT_TASK_ETA_SEC = 28;

export function makeTaskProgress(etaSeconds = DEFAULT_TASK_ETA_SEC): TaskProgressState {
  return {
    active: true,
    percent: 3,
    label: STAGES[0].label,
    etaSeconds,
    startedAt: Date.now(),
  };
}

export function tickTaskProgress(prev: TaskProgressState): TaskProgressState {
  if (!prev.active) return prev;
  const elapsed = (Date.now() - prev.startedAt) / 1000;
  const ratio = Math.min(0.94, elapsed / Math.max(8, prev.etaSeconds));
  // Ease toward 94% while waiting; never claim 100% until done.
  const percent = Math.max(prev.percent, Math.round(3 + ratio * 91));
  const stage = [...STAGES].reverse().find((s) => percent >= s.at) || STAGES[0];
  return {
    ...prev,
    percent,
    label: stage.label,
    active: true,
  };
}

export function remainingEta(p: TaskProgressState): number {
  const elapsed = (Date.now() - p.startedAt) / 1000;
  return Math.max(0, Math.ceil(p.etaSeconds - elapsed));
}

export function finishTaskProgress(prev: TaskProgressState | null): TaskProgressState | null {
  if (!prev) return null;
  return { ...prev, active: false, percent: 100, label: "اكتملت المهمة" };
}

type Props = {
  progress: TaskProgressState;
  agentName?: string;
};

export default function TaskProgressBar({ progress, agentName }: Props) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!progress.active) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 400);
    return () => clearInterval(id);
  }, [progress.active, progress.startedAt]);

  const live = progress.active ? tickTaskProgress(progress) : progress;
  const eta = remainingEta(live);

  return (
    <div className="border-b border-teal-500/25 bg-teal-500/10 px-3 py-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold text-teal-100">
          {live.active && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {agentName ? `${agentName} · ` : ""}
          {live.label}
        </span>
        <span className="tabular-nums text-teal-200/90">
          {live.percent}%
          {live.active ? ` · متبقي ≈ ${eta}ث` : ""}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-black/30">
        <div
          className="h-full rounded-full bg-gradient-to-l from-teal-400 to-amber-300 transition-[width] duration-300"
          style={{ width: `${live.percent}%` }}
        />
      </div>
      {live.active && (
        <div className="mt-1 text-[10px] text-[var(--muted)]">
          الوقت المتوقع للإنهاء:{" "}
          {new Date(live.startedAt + live.etaSeconds * 1000).toLocaleTimeString("ar", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </div>
      )}
    </div>
  );
}
