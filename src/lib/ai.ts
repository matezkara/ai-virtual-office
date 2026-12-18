/**
 * Gemini chat via native generateContent (primary) with OpenAI-compat fallback.
 * Bound secrets: AI_API_KEY[, _2, _3], AI_BASE_URL (optional), AI_MODEL (optional).
 * Extra keys may also be stored owner-only in AppSetting (see /settings).
 *
 * Note (Dec 2026): gemini-2.0-flash / 2.0-flash-lite were shut down 2026-06-01.
 * Retired ids are remapped so an old AI_MODEL secret still works.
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
  return collectEnvApiKeys().length > 0;
}

function collectEnvApiKeys(): string[] {
  return ["AI_API_KEY", "AI_API_KEY_2", "AI_API_KEY_3"]
    .map((name) => cleanAiSecret(process.env[name]))
    .filter((k) => k.length >= 8);
}

/** True when a reply is the offline/timeout stub — not real Gemini output. */
export function isAiFailureText(text: string): boolean {
  return /تعذر الرد من Gemini|وضع تجريبي — مفتاح AI|تعذر إكمال المهمة عبر Gemini|تعذر الاتصال بخدمة AI/i.test(
    text
  );
}

export type AiChatResult =
  | { ok: true; text: string }
  | { ok: false; text: string; error: string };

async function resolveApiKeys(): Promise<string[]> {
  const envKeys = collectEnvApiKeys();
  let dbKeys: string[] = [];
  try {
    const { listRawAiKeysFromDb } = await import("./appSettings");
    dbKeys = await listRawAiKeysFromDb();
  } catch {
    /* DB may not be ready yet */
  }
  return Array.from(new Set([...envKeys, ...dbKeys]));
}

async function resolveModel(): Promise<string> {
  try {
    const { getAiModelOverride } = await import("./appSettings");
    const over = await getAiModelOverride();
    if (over) return normalizeModelId(over);
  } catch {
    /* ignore */
  }
  return normalizeModelId(cleanAiSecret(process.env.AI_MODEL) || DEFAULT_AI_MODEL);
}

async function resolveBaseUrl(): Promise<string> {
  try {
    const { getAiBaseOverride } = await import("./appSettings");
    const over = await getAiBaseOverride();
    if (over) return over;
  } catch {
    /* ignore */
  }
  return cleanAiSecret(process.env.AI_BASE_URL);
}

/** Current fast default — replacement for shut-down gemini-2.0-flash. */
export const DEFAULT_AI_MODEL = "gemini-3.6-flash";

/** Map shut-down / deprecated model ids → working replacements. */
const RETIRED_MODEL_MAP: Record<string, string> = {
  "gemini-2.0-flash": "gemini-3.6-flash",
  "gemini-2.0-flash-001": "gemini-3.6-flash",
  "gemini-2.0-flash-exp": "gemini-3.6-flash",
  "gemini-2.0-flash-lite": "gemini-3.1-flash-lite",
  "gemini-2.0-flash-lite-001": "gemini-3.1-flash-lite",
  "gemini-1.5-flash": "gemini-3.6-flash",
  "gemini-1.5-flash-latest": "gemini-3.6-flash",
  "gemini-1.5-pro": "gemini-3.8-flash",
  "gemini-pro": "gemini-3.6-flash",
  "gemini-2.5-flash": "gemini-3.5-flash-lite",
  "gemini-2.5-pro": "gemini-3.8-flash",
};

function normalizeModelId(raw: string): string {
  let m = cleanAiSecret(raw);
  if (m.toLowerCase().startsWith("models/")) m = m.slice("models/".length);
  const mapped = RETIRED_MODEL_MAP[m] || RETIRED_MODEL_MAP[m.toLowerCase()];
  return mapped || m;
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
    return `تعذر إكمال المهمة عبر Gemini (${hint}). المهمة لم تُنجَز — أعد التنفيذ من القائمة أو راجع المفاتيح في الإعدادات. الطلب: «${short}».`;
  }
  return `مرحباً، أنا ${name}. استلمت طلبك بخصوص «${short}». سأعمل عليه وفقاً لصلاحياتي وحواجز الأمان الخاصة بي، وسأوافيك بالتحديث قريباً. (${hint})`;
}

