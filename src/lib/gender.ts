const FEMALE_NAMES = [
  "ليلى",
  "نور",
  "منى",
  "سارة",
  "رنا",
  "مريم",
  "ندى",
  "سلمى",
  "لينا",
  "حنان",
  "آية",
  "ريم",
  "دانة",
  "جواهر",
  "هند",
];

export function isFemale(gender: string | null | undefined, name?: string): boolean {
  if (gender === "female") return true;
  if (gender === "male") return false;
  return !!name && FEMALE_NAMES.some((n) => name.includes(n));
}

/** Lazy wrapper — avoids circular import with voice.ts at module init. */
export function speakArabic(
  text: string,
  gender: string | null | undefined,
  name?: string,
  agentId?: string
) {
  void import("./voice").then(({ speakAsAgent }) => {
    speakAsAgent(text, { gender, name, agentId: agentId || name || "agent" });
  });
}
