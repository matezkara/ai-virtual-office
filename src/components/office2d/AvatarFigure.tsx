"use client";

import type { AgentPhase } from "./layout";

type Props = {
  gender: string | null;
  status: string;
  phase: AgentPhase;
  level: number;
  selected: boolean;
  name: string;
  deptColor?: string;
};

/** Attractive light SVG person — dept clothing, clear activity pose. */
export default function AvatarFigure({
  gender,
  status,
  phase,
  level,
  selected,
  name,
  deptColor = "#64748b",
}: Props) {
  const isFemale = gender === "female";
  const skin = isFemale ? "#f0c7a8" : "#e8b989";
  const hair = isFemale ? "#3f1f14" : "#1a2332";

  // Clothing by activity; base hue from department
  const shirt =
    phase === "meeting"
      ? "#2563eb"
      : phase === "break"
        ? "#94a3b8"
        : phase === "idle"
          ? "#64748b"
          : phase === "training"
            ? "#8b5cf6"
            : deptColor;

  const pants =
    phase === "break" || phase === "idle" ? "#475569" : "#1e293b";

  const seated = phase === "desk" || phase === "meeting" || phase === "training";
  const working = phase === "desk" || phase === "training";

  return (
    <g>
      {/* ground shadow */}
      <ellipse cx={0} cy={18} rx={11} ry={3.2} fill="#0f172a" opacity={0.28} />

      {selected && (
        <circle r={22} fill="none" stroke="#f59e0b" strokeWidth={2.5} opacity={0.95} />
      )}

      {/* desk + monitor when working */}
      {working && (
        <g>
          <rect x={-16} y={11} width={32} height={8} rx={1.5} fill="#334155" />
          <rect x={-8} y={4} width={16} height={10} rx={1} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.2} />
          <rect x={-6} y={6} width={12} height={6} rx={0.5} fill="#38bdf8" opacity={0.45} />
        </g>
      )}

      {/* legs */}
      {seated ? (
        <g>
          <rect x={-6} y={10} width={5} height={10} rx={1.5} fill={pants} />
          <rect x={1} y={10} width={5} height={10} rx={1.5} fill={pants} />
          <rect x={-7} y={18} width={6} height={2.5} rx={1} fill="#0f172a" />
          <rect x={1} y={18} width={6} height={2.5} rx={1} fill="#0f172a" />
        </g>
      ) : (
        <g>
          <rect x={-5.5} y={8} width={4.5} height={12} rx={1.5} fill={pants} />
          <rect x={1} y={8} width={4.5} height={12} rx={1.5} fill={pants} />
          <rect x={-6} y={18.5} width={5.5} height={2.8} rx={1} fill="#0f172a" />
          <rect x={1} y={18.5} width={5.5} height={2.8} rx={1} fill="#0f172a" />
        </g>
      )}

      {/* torso / clothing */}
      <path
        d={
          seated
            ? "M -8 0 L -9 10 Q 0 13 9 10 L 8 0 Q 0 -2 -8 0 Z"
            : "M -7.5 -1 L -8.5 9 Q 0 11 8.5 9 L 7.5 -1 Q 0 -3 -7.5 -1 Z"
        }
        fill={shirt}
      />
      {/* collar */}
      <path d="M -3 -1 L 0 2 L 3 -1" fill="none" stroke="#fff" strokeWidth={1} opacity={0.35} />

      {/* arms */}
      {working ? (
        <g>
          <path d="M -8 1 Q -12 6 -5 10" fill="none" stroke={skin} strokeWidth={3.2} strokeLinecap="round" />
          <path d="M 8 1 Q 12 6 5 10" fill="none" stroke={skin} strokeWidth={3.2} strokeLinecap="round" />
        </g>
      ) : phase === "meeting" ? (
        <g>
          <path d="M -8 1 Q -14 -4 -10 -8" fill="none" stroke={skin} strokeWidth={3.2} strokeLinecap="round" />
          <path d="M 8 1 Q 14 -4 10 -8" fill="none" stroke={skin} strokeWidth={3.2} strokeLinecap="round" />
        </g>
      ) : phase === "break" ? (
        <g>
          <path d="M -8 1 Q -11 6 -9 11" fill="none" stroke={skin} strokeWidth={3.2} strokeLinecap="round" />
          <path d="M 8 1 Q 4 5 2 3" fill="none" stroke={skin} strokeWidth={3.2} strokeLinecap="round" />
          {/* coffee cup */}
          <rect x={0} y={1} width={5} height={6} rx={1} fill="#fff" stroke="#94a3b8" strokeWidth={0.8} />
          <rect x={1} y={-1} width={3} height={2} fill="#92400e" opacity={0.7} />
        </g>
      ) : (
        <g>
          <path d="M -8 1 Q -10 7 -8 12" fill="none" stroke={skin} strokeWidth={3.2} strokeLinecap="round" />
          <path d="M 8 1 Q 10 7 8 12" fill="none" stroke={skin} strokeWidth={3.2} strokeLinecap="round" />
        </g>
      )}

      {/* head */}
      <circle cx={0} cy={-9} r={7.2} fill={skin} />
      {/* ears */}
      <circle cx={-7} cy={-9} r={1.6} fill={skin} />
      <circle cx={7} cy={-9} r={1.6} fill={skin} />

      {/* hair */}
      {isFemale ? (
        <g>
          <path
            d="M -7 -12 Q 0 -18 7 -12 Q 8 -6 7 -3 Q 0 -5 -7 -3 Q -8 -6 -7 -12 Z"
            fill={hair}
          />
          <path d="M -7.5 -8 Q -10 2 -6 8" fill={hair} />
          <path d="M 7.5 -8 Q 10 2 6 8" fill={hair} />
        </g>
      ) : (
        <path d="M -7 -11 Q 0 -17 7 -11 Q 7 -8 0 -9 Q -7 -8 -7 -11 Z" fill={hair} />
      )}

      {/* face */}
      <circle cx={-2.4} cy={-9.2} r={1.1} fill="#1e293b" />
      <circle cx={2.4} cy={-9.2} r={1.1} fill="#1e293b" />
      <circle cx={-2.1} cy={-9.5} r={0.35} fill="#fff" />
      <circle cx={2.7} cy={-9.5} r={0.35} fill="#fff" />
      <path
        d={
          phase === "break"
            ? "M -2 -6.2 Q 0 -4.5 2 -6.2"
            : working
              ? "M -1.8 -6.4 Q 0 -5.6 1.8 -6.4"
              : "M -2 -6.5 Q 0 -5.2 2 -6.5"
        }
        fill="none"
        stroke="#b45309"
        strokeWidth={1.1}
        strokeLinecap="round"
      />

      {/* status ring under feet */}
      <circle
        cx={0}
        cy={20}
        r={3}
        fill={
          status === "BUSY"
            ? "#f59e0b"
            : status === "TRAINING"
              ? "#a78bfa"
              : status === "PENDING_APPROVAL"
                ? "#94a3b8"
                : "#22c55e"
        }
        opacity={0.9}
      />

      {/* level badge */}
      <g transform="translate(12,-14)">
        <circle r={8} fill="#0f172a" stroke="#fbbf24" strokeWidth={1.6} />
        <text textAnchor="middle" y={3.5} fill="#fbbf24" fontSize={9} fontWeight={800}>
          {Math.min(5, Math.max(1, level))}
        </text>
      </g>

      {/* nameplate */}
      <rect x={-22} y={-30} width={44} height={12} rx={4} fill="#0f172a" opacity={0.75} />
      <text y={-21} textAnchor="middle" fill="#f8fafc" fontSize={10} fontWeight={700}>
        {name}
      </text>
    </g>
  );
}
