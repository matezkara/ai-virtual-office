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

/**
 * Large ¾-view illustrated person (head + shoulders + torso + arms).
 * Never a colored circle / board-game token.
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
}: Props) {
  const isFemale = gender === "female";
  const variant = hash(name) % 5;

  const skinsF = ["#f3c7ab", "#e8b894", "#d9a57f", "#c9926c", "#b8845c"];
  const skinsM = ["#e8b989", "#d4a574", "#c49260", "#b88458", "#a6764c"];
  const hairsF = ["#2a1510", "#3f1f14", "#5a2e1a", "#1a0f0c", "#4a2818"];
  const hairsM = ["#15202e", "#1f2937", "#3b2a1a", "#0f172a", "#2c1810"];
  const skin = (isFemale ? skinsF : skinsM)[variant];
  const hair = (isFemale ? hairsF : hairsM)[variant];

  const isExec = /مدير|رئيس|CEO|إدارة/i.test(role);
  const isCreative = /تصميم|مونتاج|فن|Art|جرافيك/i.test(role);
  const isLegal = /قانون/i.test(role);
  const isReception = /استقبال|سكرتير/i.test(role);
  const isAnalyst = /تحليل|بيانات|معلومات/i.test(role);

  let shirt = deptColor;
  if (phase === "meeting") shirt = "#2563eb";
  else if (phase === "break") shirt = "#94a3b8";
  else if (phase === "idle") shirt = "#64748b";
  else if (phase === "training") shirt = "#7c6aad";
  else if (isExec) shirt = "#1e3a5f";
  else if (isCreative) shirt = ["#6d4c7d", "#8b5a6b", "#5a4a7a"][variant % 3];
  else if (isLegal) shirt = "#2f5d50";
  else if (isReception) shirt = "#8b6914";
  else if (isAnalyst) shirt = "#3d5a6c";

  const pants = isExec || isLegal ? "#111827" : "#1e293b";
  const seated = phase === "desk" || phase === "meeting" || phase === "training";
  const working = phase === "desk" || phase === "training";

  // Readable people without burying room labels (QA: 1.55 overcrowded)
  const s = 1.28;

  return (
    <g transform={`scale(${s})`}>
      <ellipse cx={0} cy={36} rx={16} ry={5} fill="#0f172a" opacity={0.35} />

      {selected && (
        <ellipse
          className="select-ring"
          cx={0}
          cy={10}
          rx={26}
          ry={34}
          fill="none"
          stroke="#c4a35a"
          strokeWidth={2.4}
        />
      )}

      {/* Chair */}
      {seated && (
        <g>
          <path
            d="M -14 14 L 14 12 L 13 28 L -13 30 Z"
            fill="#4a5564"
            stroke="#2c333c"
            strokeWidth={0.8}
          />
          <path d="M -13 30 L 13 28 L 13 36 L -13 38 Z" fill="#3d4450" />
          <path d="M -16 8 L 16 6 L 14 14 L -14 16 Z" fill="#5b6572" />
        </g>
      )}

      {/* Desk slab in front when working */}
      {working && (
        <g>
          <path
            d="M -22 22 L 22 20 L 20 32 L -20 34 Z"
            fill="#6b5340"
            stroke="#3d3228"
            strokeWidth={1}
          />
          <path d="M -20 34 L 20 32 L 20 38 L -20 40 Z" fill="#4a3a2c" />
          <rect
            x={-11}
            y={8}
            width={22}
            height={14}
            rx={2}
            fill="#0f172a"
            stroke="#7eb8d4"
            strokeWidth={1.3}
          />
          <rect x={-9} y={10} width={18} height={9} fill="#7eb8d4" opacity={0.45} />
        </g>
      )}

      {/* Legs */}
      {seated ? (
        <g>
          <path d="M -8 18 Q -10 28 -7 34" stroke={pants} strokeWidth={6.5} fill="none" strokeLinecap="round" />
          <path d="M 8 18 Q 10 28 7 34" stroke={pants} strokeWidth={6.5} fill="none" strokeLinecap="round" />
          <ellipse cx={-7} cy={35} rx={5.5} ry={2.4} fill="#0f172a" />
          <ellipse cx={7} cy={35} rx={5.5} ry={2.4} fill="#0f172a" />
        </g>
      ) : (
        <g>
          <path d="M -6 16 Q -7 26 -6 36" stroke={pants} strokeWidth={6.5} fill="none" strokeLinecap="round" />
          <path d="M 6 16 Q 7 26 6 36" stroke={pants} strokeWidth={6.5} fill="none" strokeLinecap="round" />
          <ellipse cx={-6} cy={37} rx={5.8} ry={2.5} fill="#0f172a" />
          <ellipse cx={6} cy={37} rx={5.8} ry={2.5} fill="#0f172a" />
        </g>
      )}

      {/* Torso / clothing — clear human silhouette */}
      <path
        d={
          seated
            ? "M -12 0 C -13 8 -13 16 -10 20 C -4 24 4 24 10 20 C 13 16 13 8 12 0 C 6 -4 0 -5 -12 0 Z"
            : "M -11 -2 C -12 6 -12 14 -9 18 C -3 22 3 22 9 18 C 12 14 12 6 11 -2 C 5 -6 0 -7 -11 -2 Z"
        }
        fill={shirt}
      />
      {/* Shoulder pads / volume */}
      <ellipse cx={-11} cy={4} rx={4.5} ry={5.5} fill={shirt} />
      <ellipse cx={11} cy={4} rx={4.5} ry={5.5} fill={shirt} />

      {isExec ? (
        <>
          <path d="M -4 -1 L 0 5 L 4 -1" fill="none" stroke="#c4a35a" strokeWidth={1.4} />
          <rect x={-1.5} y={8} width={3} height={8} fill="#c4a35a" opacity={0.7} />
        </>
      ) : (
        <path d="M -4 -1 L 0 4 L 4 -1" fill="none" stroke="#fff" strokeWidth={1.1} opacity={0.35} />
      )}

      {/* Arms */}
      {working ? (
        <g>
          <path d="M -12 4 Q -20 12 -8 20" fill="none" stroke={skin} strokeWidth={5} strokeLinecap="round" />
          <path d="M 12 4 Q 20 12 8 20" fill="none" stroke={skin} strokeWidth={5} strokeLinecap="round" />
        </g>
      ) : phase === "meeting" ? (
        <g>
          <path d="M -12 4 Q -20 -2 -14 -12" fill="none" stroke={skin} strokeWidth={5} strokeLinecap="round" />
          <path d="M 12 4 Q 20 -2 14 -12" fill="none" stroke={skin} strokeWidth={5} strokeLinecap="round" />
        </g>
      ) : phase === "break" ? (
        <g>
          <path d="M -12 4 Q -16 14 -12 22" fill="none" stroke={skin} strokeWidth={5} strokeLinecap="round" />
          <path d="M 12 4 Q 6 10 4 6" fill="none" stroke={skin} strokeWidth={5} strokeLinecap="round" />
          <rect x={2} y={2} width={7} height={9} rx={1.5} fill="#fff" stroke="#94a3b8" />
          <rect x={3.5} y={-1} width={4} height={3} fill="#92400e" opacity={0.85} />
        </g>
      ) : (
        <g>
          <path d="M -12 4 Q -15 14 -12 24" fill="none" stroke={skin} strokeWidth={5} strokeLinecap="round" />
          <path d="M 12 4 Q 15 14 12 24" fill="none" stroke={skin} strokeWidth={5} strokeLinecap="round" />
        </g>
      )}

      {/* Neck */}
      <rect x={-3} y={-6} width={6} height={7} rx={1.5} fill={skin} />

      {/* Head — large and readable */}
      <circle cx={0} cy={-14} r={11} fill={skin} />
      <circle cx={-10.5} cy={-14} r={2.2} fill={skin} />
      <circle cx={10.5} cy={-14} r={2.2} fill={skin} />

      {/* Hair */}
      {isFemale ? (
        <g>
          <path
            d="M -10.5 -18 Q 0 -28 10.5 -18 Q 12 -8 10.5 -2 Q 0 -7 -10.5 -2 Q -12 -8 -10.5 -18 Z"
            fill={hair}
          />
          {variant % 2 === 0 ? (
            <>
              <path d="M -11 -12 Q -16 4 -9 18" fill={hair} />
              <path d="M 11 -12 Q 16 4 9 18" fill={hair} />
            </>
          ) : (
            <>
              <path d="M -11 -11 Q -15 2 -10 12" fill={hair} />
              <path d="M 11 -11 Q 15 2 10 12" fill={hair} />
            </>
          )}
        </g>
      ) : variant < 2 ? (
        <path d="M -10.5 -17 Q 0 -27 10.5 -17 Q 10.5 -11 0 -12.5 Q -10.5 -11 -10.5 -17 Z" fill={hair} />
      ) : variant === 2 ? (
        <path d="M -11 -15 Q 0 -25 11 -15 L 10 -8 Q 0 -10 -10 -8 Z" fill={hair} />
      ) : (
        <ellipse cx={0} cy={-19} rx={10} ry={5.5} fill={hair} />
      )}

      {/* Face */}
      <circle cx={-3.6} cy={-14.2} r={1.6} fill="#1e293b" />
      <circle cx={3.6} cy={-14.2} r={1.6} fill="#1e293b" />
      <circle cx={-3.2} cy={-14.6} r={0.5} fill="#fff" />
      <circle cx={4} cy={-14.6} r={0.5} fill="#fff" />
      {variant === 1 && (
        <path d="M -9 -14 Q -11 -14 -9.5 -12" fill="none" stroke="#1e293b" strokeWidth={1.2} />
      )}
      {isFemale && (
        <>
          <ellipse cx={-7} cy={-10.5} rx={2} ry={1.2} fill="#e8a0a0" opacity={0.5} />
          <ellipse cx={7} cy={-10.5} rx={2} ry={1.2} fill="#e8a0a0" opacity={0.5} />
        </>
      )}
      <path
        d={
          phase === "break"
            ? "M -3.2 -9.5 Q 0 -6.5 3.2 -9.5"
            : working
              ? "M -2.8 -9.8 Q 0 -8.5 2.8 -9.8"
              : "M -3.2 -10 Q 0 -7.8 3.2 -10"
        }
        fill="none"
        stroke="#b45309"
        strokeWidth={1.3}
        strokeLinecap="round"
      />

      {/* Status */}
      <circle
        cx={0}
        cy={40}
        r={4}
        fill={
          status === "BUSY"
            ? "#f59e0b"
            : status === "TRAINING"
              ? "#a78bfa"
              : status === "PENDING_APPROVAL"
                ? "#94a3b8"
                : "#22c55e"
        }
      />

      {/* Level */}
      <g transform="translate(18,-22)">
        <circle r={9} fill="#1a2330" stroke="#c4a35a" strokeWidth={1.6} />
        <text textAnchor="middle" y={3.8} fill="#c4a35a" fontSize={10} fontWeight={800}>
          {Math.min(5, Math.max(1, level))}
        </text>
      </g>

      {/* Name */}
      <rect x={-26} y={-38} width={52} height={12} rx={5} fill="#15202b" opacity={0.88} />
      <text
        y={-29}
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
