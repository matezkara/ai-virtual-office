import OpenAI from "openai";

function getClient(): OpenAI | null {
  const key = process.env.AI_API_KEY?.trim();
  if (!key) return null;
  return new OpenAI({
    apiKey: key,
    baseURL:
      process.env.AI_BASE_URL ||
      "https://generativelanguage.googleapis.com/v1beta/openai/",
  });
}

export async function chatCompletion(
  systemPrompt: string,
  userMessage: string,
  history: { role: "user" | "assistant" | "system"; content: string }[] = []
): Promise<string> {
  const client = getClient();
  if (!client) {
    return mockReply(systemPrompt, userMessage);
  }
  try {
    const model = process.env.AI_MODEL || "gemini-2.0-flash";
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
    return res.choices[0]?.message?.content?.trim() || mockReply(systemPrompt, userMessage);
  } catch {
    return mockReply(systemPrompt, userMessage);
  }
}

function mockReply(systemPrompt: string, userMessage: string): string {
  const nameMatch = systemPrompt.match(/اسمك[:\s]+([^\n.،]+)/);
  const name = nameMatch?.[1]?.trim() || "الموظف";
  const short = userMessage.slice(0, 80);
  return `مرحباً، أنا ${name}. استلمت طلبك بخصوص «${short}». سأعمل عليه وفقاً لصلاحياتي وحواجز الأمان الخاصة بي، وسأوافيك بالتحديث قريباً. (وضع تجريبي بدون مفتاح AI)`;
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
    const model = process.env.AI_MODEL || "gemini-2.0-flash";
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
  } catch {
    return `بصفتي ${role}، أؤكد جاهزية فريقي لموضوع «${topic}».`;
  }
}