/** Keep the list short — long cascades cause Live 502 gateway timeouts. */
function preferredModels(primaryRaw?: string): string[] {
  const primary = normalizeModelId(
    primaryRaw || cleanAiSecret(process.env.AI_MODEL) || DEFAULT_AI_MODEL
  );
  const fallbacks = [primary, "gemini-3.6-flash", "gemini-flash-latest"];
  return Array.from(new Set(fallbacks.map(normalizeModelId).filter(Boolean))).slice(
    0,
    2
  );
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

/** Per-request Gemini budget — leave headroom under route maxDuration (60s). */
const PER_CALL_MS = 28_000;

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timeout:${label}:${ms}ms`)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}

async function callGeminiNative(
  systemPrompt: string,
  userMessage: string,
  history: ChatTurn[],
  model: string,
  key: string,
  opts: { useQueryKey?: boolean; inlineSystem?: boolean } = {}
): Promise<{ ok: true; text: string } | { ok: false; detail: string; retryModel?: boolean }> {
  const qs = opts.useQueryKey ? `?key=${encodeURIComponent(key)}` : "";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent${qs}`;

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (!opts.useQueryKey) headers["x-goog-api-key"] = key;

  const body: Record<string, unknown> = {
    contents: opts.inlineSystem
      ? toGeminiContents(
          [{ role: "user", content: `تعليمات النظام:\n${systemPrompt}` }, ...history],
          userMessage
        )
      : toGeminiContents(history, userMessage),
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 800,
    },
  };
  if (!opts.inlineSystem) {
    body.systemInstruction = { parts: [{ text: systemPrompt }] };
  }

  let res: Response;
  try {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), PER_CALL_MS);
    try {
      res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: ac.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "فشل الشبكة إلى Gemini";
    return {
      ok: false,
      detail: /abort|timeout/i.test(msg) ? `timeout ${PER_CALL_MS}ms` : msg,
      retryModel: true,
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
      /not found|NOT_FOUND|invalid model|is not found|unsupported/i.test(msg);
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

function openaiCompatBase(configuredRaw?: string): string {
  const configured = cleanAiSecret(configuredRaw ?? process.env.AI_BASE_URL);
  const fallback = "https://generativelanguage.googleapis.com/v1beta/openai/";
  if (!configured) return fallback;
  // If someone bound the native root by mistake, force the openai compat path.
  if (
    /generativelanguage\.googleapis\.com/i.test(configured) &&
    !/\/openai\/?$/i.test(configured)
  ) {
    return fallback;
  }
  return configured.endsWith("/") ? configured : `${configured}/`;
}

async function callOpenAiCompat(
  systemPrompt: string,
  userMessage: string,
  history: ChatTurn[],
  model: string,
  key: string,
  baseUrl?: string
): Promise<{ ok: true; text: string } | { ok: false; detail: string; retryModel?: boolean }> {
  try {
    const OpenAI = (await import("openai")).default;
    const client = new OpenAI({
      apiKey: key,
      baseURL: openaiCompatBase(baseUrl),
    });
    const res = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        ...history.filter((h) => h.role !== "system"),
        { role: "user", content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 800,
    });
    const text = res.choices[0]?.message?.content?.trim();
    if (!text) return { ok: false, detail: "رد فارغ من مسار OpenAI-compat" };
    return { ok: true, text };
  } catch (err) {
    const e = err as { status?: number; message?: string; error?: { message?: string } };
    const msg = e.error?.message || e.message || "";
    const detail = [
      e.status != null ? `status=${e.status}` : null,
      msg || null,
    ]
      .filter(Boolean)
      .join(" ");
    const retryModel =
      e.status === 404 ||
      e.status === 400 ||
      /not found|NOT_FOUND|invalid model|is not found/i.test(msg);
    return {
      ok: false,
      detail: detail || "فشل OpenAI-compat",
      retryModel,
    };
  }
}

/** Overall budget under route maxDuration=60s. */
const OVERALL_BUDGET_MS = 52_000;

export async function chatCompletion(
  systemPrompt: string,
  userMessage: string,
  history: ChatTurn[] = []
): Promise<string> {
  const result = await chatCompletionResult(systemPrompt, userMessage, history);
  return result.text;
}

export async function chatCompletionResult(
  systemPrompt: string,
  userMessage: string,
  history: ChatTurn[] = []
): Promise<AiChatResult> {
  const keys = await resolveApiKeys();
  if (keys.length === 0) {
    const text = offlineReply(systemPrompt, userMessage, "missing_key");
    return { ok: false, text, error: "missing_key" };
  }

  try {
    const text = await withTimeout(
      chatCompletionInner(systemPrompt, userMessage, history, keys),
      OVERALL_BUDGET_MS,
      "chatCompletion"
    );
    if (isAiFailureText(text)) {
      return { ok: false, text, error: "api_error" };
    }
    return { ok: true, text };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "timeout";
    console.error("[ai] chatCompletion budget:", msg);
    const text = offlineReply(systemPrompt, userMessage, "api_error", msg.slice(0, 120));
    return { ok: false, text, error: msg.slice(0, 160) };
  }
}

async function chatCompletionInner(
  systemPrompt: string,
  userMessage: string,
  history: ChatTurn[],
  keys: string[]
): Promise<string> {
  const modelPrimary = await resolveModel();
  const baseUrl = await resolveBaseUrl();
  const models = preferredModels(modelPrimary);
  const errors: string[] = [];

  for (const key of keys) {
    for (const model of models) {
      let native = await callGeminiNative(
        systemPrompt,
        userMessage,
        history,
        model,
        key
      );
      if (native.ok) return native.text;
      errors.push(`native/${model}: ${native.detail}`);

      if (
        !native.ok &&
        /401|403|API_KEY|PERMISSION|UNAUTHENTICATED/i.test(native.detail)
      ) {
        native = await callGeminiNative(
          systemPrompt,
          userMessage,
          history,
          model,
          key,
          { useQueryKey: true }
        );
        if (native.ok) return native.text;
        errors.push(`native-qkey/${model}: ${native.detail}`);
        // Try next API key on auth failure.
        break;
      }

      if (
        !native.ok &&
        /systemInstruction|system_instruction|invalid/i.test(native.detail)
      ) {
        native = await callGeminiNative(
          systemPrompt,
          userMessage,
          history,
          model,
          key,
          { inlineSystem: true }
        );
        if (native.ok) return native.text;
        errors.push(`native-inline/${model}: ${native.detail}`);
      }
    }

    const compatModel = models[0];
    if (compatModel) {
      try {
        const compat = await withTimeout(
          callOpenAiCompat(
            systemPrompt,
            userMessage,
            history,
            compatModel,
            key,
            baseUrl || undefined
          ),
          PER_CALL_MS,
          `compat/${compatModel}`
        );
        if (compat.ok) return compat.text;
        errors.push(`compat/${compatModel}: ${compat.detail}`);
      } catch (e) {
        errors.push(
          `compat/${compatModel}: ${e instanceof Error ? e.message : "timeout"}`
        );
      }
    }
  }

  console.error("[ai] chatCompletion failed:", errors.join(" | "));
  const summary =
    errors.find((e) => /404|NOT_FOUND|not found/i.test(e)) ||
    errors[0] ||
    "فشل غير معروف";
  return offlineReply(
    systemPrompt,
    userMessage,
    "api_error",
    summary.slice(0, 180)
  );
}

export async function meetingBroadcast(
  agentName: string,
  role: string,
  topic: string,
  mode: "executive" | "allhands" | "live"
): Promise<string> {
  const prompt = `أنت ${agentName}، ${role}. في اجتماع (${mode}) حول: ${topic}. أجب بجملة أو جملتين بالعربية الفصحى المهنية كمساهمة موجزة.`;
  try {
    const result = await chatCompletionResult(
      prompt,
      `قدّم مداخلتك حول: ${topic}`,
      []
    );
    if (!result.ok) {
      return `بصفتي ${role}، تعذر الرد الآن (${result.error}). سأعود لموضوع «${topic}» بعد استعادة الخدمة.`;
    }
    return result.text;
  } catch (err) {
    console.error("[ai] meetingBroadcast failed:", err);
    return `بصفتي ${role}، تعذر الرد حول «${topic}» حالياً.`;
  }
}
