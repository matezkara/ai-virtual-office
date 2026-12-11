import { motionPhase, type MotionPhase } from "@/lib/schedule";
import {
  PLAN_DESKS,
  PLAN_IDLE,
  PLAN_LOUNGE,
  PLAN_MEETING_SEATS,
  PLAN_RECEPTION_SPOT,
  PLAN_ROOMS,
  buildCorridorPath,
  type Vec2,
} from "./planGeometry";

export type { Vec2 };
export { CORRIDOR_X } from "./planGeometry";

/** Compatibility map used by Office2DView / desks */
export const ROOMS: Record<
  string,
  { label: string; x: number; z: number; w: number; d: number; color: string }
> = Object.fromEntries(
  PLAN_ROOMS.map((r) => [
    r.code,
    {
      label: r.label,
      x: r.x,
      z: r.z,
      w: r.w ?? (r.r ? r.r * 2 : 3),
      d: r.d ?? (r.r ? r.r * 2 : 3),
      color: r.color,
    },
  ])
);

export const DESKS = PLAN_DESKS;
export const LOUNGE_SPOTS = PLAN_LOUNGE;
export const IDLE_SPOTS = PLAN_IDLE;
export const MEETING_SEATS = PLAN_MEETING_SEATS;
export const RECEPTION = PLAN_RECEPTION_SPOT;

export function buildPath(from: Vec2, to: Vec2): Vec2[] {
  return buildCorridorPath(from, to);
}

export type AgentPhase = MotionPhase;

export function agentPhase(
  status: string,
  inLiveMeeting: boolean,
  nowMs: number,
  agentId: string,
  shiftStart = 0,
  shiftEnd = 24,
  hasOpenTask = false
): AgentPhase {
  return motionPhase({
    status,
    inLiveMeeting,
    nowMs,
    agentId,
    shiftStart,
    shiftEnd,
    hasOpenTask,
  });
}

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h + id.charCodeAt(i) * (i + 1)) | 0;
  return Math.abs(h);
}

export function deskFor(name: string): Vec2 {
  return DESKS[name] || RECEPTION;
}

export function loungeFor(agentId: string): Vec2 {
  return LOUNGE_SPOTS[hashId(agentId) % LOUNGE_SPOTS.length];
}

export function idleFor(agentId: string): Vec2 {
  return IDLE_SPOTS[hashId(agentId) % IDLE_SPOTS.length];
}
