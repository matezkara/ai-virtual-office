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
  role?: string;
  talking?: boolean;
  /** Short task line shown under the name */
  taskLabel?: string | null;
};

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h + s.charCodeAt(i) * (i + 3)) | 0;
  return Math.abs(h);
}

/**
 * Cleaner staff figure: larger face, simple torso, clear status + task label.
 */
export default function AvatarFigure({
  gender,
  status,
  phase,
  level,
  selected,
  name,
  deptColor = "#4f6d8a",
  role = "",
  talking = false,
  taskLabel = null,
}: Props) {
  const isFemale = gender === "female";
  const variant = hash(name) % 8;

  const skins = isFemale
    ? ["#f3d0bc", "#e8bc9a", "#d9a882", "#c99670", "#b88862"]
    : ["#ebc4a0", "#dcb08c", "#cda078", "#be9068", "#af8260"];
  const hairs = isFemale
    ? ["#1a100e", "#2c1812", "#3a2218", "#4a301c", "#1c1410"]
    : ["#141418", "#221c18", "#1a2430", "#2e2418", "#0e1218"];

  const skin = skins[variant % skins.length];
  const hair = hairs[variant % hairs.length];
  const isExec = /مدير|رئيس|CEO|إدارة/i.test(role);

  let shirt = deptColor || (isFemale ? "#5a6a8a" : "#2a4a6a");
  if (phase === "meeting") shirt = "#1e4a8c";
  else if (phase === "break") shirt = "#7a8a9a";
  else if (phase === "training") shirt = "#5a4a7a";
  else if (isExec) shirt = "#1a3555";

  const working = phase === "desk" || phase === "training" || status === "BUSY";
  const isTalking = talking || phase === "meeting";
  const statusColor =
    status === "BUSY"
      ? "#f59e0b"
      : status === "TRAINING"
        ? "#a78bfa"
        : status === "PENDING_APPROVAL"
          ? "#94a3b8"
          : "#22c55e";
  const statusAr =
    status === "BUSY"
      ? "مشغول"
      : status === "TRAINING"
        ? "تدريب"
        : status === "PENDING_APPROVAL"
          ? "انتظار"
          : "متاح";

  const shortTask =
    taskLabel && taskLabel.length > 18 ? `${taskLabel.slice(0, 17)}…` : taskLabel;

  return (
    <g>
      {selected && (
        <ellipse
          cx={0}
          cy={8}
          rx={20}
          ry={38}
          fill="none"
          stroke="#fbbf24"
          strokeWidth={2.2}
          opacity={0.95}
        />
      )}

      <ellipse cx={0} cy={42} rx={12} ry={3.2} fill="#0f172a" opacity={0.22} />

      {/* Simple seated body */}
      <path
        d="M -10 6 C -11 14 -10 22 -7 26 C -2 28 2 28 7 26 C 10 22 11 14 10 6 C 4 3 0 2 -10 6 Z"
        fill={shirt}
      />
      <ellipse cx={-9} cy={10} rx={2.8} ry={3.4} fill={shirt} />
      <ellipse cx={9} cy={10} rx={2.8} ry={3.4} fill={shirt} />

      {/* Desk front */}
      <path
        d="M -20 20 L 20 18 L 18 30 L -18 32 Z"
        fill="#c4a882"
        stroke="#8a6a48"
        strokeWidth={1}
      />
      <rect
        x={-9}
        y={8}
        width={18}
        height={11}
        rx={1.2}
        fill="#0f172a"
        stroke={working ? "#5ec8e8" : "#64748b"}
        strokeWidth={1.1}
      />
      <rect
        x={-7}
        y={10}
        width={14}
        height={6.5}
        fill={working ? "#3db8d8" : "#94a3b8"}
        opacity={working ? 0.5 : 0.22}
      />

      {/* Arms */}
      {working ? (
        <g>
          <path
            d="M -9 8 Q -14 14 -5 20"
            fill="none"
            stroke={skin}
            strokeWidth={3.2}
            strokeLinecap="round"
          />
          <path
            d="M 9 8 Q 14 14 5 20"
            fill="none"
            stroke={skin}
            strokeWidth={3.2}
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          <path
            d="M -9 8 Q -12 14 -6 19"
            fill="none"
            stroke={skin}
            strokeWidth={3.2}
            strokeLinecap="round"
          />
          <path
            d="M 9 8 Q 12 14 6 19"
            fill="none"
            stroke={skin}
            strokeWidth={3.2}
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Head — larger, cleaner */}
      <rect x={-2.2} y={-1} width={4.4} height={5} rx={1.2} fill={skin} />
      <circle cx={0} cy={-10} r={8.2} fill={skin} />

      {isFemale ? (
        <g>
          <path
            d="M -7.2 -12 Q 0 -19.5 7.2 -12 Q 7.5 -9 6 -8.5 Q 0 -11 -6 -8.5 Q -7.5 -9 -7.2 -12 Z"
            fill={hair}
          />
          <path d="M -7 -11 Q -9.5 -2 -7.5 5" fill={hair} />
          <path d="M 7 -11 Q 9.5 -2 7.5 5" fill={hair} />
        </g>
      ) : (
        <path
          d="M -7 -12.5 Q 0 -19 7 -12.5 Q 6.5 -10 0 -10.5 Q -6.5 -10 -7 -12.5 Z"
          fill={hair}
        />
      )}

      <ellipse cx={-2.8} cy={-10.2} rx={1.15} ry={1.25} fill="#fff" />
      <ellipse cx={2.8} cy={-10.2} rx={1.15} ry={1.25} fill="#fff" />
      <ellipse cx={-2.7} cy={-10.15} rx={0.6} ry={0.7} fill="#2a1c12" />
      <ellipse cx={2.9} cy={-10.15} rx={0.6} ry={0.7} fill="#2a1c12" />
      <circle cx={-2.45} cy={-10.4} r={0.22} fill="#fff" />
      <circle cx={3.15} cy={-10.4} r={0.22} fill="#fff" />

      <path
        d={
          isTalking
            ? "M -2 -5.2 Q 0 -3.4 2 -5.2"
            : working
              ? "M -1.8 -5.4 Q 0 -4.9 1.8 -5.4"
              : "M -2.1 -5.5 Q 0 -4.6 2.1 -5.5"
        }
        fill="none"
        stroke="#9a4a2a"
        strokeWidth={1}
        strokeLinecap="round"
      />

      {isTalking && (
        <g transform="translate(14,-20)">
          <ellipse cx={0} cy={0} rx={5.5} ry={3.8} fill="#fff" opacity={0.9} />
          <circle cx={-1.6} cy={0} r={0.7} fill="#64748b" />
          <circle cx={0} cy={0} r={0.7} fill="#64748b" />
          <circle cx={1.6} cy={0} r={0.7} fill="#64748b" />
        </g>
      )}

      {/* Name + status + task */}
      <rect x={-22} y={-36} width={44} height={11} rx={4} fill="#0f172a" opacity={0.88} />
      <text
        y={-28}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={8.5}
        fontWeight={800}
      >
        {name}
      </text>

      <rect x={-16} y={44} width={32} height={11} rx={4} fill={statusColor} opacity={0.95} />
      <text y={52} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={800}>
        {statusAr}
      </text>

      {shortTask && (
        <>
          <rect x={-26} y={57} width={52} height={11} rx={4} fill="#15202b" opacity={0.92} />
          <text y={65} textAnchor="middle" fill="#e2e8f0" fontSize={6.5} fontWeight={600}>
            {shortTask}
          </text>
        </>
      )}

      <g transform="translate(18,-22)">
        <circle r={6} fill="#1a2330" stroke="#c4a35a" strokeWidth={1} />
        <text textAnchor="middle" y={2.6} fill="#c4a35a" fontSize={7} fontWeight={800}>
          {Math.min(5, Math.max(1, level))}
        </text>
      </g>
    </g>
  );
}
