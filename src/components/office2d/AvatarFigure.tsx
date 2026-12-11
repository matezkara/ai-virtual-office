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
 * Semi-realistic professional (business casual).
 * Natural adult proportions, clear uncovered face — not anime, not hooded.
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
  const variant = hash(name) % 6;

  const skins = isFemale
    ? ["#f0c4a8", "#e5b38f", "#d4a07a", "#c48e68", "#b87d58", "#a86f4c"]
    : ["#e8b989", "#d9a878", "#c99666", "#b88456", "#a87648", "#9a6a40"];
  const shades = isFemale
    ? ["#d9a888", "#c99670", "#b8845c", "#a87250", "#9a6644", "#8c5a3c"]
    : ["#d0a070", "#c09060", "#b08050", "#a07048", "#90603c", "#825434"];
  const hairs = isFemale
    ? ["#1c1210", "#2e1a14", "#3d2418", "#4a2e1c", "#5c3a22", "#1a1412"]
    : ["#1a1a1c", "#2a221c", "#1f2933", "#3a2a1c", "#0f1419", "#2c2418"];

  const skin = skins[variant];
  const skinShade = shades[variant];
  const hair = hairs[variant];

  const isExec = /مدير|رئيس|CEO|إدارة/i.test(role);
  const isCreative = /تصميم|مونتاج|فن|Art|جرافيك/i.test(role);
  const isLegal = /قانون/i.test(role);
  const isReception = /استقبال|سكرتير/i.test(role);
  const isAnalyst = /تحليل|بيانات|معلومات/i.test(role);

  let shirt = deptColor;
  if (phase === "meeting") shirt = "#1e4a8c";
  else if (phase === "break") shirt = "#7a8a9a";
  else if (phase === "idle") shirt = "#5a6a7a";
  else if (phase === "training") shirt = "#5a4a7a";
  else if (isExec) shirt = "#1a3555";
  else if (isCreative) shirt = ["#5a4a6a", "#6a4a58", "#4a4a6a"][variant % 3];
  else if (isLegal) shirt = "#2a5548";
  else if (isReception) shirt = "#6a5520";
  else if (isAnalyst) shirt = "#3a5568";

  const pants = isExec || isLegal ? "#0f1720" : "#1a2430";
  const seated = phase === "desk" || phase === "meeting" || phase === "training";
  const working = phase === "desk" || phase === "training";

  // Readable adults on large campus without packing rooms
  const s = 1.22;

  return (
    <g transform={`scale(${s})`}>
      <ellipse cx={0} cy={48} rx={12} ry={3.8} fill="#0f172a" opacity={0.26} />

      {selected && (
        <ellipse
          className="select-ring"
          cx={0}
          cy={10}
          rx={18}
          ry={38}
          fill="none"
          stroke="#c4a35a"
          strokeWidth={2}
        />
      )}

      {seated && (
        <g>
          <path d="M -10 20 L 10 18 L 9 34 L -9 36 Z" fill="#4a5564" stroke="#2c333c" strokeWidth={0.6} />
          <path d="M -9 36 L 9 34 L 9 40 L -9 42 Z" fill="#3d4450" />
          <path d="M -12 12 L 12 10 L 10 20 L -10 22 Z" fill="#5b6572" />
        </g>
      )}

      {/* Legs — adult length (desk furniture lives on the floor plan) */}
      {seated ? (
        <g>
          <path d="M -5 24 Q -6.5 34 -5 44" stroke={pants} strokeWidth={4.4} fill="none" strokeLinecap="round" />
          <path d="M 5 24 Q 6.5 34 5 44" stroke={pants} strokeWidth={4.4} fill="none" strokeLinecap="round" />
          <ellipse cx={-5} cy={45} rx={3.8} ry={1.7} fill="#1a1510" />
          <ellipse cx={5} cy={45} rx={3.8} ry={1.7} fill="#1a1510" />
        </g>
      ) : (
        <g>
          <path d="M -4 22 Q -4.2 34 -4 46" stroke={pants} strokeWidth={4.4} fill="none" strokeLinecap="round" />
          <path d="M 4 22 Q 4.2 34 4 46" stroke={pants} strokeWidth={4.4} fill="none" strokeLinecap="round" />
          <ellipse cx={-4} cy={47} rx={4} ry={1.8} fill="#1a1510" />
          <ellipse cx={4} cy={47} rx={4} ry={1.8} fill="#1a1510" />
        </g>
      )}

      {/* Torso */}
      <path
        d={
          seated
            ? "M -8 4 C -9 12 -9 20 -6.5 25 C -2.5 28 2.5 28 6.5 25 C 9 20 9 12 8 4 C 4 1 0 0 -8 4 Z"
            : "M -7.5 2 C -8.5 10 -8.5 18 -6 23 C -2 26 2 26 6 23 C 8.5 18 8.5 10 7.5 2 C 3.5 -1 0 -2 -7.5 2 Z"
        }
        fill={shirt}
      />
      <ellipse cx={-7.5} cy={7} rx={2.8} ry={3.5} fill={shirt} />
      <ellipse cx={7.5} cy={7} rx={2.8} ry={3.5} fill={shirt} />

      {isExec ? (
        <>
          <path d="M -2.5 3 L 0 8 L 2.5 3" fill="#f5f0e8" stroke="#c4a35a" strokeWidth={0.7} />
          <rect x={-1} y={8} width={2} height={8} fill="#8b1a1a" opacity={0.85} />
        </>
      ) : (
        <path d="M -3 3 L 0 6.5 L 3 3" fill="#f5f0e8" opacity={0.92} />
      )}

      {/* Arms */}
      {working ? (
        <g>
          <path d="M -8 7 Q -14 14 -6 24" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M 8 7 Q 14 14 6 24" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
        </g>
      ) : phase === "meeting" ? (
        <g>
          <path d="M -8 7 Q -13 2 -10 -6" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M 8 7 Q 13 2 10 -6" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
        </g>
      ) : phase === "break" ? (
        <g>
          <path d="M -8 7 Q -11 16 -8 26" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M 8 7 Q 4 12 2 8" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
          <rect x={0.5} y={4} width={5} height={7} rx={1} fill="#fff" stroke="#94a3b8" />
        </g>
      ) : (
        <g>
          <path d="M -8 7 Q -10.5 16 -8 28" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M 8 7 Q 10.5 16 8 28" fill="none" stroke={skin} strokeWidth={3.6} strokeLinecap="round" />
        </g>
      )}

      {/* Neck */}
      <rect x={-2} y={-2} width={4} height={6} rx={1} fill={skin} />

      {/* Head — natural adult ratio (~1/7 body), not anime */}
      <ellipse cx={0} cy={-9} rx={6.6} ry={7.2} fill={skin} />
      <ellipse cx={-3.5} cy={-7.5} rx={1.6} ry={2} fill={skinShade} opacity={0.22} />
      <ellipse cx={3.5} cy={-7.5} rx={1.6} ry={2} fill={skinShade} opacity={0.22} />
      <ellipse cx={-6.4} cy={-9} rx={1.4} ry={1.9} fill={skin} />
      <ellipse cx={6.4} cy={-9} rx={1.4} ry={1.9} fill={skin} />

      {/* Hair on crown only — face fully open */}
      {isFemale ? (
        <g>
          <path d="M -6 -12.5 Q 0 -19 6 -12.5 Q 6.4 -11 5.5 -10.2 Q 0 -12.5 -5.5 -10.2 Q -6.4 -11 -6 -12.5 Z" fill={hair} />
          <path d="M -6.2 -11 Q -7.8 -4 -6.5 2" fill={hair} opacity={0.9} />
          <path d="M 6.2 -11 Q 7.8 -4 6.5 2" fill={hair} opacity={0.9} />
          <path d="M -4 -13.5 Q 0 -12 4 -13.5" fill="none" stroke={hair} strokeWidth={1.6} strokeLinecap="round" />
        </g>
      ) : variant < 3 ? (
        <path d="M -6 -12.2 Q 0 -18.5 6 -12.2 Q 5.8 -10.5 0 -11 Q -5.8 -10.5 -6 -12.2 Z" fill={hair} />
      ) : variant < 5 ? (
        <path d="M -6.2 -11.8 Q 0 -18 5.8 -12.5 Q 5.5 -10.5 0.5 -11 Q -5 -10.8 -6.2 -11.8 Z" fill={hair} />
      ) : (
        <ellipse cx={0} cy={-13.5} rx={5.8} ry={3.2} fill={hair} />
      )}

      {/* Face features */}
      <path d="M -4.2 -11.2 Q -2.8 -11.8 -1.5 -11" fill="none" stroke={hair} strokeWidth={0.85} strokeLinecap="round" />
      <path d="M 1.5 -11 Q 2.8 -11.8 4.2 -11.2" fill="none" stroke={hair} strokeWidth={0.85} strokeLinecap="round" />
      <ellipse cx={-2.4} cy={-9.5} rx={1.05} ry={1.15} fill="#fff" />
      <ellipse cx={2.4} cy={-9.5} rx={1.05} ry={1.15} fill="#fff" />
      <ellipse cx={-2.35} cy={-9.45} rx={0.62} ry={0.7} fill="#3d2918" />
      <ellipse cx={2.45} cy={-9.45} rx={0.62} ry={0.7} fill="#3d2918" />
      <circle cx={-2.15} cy={-9.7} r={0.22} fill="#fff" />
      <circle cx={2.65} cy={-9.7} r={0.22} fill="#fff" />
      <path d="M 0 -9 L -0.8 -6.6 Q 0 -6.2 0.8 -6.6 Z" fill={skinShade} opacity={0.5} />
      <path
        d={
          phase === "break"
            ? "M -2 -5.2 Q 0 -3.8 2 -5.2"
            : working
              ? "M -1.7 -5.4 Q 0 -4.8 1.7 -5.4"
              : "M -2 -5.5 Q 0 -4.3 2 -5.5"
        }
        fill="none"
        stroke="#9a4a2a"
        strokeWidth={0.95}
        strokeLinecap="round"
      />
      {isFemale && (
        <>
          <ellipse cx={-4.4} cy={-7} rx={1.2} ry={0.75} fill="#e8a0a0" opacity={0.32} />
          <ellipse cx={4.4} cy={-7} rx={1.2} ry={0.75} fill="#e8a0a0" opacity={0.32} />
        </>
      )}

      <circle
        cx={0}
        cy={50}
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
      />

      <g transform="translate(13,-22)">
        <circle r={7} fill="#1a2330" stroke="#c4a35a" strokeWidth={1.2} />
        <text textAnchor="middle" y={3} fill="#c4a35a" fontSize={8} fontWeight={800}>
          {Math.min(5, Math.max(1, level))}
        </text>
      </g>

      <rect x={-20} y={-36} width={40} height={10} rx={3.5} fill="#15202b" opacity={0.9} />
      <text
        y={-28.5}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={8.5}
        fontWeight={700}
        fontFamily="var(--font-display)"
      >
        {name}
      </text>
    </g>
  );
}
