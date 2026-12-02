export function isFemale(gender: string | null | undefined, name?: string): boolean {
  if (gender === "female") return true;
  if (gender === "male") return false;
  const femaleNames = ["ليلى", "نور", "منى", "سارة", "رنا", "مريم", "ندى"];
  return !!name && femaleNames.some((n) => name.includes(n));
}

export function speakArabic(text: string, gender: string | null | undefined, name?: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ar-SA";
  const female = isFemale(gender, name);
  u.pitch = female ? 1.15 : 0.9;
  u.rate = 1;
  const voices = window.speechSynthesis.getVoices();
  const ar = voices.filter((v) => v.lang.toLowerCase().startsWith("ar"));
  const prefer = ar.find((v) =>
    female
      ? /female|woman|حنان|نورا|salma|laila/i.test(v.name)
      : /male|man|maged|naayf|tarik/i.test(v.name)
  );
  u.voice = prefer || ar[0] || null;
  window.speechSynthesis.speak(u);
}
