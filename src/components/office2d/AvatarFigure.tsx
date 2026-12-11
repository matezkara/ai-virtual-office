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
  /** True while this employee drawer/chat is open */
  talking?: boolean;
};

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h + s.charCodeAt(i) * (i + 3)) | 0;
  return Math.abs(h);
}

/**
 * Professional company worker — distinct looks per person.
 * Idle = calm seated; working = typing; talking = selected/chat only.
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
}: Props) {
  const isFemale = gender === "female";
  const variant = hash(name) % 8;
  const accent = hash(name + "x") % 5;

  const skins = isFemale
    ? ["#f2c9b0", "#e8b894", "#d9a57f", "#c9926c", "#b8845c", "#a87650", "#d4a888", "#c4a07a"]
    : ["#ebc09a", "#dcb48a", "#cda478", "#be9468", "#af8660", "#a07850", "#d4aa80", "#c49870"];
  const shades = skins.map((c) => c); // soft shade via opacity overlays
  const hairs = isFemale
    ? ["#1a100e", "#2c1812", "#3a2218", "#4a301c", "#5c3c24", "#1c1410", "#342018", "#281610"]
    : ["#141418", "#221c18", "#1a2430", "#2e2418", "#0e1218", "#2a2018", "#1c1c20", "#241810"];

  const skin = skins[variant];
  const skinShade = shades[(variant + 2) % shades.length];
  const hair = hairs[variant];

  const isExec = /مدير|رئيس|CEO|إدارة/i.test(role);
  const isCreative = /تصميم|مونتاج|فن|Art|جرافيك/i.test(role);
  const isLegal = /قانون/i.test(role);
  const isReception = /استقبال|سكرتير/i.test(role);
  const isAnalyst = /تحليل|بيانات|معلومات/i.test(role);

  // Wardrobe — soft professional palette per role + variant
  const shirts = isFemale
    ? ["#5a6a8a", "#7a5a6a", "#4a6a6a", "#6a5a7a", "#8a6a4a", "#4a5a7a", "#6a4a5a", "#5a7080"]
    : ["#2a4a6a", "#3a5a4a", "#4a3a5a", "#5a4a3a", "#2a3a5a", "#3a4a5a", "#4a4a3a", "#2a4555"];
  let shirt = shirts[variant];
  if (phase === "meeting") shirt = "#1e4a8c";
  else if (phase === "break") shirt = "#7a8a9a";
  else if (phase === "training") shirt = "#5a4a7a";
  else if (isExec) shirt = ["#1a3555", "#1e3a5f", "#243d5c"][variant % 3];
  else if (isCreative) shirt = ["#5a4a6a", "#6a4a58", "#4a4a6a"][variant % 3];
  else if (isLegal) shirt = "#2a5548";
  else if (isReception) shirt = "#6a5520";
  else if (isAnalyst) shirt = "#3a5568";
  else if (deptColor && phase === "desk") shirt = deptColor;

  const pants = isExec || isLegal ? "#0f1720" : ["#1a2430", "#1e2836", "#162028"][variant % 3];
  const blazer = isExec || isLegal || accent > 2;
  const glasses = accent === 1 || accent === 4 || /د\./.test(name);
  const beard = !isFemale && (variant === 2 || variant === 5);

  // Idle people sit calmly; only desk/training type; talking when chatting
  const seated =
    phase === "desk" ||
    phase === "meeting" ||
    phase === "training" ||
    phase === "idle";
  const working = phase === "desk" || phase === "training";
  const isTalking = talking || phase === "meeting";

  const s = 1.18;

  return (
    <g transform={`scale(${s})`}>
      <ellipse cx={0} cy={48} rx={11} ry={3.5} fill="#0f172a" opacity={0.24} />

      {selected && (
        <ellipse
          className="select-ring"
          cx={0}
          cy={10}
          rx={17}
          ry={36}
          fill="none"
          stroke="#c4a35a"
          strokeWidth={2}
        />
      )}

      {/* Chair back (behind person) */}
      {seated && (
        <g>
          <path d="M -11 8 L 11 6 L 10 18 L -10 20 Z" fill="#5b6572" />
          <path d="M -10 20 L 10 18 L 9 28 L -9 30 Z" fill="#4a5564" />
        </g>
      )}

      {/* Legs — mostly hidden by desk when seated */}
      {seated ? (
        <g opacity={0.55}>
          <path d="M -5 22 Q -6 30 -5 36" stroke={pants} strokeWidth={4} fill="none" strokeLinecap="round" />
          <path d="M 5 22 Q 6 30 5 36" stroke={pants} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path d="M -4 22 Q -4.2 34 -4 46" stroke={pants} strokeWidth={4.2} fill="none" strokeLinecap="round" />
          <path d="M 4 22 Q 4.2 34 4 46" stroke={pants} strokeWidth={4.2} fill="none" strokeLinecap="round" />
          <ellipse cx={-4} cy={47} rx={3.8} ry={1.7} fill="#1a1510" />
          <ellipse cx={4} cy={47} rx={3.8} ry={1.7} fill="#1a1510" />
        </g>
      )}

      {/* Upper torso (desk will cover the lap) */}
      <path
        d={
          seated
            ? "M -8 2 C -9 8 -9 14 -7 18 C -3 20 3 20 7 18 C 9 14 9 8 8 2 C 4 0 0 -1 -8 2 Z"
            : "M -7.5 2 C -8.5 10 -8.5 18 -6 23 C -2 26 2 26 6 23 C 8.5 18 8.5 10 7.5 2 C 3.5 -1 0 -2 -7.5 2 Z"
        }
        fill={shirt}
      />
      <ellipse cx={-7.5} cy={6} rx={2.6} ry={3.2} fill={shirt} />
      <ellipse cx={7.5} cy={6} rx={2.6} ry={3.2} fill={shirt} />

      {blazer ? (
        <>
          <path d="M -7 2 L -2 16 L -5 18 L -9 6 Z" fill="#15202b" opacity={0.35} />
          <path d="M 7 2 L 2 16 L 5 18 L 9 6 Z" fill="#15202b" opacity={0.35} />
          {isExec && (
            <>
              <path d="M -2.2 2 L 0 7 L 2.2 2" fill="#f5f0e8" />
              <rect x={-0.9} y={7} width={1.8} height={6} fill="#8b1a1a" opacity={0.85} />
            </>
          )}
        </>
      ) : (
        <path d="M -2.8 2 L 0 5.2 L 2.8 2" fill="#f5f0e8" opacity={0.92} />
      )}

      {/* Desk in FRONT of lap — person sits behind it */}
      {seated && phase !== "meeting" && (
        <g>
          <path
            d="M -22 18 L 22 16 L 20 30 L -20 32 Z"
            fill="#d2b48c"
            stroke="#8a6a48"
            strokeWidth={1.1}
          />
          <path d="M -20 32 L 20 30 L 20 38 L -20 40 Z" fill="#a08060" />
          <rect x={-10} y={4} width={20} height={13} rx={1.5} fill="#0f172a" stroke="#5ec8e8" strokeWidth={1.2} />
          <rect
            x={-8}
            y={6}
            width={16}
            height={8}
            fill={working ? "#3db8d8" : "#94a3b8"}
            opacity={working ? 0.55 : 0.28}
          />
          <rect x={-3} y={17} width={6} height={3} fill="#334155" />
        </g>
      )}

      {/* Arms over desk */}
      {working ? (
        <g>
          <path d="M -8 6 Q -14 12 -6 18" fill="none" stroke={skin} strokeWidth={3.4} strokeLinecap="round" />
          <path d="M 8 6 Q 14 12 6 18" fill="none" stroke={skin} strokeWidth={3.4} strokeLinecap="round" />
        </g>
      ) : isTalking ? (
        <g>
          <path d="M -8 6 Q -14 1 -10 -5" fill="none" stroke={skin} strokeWidth={3.4} strokeLinecap="round" />
          <path d="M 8 6 Q 12 12 6 17" fill="none" stroke={skin} strokeWidth={3.4} strokeLinecap="round" />
        </g>
      ) : phase === "break" ? (
        <g>
          <path d="M -8 6 Q -11 14 -8 22" fill="none" stroke={skin} strokeWidth={3.4} strokeLinecap="round" />
          <path d="M 8 6 Q 4 11 2 7" fill="none" stroke={skin} strokeWidth={3.4} strokeLinecap="round" />
          <rect x={0.5} y={3} width={5} height={7} rx={1} fill="#fff" stroke="#94a3b8" />
        </g>
      ) : seated ? (
        <g>
          <path d="M -8 6 Q -11 12 -7 17" fill="none" stroke={skin} strokeWidth={3.4} strokeLinecap="round" />
          <path d="M 8 6 Q 11 12 7 17" fill="none" stroke={skin} strokeWidth={3.4} strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path d="M -8 7 Q -10 14 -6 20" fill="none" stroke={skin} strokeWidth={3.4} strokeLinecap="round" />
          <path d="M 8 7 Q 10 14 6 20" fill="none" stroke={skin} strokeWidth={3.4} strokeLinecap="round" />
        </g>
      )}

      {/* Neck + head */}
      <rect x={-2} y={-2} width={4} height={6} rx={1} fill={skin} />
      <ellipse cx={0} cy={-9} rx={6.4} ry={7.0} fill={skin} />
      <ellipse cx={-3.4} cy={-7.4} rx={1.5} ry={1.8} fill={skinShade} opacity={0.18} />
      <ellipse cx={3.4} cy={-7.4} rx={1.5} ry={1.8} fill={skinShade} opacity={0.18} />
      <ellipse cx={-6.2} cy={-9} rx={1.3} ry={1.8} fill={skin} />
      <ellipse cx={6.2} cy={-9} rx={1.3} ry={1.8} fill={skin} />

      {/* Distinct hair styles */}
      {isFemale ? (
        <g>
          <path d="M -5.8 -12.2 Q 0 -18.5 5.8 -12.2 Q 6.2 -10.8 5.2 -10 Q 0 -12.2 -5.2 -10 Q -6.2 -10.8 -5.8 -12.2 Z" fill={hair} />
          {variant % 3 === 0 ? (
            <>
              <path d="M -6 -11 Q -8 -2 -6.2 6" fill={hair} />
              <path d="M 6 -11 Q 8 -2 6.2 6" fill={hair} />
            </>
          ) : variant % 3 === 1 ? (
            <>
              <path d="M -5.8 -11 Q -7.2 -2 -5.5 3" fill={hair} />
              <path d="M 5.8 -11 Q 7.2 -2 5.5 3" fill={hair} />
            </>
          ) : (
            <path d="M -5.5 -13 Q 0 -11.5 5.5 -13" fill="none" stroke={hair} strokeWidth={2.2} strokeLinecap="round" />
          )}
        </g>
      ) : variant < 3 ? (
        <path d="M -5.8 -12 Q 0 -18 5.8 -12 Q 5.6 -10.4 0 -10.8 Q -5.6 -10.4 -5.8 -12 Z" fill={hair} />
      ) : variant < 5 ? (
        <path d="M -6 -11.6 Q 0 -17.5 5.6 -12.2 Q 5.4 -10.4 0.4 -10.8 Q -5 -10.6 -6 -11.6 Z" fill={hair} />
      ) : variant === 6 ? (
        <ellipse cx={0} cy={-13.2} rx={5.5} ry={3} fill={hair} />
      ) : (
        <>
          <path d="M -5.8 -12 Q 0 -17.5 5.8 -12 Q 5.5 -10.5 0 -11 Q -5.5 -10.5 -5.8 -12 Z" fill={hair} />
          <path d="M -1 -18 Q 2 -16 4 -13" fill="none" stroke={skin} strokeWidth={0.5} opacity={0.4} />
        </>
      )}

      {/* Face */}
      <path d="M -4 -11 Q -2.7 -11.6 -1.4 -10.9" fill="none" stroke={hair} strokeWidth={0.8} strokeLinecap="round" />
      <path d="M 1.4 -10.9 Q 2.7 -11.6 4 -11" fill="none" stroke={hair} strokeWidth={0.8} strokeLinecap="round" />
      <ellipse cx={-2.3} cy={-9.4} rx={1.0} ry={1.1} fill="#fff" />
      <ellipse cx={2.3} cy={-9.4} rx={1.0} ry={1.1} fill="#fff" />
      <ellipse cx={-2.25} cy={-9.35} rx={0.55} ry={0.62} fill="#3a2818" />
      <ellipse cx={2.35} cy={-9.35} rx={0.55} ry={0.62} fill="#3a2818" />
      <circle cx={-2.05} cy={-9.55} r={0.2} fill="#fff" />
      <circle cx={2.55} cy={-9.55} r={0.2} fill="#fff" />
      {glasses && (
        <g fill="none" stroke="#2c333c" strokeWidth={0.7}>
          <ellipse cx={-2.3} cy={-9.4} rx={1.5} ry={1.35} />
          <ellipse cx={2.3} cy={-9.4} rx={1.5} ry={1.35} />
          <path d="M -0.8 -9.4 H 0.8" />
        </g>
      )}
      <path d="M 0 -8.8 L -0.7 -6.5 Q 0 -6.1 0.7 -6.5 Z" fill={skinShade} opacity={0.35} />
      {beard && (
        <path d="M -3 -6.2 Q 0 -3.5 3 -6.2 Q 0 -5.2 -3 -6.2 Z" fill={hair} opacity={0.55} />
      )}
      <path
        d={
          isTalking
            ? "M -1.6 -5.2 Q 0 -3.6 1.6 -5.2"
            : working
              ? "M -1.5 -5.3 Q 0 -4.8 1.5 -5.3"
              : "M -1.8 -5.4 Q 0 -4.5 1.8 -5.4"
        }
        fill="none"
        stroke="#9a4a2a"
        strokeWidth={0.9}
        strokeLinecap="round"
      />
      {isFemale && (
        <>
          <ellipse cx={-4.2} cy={-7} rx={1.1} ry={0.7} fill="#e8a0a0" opacity={0.3} />
          <ellipse cx={4.2} cy={-7} rx={1.1} ry={0.7} fill="#e8a0a0" opacity={0.3} />
        </>
      )}

      {/* Soft speech bubble when talking */}
      {isTalking && (
        <g transform="translate(12,-18)">
          <ellipse cx={0} cy={0} rx={5} ry={3.5} fill="#fff" opacity={0.85} />
          <circle cx={-1.5} cy={0} r={0.7} fill="#64748b" />
          <circle cx={0} cy={0} r={0.7} fill="#64748b" />
          <circle cx={1.5} cy={0} r={0.7} fill="#64748b" />
        </g>
      )}

      <circle
        cx={0}
        cy={50}
        r={2.8}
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

      <g transform="translate(12,-21)">
        <circle r={6.5} fill="#1a2330" stroke="#c4a35a" strokeWidth={1.1} />
        <text textAnchor="middle" y={2.8} fill="#c4a35a" fontSize={7.5} fontWeight={800}>
          {Math.min(5, Math.max(1, level))}
        </text>
      </g>

      <rect x={-18} y={-34} width={36} height={9} rx={3} fill="#15202b" opacity={0.9} />
      <text
        y={-27}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={8}
        fontWeight={700}
        fontFamily="var(--font-display)"
      >
        {name}
      </text>
    </g>
  );
}
