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
};

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h + s.charCodeAt(i) * (i + 3)) | 0;
  return Math.abs(h);
}

/** Illustrated person avatar — never a colored circle. Distinct look by gender/role/name. */
export default function AvatarFigure({
  gender,
  status,
  phase,
  level,
  selected,
  name,
  deptColor = "#4f6d8a",
  role = "",
}: Props) {
  const isFemale = gender === "female";
  const variant = hash(name) % 4;

  const skins = isFemale
    ? ["#f3c7ab", "#e8b894", "#d9a57f", "#c9926c"]
    : ["#e8b989", "#d4a574", "#c49260", "#b88458"];
  const hairs = isFemale
    ? ["#2a1510", "#3f1f14", "#5a2e1a", "#1a0f0c"]
    : ["#15202e", "#1f2937", "#3b2a1a", "#0f172a"];
  const skin = skins[variant];
  const hair = hairs[variant];

  const isExec = /مدير|رئيس|CEO|إدارة/i.test(role);
  const isCreative = /تصميم|مونتاج|فن|Art/i.test(role);
  const isLegal = /قانون/i.test(role);
  const isReception = /استقبال|سكرتير/i.test(role);

  let shirt = deptColor;
  if (phase === "meeting") shirt = "#2563eb";
  else if (phase === "break") shirt = "#94a3b8";
  else if (phase === "idle") shirt = "#64748b";
  else if (phase === "training") shirt = "#7c6aad";
  else if (isExec) shirt = "#1e3a5f";
  else if (isCreative) shirt = "#6d4c7d";
  else if (isLegal) shirt = "#2f5d50";
  else if (isReception) shirt = "#8b6914";

  const pants = isExec || isLegal ? "#111827" : phase === "break" ? "#64748b" : "#1e293b";
  const seated = phase === "desk" || phase === "meeting" || phase === "training";
  const working = phase === "desk" || phase === "training";
  const scale = 1.15;

  return (
    <g transform={`scale(${scale})`}>
      <ellipse cx={0} cy={20} rx={13} ry={3.6} fill="#0f172a" opacity={0.32} />

      {selected && (
        <ellipse
          className="select-ring"
          cx={0}
          cy={8}
          rx={20}
          ry={26}
          fill="none"
          stroke="#c4a35a"
          strokeWidth={2.2}
        />
      )}

      {/* Chair when seated */}
      {seated && (
        <g>
          <rect x={-11} y={8} width={22} height={12} rx={3} fill="#4a5564" opacity={0.85} />
          <rect x={-12} y={6} width={24} height={4} rx={2} fill="#5b6572" />
        </g>
      )}

      {working && (
        <g>
          <rect x={-18} y={13} width={36} height={9} rx={2} fill="#5c4630" />
          <rect x={-16} y={12} width={32} height={2} fill="#8b6a42" />
          <rect
            x={-9}
            y={3}
            width={18}
            height={12}
            rx={1.5}
            fill="#0f172a"
            stroke="#7eb8d4"
            strokeWidth={1.2}
          />
          <rect x={-7} y={5} width={14} height={7} rx={0.5} fill="#7eb8d4" opacity={0.45} />
        </g>
      )}

      {/* Legs */}
      {seated ? (
        <g>
          <path d="M -7 10 Q -8 16 -6 20" stroke={pants} strokeWidth={5} fill="none" strokeLinecap="round" />
          <path d="M 7 10 Q 8 16 6 20" stroke={pants} strokeWidth={5} fill="none" strokeLinecap="round" />
          <ellipse cx={-6} cy={21} rx={4} ry={1.8} fill="#0f172a" />
          <ellipse cx={6} cy={21} rx={4} ry={1.8} fill="#0f172a" />
        </g>
      ) : (
        <g>
          <path d="M -5 8 Q -6 15 -5 21" stroke={pants} strokeWidth={5} fill="none" strokeLinecap="round" />
          <path d="M 5 8 Q 6 15 5 21" stroke={pants} strokeWidth={5} fill="none" strokeLinecap="round" />
          <ellipse cx={-5} cy={22} rx={4.2} ry={1.9} fill="#0f172a" />
          <ellipse cx={5} cy={22} rx={4.2} ry={1.9} fill="#0f172a" />
        </g>
      )}

      {/* Torso — human silhouette */}
      <path
        d={
          seated
            ? "M -9 -1 C -10 4 -10 10 -8 12 C -3 14 3 14 8 12 C 10 10 10 4 9 -1 C 5 -3 0 -3.5 -9 -1 Z"
            : "M -8.5 -2 C -9.5 3 -9.5 9 -7.5 11 C -3 13 3 13 7.5 11 C 9.5 9 9.5 3 8.5 -2 C 4 -4 0 -4.5 -8.5 -2 Z"
        }
        fill={shirt}
      />
      {/* Collar / lapel hint for exec */}
      {isExec ? (
        <path d="M -3 -1 L 0 3 L 3 -1" fill="none" stroke="#c4a35a" strokeWidth={1.2} />
      ) : (
        <path d="M -3 -1 L 0 2.5 L 3 -1" fill="none" stroke="#fff" strokeWidth={1} opacity={0.3} />
      )}

      {/* Arms */}
      {working ? (
        <g>
          <path d="M -8.5 1 Q -14 7 -6 12" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M 8.5 1 Q 14 7 6 12" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
        </g>
      ) : phase === "meeting" ? (
        <g>
          <path d="M -8.5 1 Q -15 -3 -11 -9" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M 8.5 1 Q 15 -3 11 -9" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
        </g>
      ) : phase === "break" ? (
        <g>
          <path d="M -8.5 1 Q -12 8 -9 13" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M 8.5 1 Q 4 5 2 3" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
          <rect x={0} y={0.5} width={5.5} height={6.5} rx={1} fill="#fff" stroke="#94a3b8" strokeWidth={0.8} />
          <rect x={1} y={-1.2} width={3.5} height={2} fill="#92400e" opacity={0.8} />
        </g>
      ) : (
        <g>
          <path d="M -8.5 1 Q -11 8 -8.5 14" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M 8.5 1 Q 11 8 8.5 14" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
        </g>
      )}

      {/* Neck */}
      <rect x={-2.2} y={-4} width={4.4} height={4} rx={1} fill={skin} />

      {/* Head */}
      <circle cx={0} cy={-9.5} r={7.8} fill={skin} />
      <circle cx={-7.5} cy={-9.5} r={1.7} fill={skin} />
      <circle cx={7.5} cy={-9.5} r={1.7} fill={skin} />

      {/* Hair styles */}
      {isFemale ? (
        <g>
          <path
            d="M -7.6 -12.5 Q 0 -19.5 7.6 -12.5 Q 8.5 -6 7.6 -2.5 Q 0 -5.5 -7.6 -2.5 Q -8.5 -6 -7.6 -12.5 Z"
            fill={hair}
          />
          {variant % 2 === 0 ? (
            <>
              <path d="M -8 -8 Q -12 4 -7 12" fill={hair} />
              <path d="M 8 -8 Q 12 4 7 12" fill={hair} />
            </>
          ) : (
            <>
              <path d="M -8 -7 Q -11 2 -8 8" fill={hair} />
              <path d="M 8 -7 Q 11 2 8 8" fill={hair} />
            </>
          )}
        </g>
      ) : variant === 0 ? (
        <path d="M -7.6 -11.5 Q 0 -18.5 7.6 -11.5 Q 7.6 -8 0 -9.2 Q -7.6 -8 -7.6 -11.5 Z" fill={hair} />
      ) : variant === 1 ? (
        <path d="M -7.8 -10.5 Q 0 -17.5 7.8 -10.5 L 7.2 -6 Q 0 -7.5 -7.2 -6 Z" fill={hair} />
      ) : (
        <ellipse cx={0} cy={-13} rx={7.2} ry={4.2} fill={hair} />
      )}

      {/* Face */}
      <circle cx={-2.5} cy={-9.6} r={1.2} fill="#1e293b" />
      <circle cx={2.5} cy={-9.6} r={1.2} fill="#1e293b" />
      <circle cx={-2.2} cy={-9.9} r={0.4} fill="#fff" />
      <circle cx={2.8} cy={-9.9} r={0.4} fill="#fff" />
      {isFemale && <ellipse cx={-5.2} cy={-7.2} rx={1.4} ry={0.9} fill="#e8a0a0" opacity={0.45} />}
      {isFemale && <ellipse cx={5.2} cy={-7.2} rx={1.4} ry={0.9} fill="#e8a0a0" opacity={0.45} />}
      <path
        d={
          phase === "break"
            ? "M -2.2 -6.4 Q 0 -4.4 2.2 -6.4"
            : working
              ? "M -2 -6.6 Q 0 -5.7 2 -6.6"
              : "M -2.2 -6.7 Q 0 -5.3 2.2 -6.7"
        }
        fill="none"
        stroke="#b45309"
        strokeWidth={1.15}
        strokeLinecap="round"
      />

      {/* Status foot light */}
      <circle
        cx={0}
        cy={23}
        r={3.2}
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

      {/* Level badge */}
      <g transform="translate(14,-15)">
        <circle r={8.4} fill="#1a2330" stroke="#c4a35a" strokeWidth={1.5} />
        <text textAnchor="middle" y={3.5} fill="#c4a35a" fontSize={9} fontWeight={800}>
          {Math.min(5, Math.max(1, level))}
        </text>
      </g>

      {/* Nameplate */}
      <rect x={-26} y={-33} width={52} height={13} rx={5} fill="#1a2330" opacity={0.88} />
      <text
        y={-23.5}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={10}
        fontWeight={700}
        fontFamily="var(--font-display)"
      >
        {name}
      </text>
    </g>
  );
}
