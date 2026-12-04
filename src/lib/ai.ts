import OpenAI from "openai";

export function isAiConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY?.trim());
}

function getClient(): OpenAI | null {
  if (!isAiConfigured()) return null;
  return new OpenAI({
    apiKey: process.env.AI_API_KEY!.trim(),
    baseURL:
      process.env.AI_BASE_URL?.trim() ||
      "https://generativelanguage.googleapis.com/v1beta/openai/",
  });
}

function agentNameFromPrompt(systemPrompt: string): string {
  const nameMatch = systemPrompt.match(/اسمك[:\s]+([^\n.،]+)/);
  return nameMatch?.[1]?.trim() || "الموظف";
}

function offlineReply(
  systemPrompt: string,
  userMessage: string,
  reason: "missing_key" | "api_error"
): string {
  const name = agentNameFromPrompt(systemPrompt);
  const short = userMessage.slice(0, 80);
  const hint =
    reason === "missing_key"
      ? "وضع تجريبي — مفتاح AI غير مضبوط على الخادم"
      : "تعذر الاتصال بخدمة AI — تحقق من المفتاح والنموذج وAI_BASE_URL";
  // Work-execution prompts ask for deliverables — return a stub product, not a chat ack.
  if (userMessage.includes("نفّذ المهمة") || userMessage.includes("المخرجات النهائية")) {
    return [
      `مخرجات عمل من ${name}:`,
      `1) ملخص: تمت معالجة الطلب «${short}» وفق الصلاحيات المتاحة.`,
      "2) خطوات منفّذة: جمع المتطلبات، صياغة مسودة، تجهيز نقاط للمتابعة.",
      "3) التوصية: اعتماد المسودة أو طلب تعديل من المدير.",
      `(${hint})`,
    ].join("\n");
  }
  return `مرحباً، أنا ${name}. استلمت طلبك بخصوص «${short}». سأعمل عليه وفقاً لصلاحياتي وحواجز الأمان الخاصة بي، وسأوافيك بالتحديث قريباً. (${hint})`;
}

function errorDetail(err: unknown): string {
  if (!err || typeof err !== "object") return String(err);
  const e = err as {
    message?: string;
    status?: number;
    code?: string;
    error?: { message?: string };
  };
  const parts = [
    e.status != null ? `status=${e.status}` : null,
    e.code ? `code=${e.code}` : null,
    e.error?.message || e.message || null,
  ].filter(Boolean);
  return parts.join(" ") || "unknown";
}

export async function chatCompletion(
  systemPrompt: string,
  userMessage: string,
  history: { role: "user" | "assistant" | "system"; content: string }[] = []
): Promise<string> {
  const client = getClient();
  if (!client) {
    return offlineReply(systemPrompt, userMessage, "missing_key");
  }
  try {
    const model = process.env.AI_MODEL?.trim() || "gemini-2.0-flash";
    const res = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 600,
    });
    const text = res.choices[0]?.message?.content?.trim();
    if (text) return text;
    console.error("[ai] empty completion for model", model);
    return offlineReply(systemPrompt, userMessage, "api_error");
  } catch (err) {
    console.error("[ai] chatCompletion failed:", errorDetail(err));
    return offlineReply(systemPrompt, userMessage, "api_error");
  }
}

export async function meetingBroadcast(
  agentName: string,
  role: string,
  topic: string,
  mode: "executive" | "allhands" | "live"
): Promise<string> {
  const client = getClient();
  const prompt = `أنت ${agentName}، ${role}. في اجتماع (${mode}) حول: ${topic}. أجب بجملة أو جملتين بالعربية الفصحى المهنية كمساهمة موجزة.`;
  if (!client) {
    return `بصفتي ${role}، أؤكد جاهزية فريقي لموضوع «${topic}» وسأتابع التنفيذ فوراً.`;
  }
  try {
    const model = process.env.AI_MODEL?.trim() || "gemini-2.0-flash";
    const res = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: prompt },
        { role: "user", content: `قدّم مداخلتك حول: ${topic}` },
      ],
      temperature: 0.8,
      max_tokens: 200,
    });
    return res.choices[0]?.message?.content?.trim() || `أتفق مع توجه الاجتماع بخصوص ${topic}.`;
  } catch (err) {
    console.error("[ai] meetingBroadcast failed:", errorDetail(err));
    return `بصفتي ${role}، أؤكد جاهزية فريقي لموضوع «${topic}».`;
  }
}
