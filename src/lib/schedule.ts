/** 24h shift helpers — company open around the clock with overlapping shifts. */

export type MotionPhase = "desk" | "break" | "meeting" | "idle" | "pending" | "training";

/** True if hour-of-day (0–23) falls in [start, end) wrapping midnight. */
export function inShift(hour: number, start: number, end: number): boolean {
  const s = ((start % 24) + 24) % 24;
  const e = ((end % 24) + 24) % 24;
  if (s === e) return true; // full-day
  if (s < e) return hour >= s && hour < e;
  return hour >= s || hour < e;
}

/** Deterministic break window inside an on-shift block (~15 min every ~2h). */
export function onBreak(nowMs: number, agentId: string): boolean {
  const hash = hashId(agentId);
  const cycle = 2 * 60 * 60 * 1000; // 2h
  const breakLen = 15 * 60 * 1000; // 15m
  const offset = (hash * 9973) % cycle;
  const t = (nowMs + offset) % cycle;
  return t < breakLen;
}

export function motionPhase(opts: {
  status: string;
  inLiveMeeting: boolean;
  nowMs: number;
  agentId: string;
  shiftStart: number;
  shiftEnd: number;
  hasOpenTask: boolean;
}): MotionPhase {
  if (opts.inLiveMeeting) return "meeting";
  if (opts.status === "PENDING_APPROVAL") return "pending";
  if (opts.status === "TRAINING") return "training";

  const hour = new Date(opts.nowMs).getHours();
  const onDuty = inShift(hour, opts.shiftStart, opts.shiftEnd);

  if (!onDuty) return "idle";
  if (onBreak(opts.nowMs, opts.agentId)) return "break";
  // Working pose only when actually assigned / marked BUSY
  if (opts.status === "BUSY" || opts.hasOpenTask) return "desk";
  // On shift with nothing to do — calm idle at own desk (not typing/talking)
  return "idle";
}

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h + id.charCodeAt(i) * (i + 1)) | 0;
  return Math.abs(h);
}

export function levelLabel(level: number): string {
  if (level >= 5) return "خبير";
  if (level >= 4) return "متقدم";
  if (level >= 3) return "ماهر";
  if (level >= 2) return "متمرّن";
  return "مبتدئ";
}
