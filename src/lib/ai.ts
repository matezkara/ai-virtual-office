/**
 * Gemini chat via native generateContent (primary) with OpenAI-compat fallback.
 * Bound secrets: AI_API_KEY, AI_BASE_URL (optional), AI_MODEL (optional).
 */

/** Strip quotes / Bearer prefix that sometimes land in bound secret values. */
export function cleanAiSecret(raw: string | undefined | null): string {
  if (!raw) return "";
  let s = raw.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1).trim();
  }
  if (/^bearer\s+/i.test(s)) s = s.replace(/^bearer\s+/i, "").trim();
  return s;
}

export function isAiConfigured(): boolean {
  return Boolean(cleanAiSecret(process.env.AI_API_KEY));
}

function apiKey(): string {
  return cleanAiSecret(process.env.AI_API_KEY);
}

function agentNameFromPrompt(systemPrompt: string): string {
  const nameMatch = systemPrompt.match(/اسمك[:\s]+([^\n.،]+)/);
  return nameMatch?.[1]?.trim() || "الموظف";
}

function offlineReply(
  systemPrompt: string,
  userMessage: string,
  reason: "missing_key" | "api_error",
  detail?: string
): string {
  const name = agentNameFromPrompt(systemPrompt);
  const short = userMessage.slice(0, 80);
  const hint =
    reason === "missing_key"
      ? "وضع تجريبي — مفتاح AI غير مضبوط على الخادم"
      : detail
        ? `تعذر الرد من Gemini: ${detail}`
        : "تعذر الاتصال بخدمة AI — تحقق من المفتاح والنموذج وAI_BASE_URL";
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

function preferredModels(): string[] {
  const primary = cleanAiSecret(process.env.AI_MODEL) || "gemini-2.0-flash";
  const fallbacks = [
    primary,
    "gemini-2.0-flash",
    "gemini-2.0-flash-001",
    "gemini-2.5-flash",
    "gemini-1.5-flash",
    "gemini-1.5-flash-latest",
    "gemini-flash-latest",
  ];
  return Array.from(new Set(fallbacks.filter(Boolean)));
}

type ChatTurn = { role: "user" | "assistant" | "system"; content: string };

function toGeminiContents(history: ChatTurn[], userMessage: string) {
  const contents: { role: "user" | "model"; parts: { text: string }[] }[] = [];
  for (const h of history) {
    if (h.role === "system") continue;
    contents.push({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.content }],
    });
  }
  contents.push({ role: "user", parts: [{ text: userMessage }] });
  return contents;
}

function extractGeminiText(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const d = data as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const parts = d.candidates?.[0]?.content?.parts || [];
  const text = parts
    .map((p) => p.text || "")
    .join("")
    .trim();
  return text || null;
}

async function callGeminiNative(
  systemPrompt: string,
  userMessage: string,
  history: ChatTurn[],
  model: string
): Promise<{ ok: true; text: string } | { ok: false; detail: string; retryModel?: boolean }> {
  const key = apiKey();
  // Prefer header auth — some hosts strip query API keys
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: toGeminiContents(history, userMessage),
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 600,
        },
      }),
    });
  } catch (e) {
    return {
      ok: false,
      detail: e instanceof Error ? e.message : "فشل الشبكة إلى Gemini",
    };
  }

  const raw = await res.text();
  let data: unknown = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    /* ignore */
  }

  if (!res.ok) {
    const errObj = data as { error?: { message?: string; status?: string } } | null;
    const msg = errObj?.error?.message || raw.slice(0, 160) || res.statusText;
    const retryModel =
      res.status === 404 ||
      res.status === 400 ||
      /not found|NOT_FOUND|invalid model|is not found/i.test(msg);
    return {
      ok: false,
      detail: `HTTP ${res.status}: ${msg}`.slice(0, 220),
      retryModel,
    };
  }

  const text = extractGeminiText(data);
  if (!text) {
    return { ok: false, detail: "رد فارغ من النموذج" };
  }
  return { ok: true, text };
}

async function callOpenAiCompat(
  systemPrompt: string,
  userMessage: string,
  history: ChatTurn[],
  model: string
): Promise<{ ok: true; text: string } | { ok: false; detail: string }> {
  try {
    const OpenAI = (await import("openai")).default;
    const base =
      cleanAiSecret(process.env.AI_BASE_URL) ||
      "https://generativelanguage.googleapis.com/v1beta/openai/";
    const client = new OpenAI({
      apiKey: apiKey(),
      baseURL: base.endsWith("/") ? base : `${base}/`,
    });
    const res = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        ...history.filter((h) => h.role !== "system"),
        { role: "user", content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 600,
    });
    const text = res.choices[0]?.message?.content?.trim();
    if (!text) return { ok: false, detail: "رد فارغ من مسار OpenAI-compat" };
    return { ok: true, text };
  } catch (err) {
    const e = err as { status?: number; message?: string; error?: { message?: string } };
    const detail = [
      e.status != null ? `status=${e.status}` : null,
      e.error?.message || e.message || null,
    ]
      .filter(Boolean)
      .join(" ");
    return { ok: false, detail: detail || "فشل OpenAI-compat" };
  }
}

export async function chatCompletion(
  systemPrompt: string,
  userMessage: string,
  history: ChatTurn[] = []
): Promise<string> {
  if (!isAiConfigured()) {
    return offlineReply(systemPrompt, userMessage, "missing_key");
  }

  const models = preferredModels();
  const errors: string[] = [];

  for (const model of models) {
    const native = await callGeminiNative(systemPrompt, userMessage, history, model);
    if (native.ok) return native.text;
    errors.push(`${model}: ${native.detail}`);
    if (!native.retryModel) {
      // still try remaining models on auth errors? No — bad key won't help
      if (/401|403|API_KEY|PERMISSION|UNAUTHENTICATED/i.test(native.detail)) break;
      // continue to next model for other failures
    }
  }

  const compat = await callOpenAiCompat(systemPrompt, userMessage, history, models[0]);
  if (compat.ok) return compat.text;
  errors.push(`compat: ${compat.detail}`);

  console.error("[ai] chatCompletion failed:", errors.join(" | "));
  return offlineReply(
    systemPrompt,
    userMessage,
    "api_error",
    errors[errors.length - 1]?.slice(0, 160)
  );
}

export async function meetingBroadcast(
  agentName: string,
  role: string,
  topic: string,
  mode: "executive" | "allhands" | "live"
): Promise<string> {
  const prompt = `أنت ${agentName}، ${role}. في اجتماع (${mode}) حول: ${topic}. أجب بجملة أو جملتين بالعربية الفصحى المهنية كمساهمة موجزة.`;
  if (!isAiConfigured()) {
    return `بصفتي ${role}، أؤكد جاهزية فريقي لموضوع «${topic}» وسأتابع التنفيذ فوراً.`;
  }
  try {
    return await chatCompletion(prompt, `قدّم مداخلتك حول: ${topic}`, []);
  } catch (err) {
    console.error("[ai] meetingBroadcast failed:", err);
    return `بصفتي ${role}، أؤكد جاهزية فريقي لموضوع «${topic}».`;
  }
}
