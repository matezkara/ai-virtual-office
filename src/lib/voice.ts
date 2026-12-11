/**
 * Per-employee Arabic voice profiles via the browser SpeechSynthesis API.
 * Same name/id always maps to the same pitch/rate/voice index so staff
 * do not all sound identical when only a few system voices exist.
 */

import { isFemale } from "./gender";

export type VoiceProfile = {
  label: string;
  pitch: number;
  rate: number;
  voiceIndex: number;
  female: boolean;
};

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Stable voice knobs for one employee. */
export function getVoiceProfile(
  agentId: string,
  name?: string | null,
  gender?: string | null
): VoiceProfile {
  const key = `${agentId}|${name || ""}`;
  const h = hashStr(key);
  const female = isFemale(gender, name || undefined);
  const t = (h % 1000) / 1000;
  const t2 = ((h >>> 10) % 1000) / 1000;

  const pitch = female ? lerp(1.02, 1.38, t) : lerp(0.72, 1.08, t);
  const rate = lerp(0.88, 1.12, t2);
  const voiceIndex = h % 97;

  const tone = female ? "صوت نسائي" : "صوت رجالي";
  const label = `${tone} · نبرة ${Math.round(pitch * 100)}`;

  return { label, pitch, rate, voiceIndex, female };
}

function pickVoice(
  profile: VoiceProfile,
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const ar = voices.filter((v) => v.lang.toLowerCase().startsWith("ar"));
  const pool = ar.length ? ar : voices;

  const gendered = pool.filter((v) =>
    profile.female
      ? /female|woman|حنان|نورا|salma|laila|zira|samantha|heera|natalie/i.test(v.name)
      : /male|man|maged|naayf|tarik|david|mark|omar|hassan/i.test(v.name)
  );
  const shortlist = gendered.length ? gendered : pool;
  return shortlist[profile.voiceIndex % shortlist.length] || shortlist[0] || null;
}

function forSpeech(text: string): string {
  return text
    .replace(/\(تعذر الرد من Gemini:[^)]*\)/gi, "")
    .replace(/\(وضع تجريبي[^)]*\)/gi, "")
    .replace(/[*_`#]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 560);
}

let voicesReady = false;

/** Chrome loads voices asynchronously — call once from the client. */
export function warmVoices(): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const load = () => {
    window.speechSynthesis.getVoices();
    voicesReady = true;
  };
  load();
  if (!voicesReady) {
    window.speechSynthesis.addEventListener("voiceschanged", load, { once: true });
  }
}

export type SpeakOptions = {
  agentId?: string;
  name?: string | null;
  gender?: string | null;
  onEnd?: () => void;
  onStart?: () => void;
};

/** Speak as a specific employee — distinct from other staff. */
export function speakAsAgent(text: string, opts: SpeakOptions = {}): void {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    opts.onEnd?.();
    return;
  }
  const cleaned = forSpeech(text);
  if (!cleaned) {
    opts.onEnd?.();
    return;
  }

  warmVoices();
  window.speechSynthesis.cancel();

  const profile = getVoiceProfile(
    opts.agentId || opts.name || "agent",
    opts.name,
    opts.gender
  );
  const u = new SpeechSynthesisUtterance(cleaned);
  u.lang = "ar-SA";
  u.pitch = profile.pitch;
  u.rate = profile.rate;
  const voices = window.speechSynthesis.getVoices();
  const voice = pickVoice(profile, voices);
  if (voice) {
    u.voice = voice;
    if (voice.lang) u.lang = voice.lang;
  }

  u.onstart = () => opts.onStart?.();
  u.onend = () => opts.onEnd?.();
  u.onerror = () => opts.onEnd?.();

  // Some browsers need a tick after cancel before speak
  window.setTimeout(() => window.speechSynthesis.speak(u), 40);
}

/** Stop any in-progress utterance. */
export function stopSpeaking(): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
}
