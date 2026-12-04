"use client";

import type { AgentPhase } from "./layout";

type Props = {
  gender: string | null;
  status: string;
  phase: AgentPhase;
  level: number;
  selected: boolean;
  name: string;
};

const STATUS_FILL: Record<string, string> = {
  ACTIVE: "#22c55e",
  BUSY: "#f59e0b",
  TRAINING: "#a78bfa",
  PENDING_APPROVAL: "#94a3b8",
};

/** Simple humanoid SVG avatar — gender-aware, phase-aware pose, level badge. */
export default function AvatarFigure({
  gender,
  status,
  phase,
  level,
  selected,
  name,
}: Props) {
  const fill = STATUS_FILL[status] || "#64748b";
  const isFemale = gender === "female";
  const hair = isFemale ? "#4a2c2a" : "#1e293b";
  const shirt =
    phase === "meeting"
      ? "#3b82f6"
      : phase === "break"
        ? "#64748b"
        : phase === "idle"
          ? "#475569"
          : fill;
  const seated = phase === "desk" || phase === "meeting" || phase === "training";
  const yOff = seated ? 2 : 0;

  return (
    <g>
      {selected && (
        <circle r={20} fill="none" stroke="#fbbf24" strokeWidth={2.5} opacity={0.95} />
      )}

      {/* desk hint when working */}
      {phase === "desk" && (
        <rect x={-14} y={10} width={28} height={6} rx={1} fill="#334155" opacity={0.85} />
      )}

      {/* body */}
      <ellipse cx={0} cy={4 + yOff} rx={7} ry={9} fill={shirt} />
      {/* head */}
      <circle cx={0} cy={-8 + yOff} r={6.5} fill="#f5d0b0" />
      {/* hair */}
      {isFemale ? (
        <>
          <ellipse cx={0} cy={-10 + yOff} rx={7} ry={4} fill={hair} />
          <path
            d={`M ${-7} ${-8 + yOff} Q ${-9} ${0 + yOff} ${-5} ${4 + yOff}`}
            fill={hair}
          />
          <path
            d={`M ${7} ${-8 + yOff} Q ${9} ${0 + yOff} ${5} ${4 + yOff}`}
            fill={hair}
          />
        </>
      ) : (
        <ellipse cx={0} cy={-11 + yOff} rx={6.5} ry={3.2} fill={hair} />
      )}

      {/* arms — typing vs rest */}
      {phase === "desk" || phase === "training" ? (
        <>
          <line
            x1={-6}
            y1={2 + yOff}
            x2={-4}
            y2={10}
            stroke="#f5d0b0"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <line
            x1={6}
            y1={2 + yOff}
            x2={4}
            y2={10}
            stroke="#f5d0b0"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          {/* laptop glow */}
          <rect x={-6} y={8} width={12} height={3} rx={0.5} fill="#38bdf8" opacity={0.7} />
        </>
      ) : phase === "meeting" ? (
        <>
          <line
            x1={-5}
            y1={1 + yOff}
            x2={-10}
            y2={-2 + yOff}
            stroke="#f5d0b0"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <line
            x1={5}
            y1={1 + yOff}
            x2={10}
            y2={-2 + yOff}
            stroke="#f5d0b0"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <line
            x1={-6}
            y1={1 + yOff}
            x2={-8}
            y2={8 + yOff}
            stroke="#f5d0b0"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <line
            x1={6}
            y1={1 + yOff}
            x2={8}
            y2={8 + yOff}
            stroke="#f5d0b0"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </>
      )}

      {/* legs */}
      {seated ? (
        <>
          <line x1={-3} y1={12 + yOff} x2={-5} y2={16} stroke="#1e293b" strokeWidth={2.5} />
          <line x1={3} y1={12 + yOff} x2={5} y2={16} stroke="#1e293b" strokeWidth={2.5} />
        </>
      ) : (
        <>
          <line x1={-3} y1={12} x2={-4} y2={18} stroke="#1e293b" strokeWidth={2.5} />
          <line x1={3} y1={12} x2={4} y2={18} stroke="#1e293b" strokeWidth={2.5} />
        </>
      )}

      {/* growth / level badge */}
      <circle cx={10} cy={-12} r={7} fill="#0f172a" stroke="#fbbf24" strokeWidth={1.5} />
      <text
        x={10}
        y={-9}
        textAnchor="middle"
        fill="#fbbf24"
        fontSize={8}
        fontWeight={800}
      >
        {Math.min(5, Math.max(1, level))}
      </text>

      <text y={-22} textAnchor="middle" fill="#e2e8f0" fontSize={11} fontWeight={700}>
        {name}
      </text>
    </g>
  );
}
