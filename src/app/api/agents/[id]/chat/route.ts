import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { chatCompletion } from "@/lib/ai";
import { privateNoStore, requireOwner } from "@/lib/auth";
import { AI_RATE, rateLimitAi } from "@/lib/rateLimit";
import {
  cacheAppendMessage,
  cacheGetMessages,
  cacheSetMessages,
  mergeMessageLists,
} from "@/lib/messageCache";
import type { MessageDTO } from "@/lib/types";

export const dynamic = "force-dynamic";
/** Host gateway often 502s if we exceed ~30s — stay under that. */
export const maxDuration = 60;

function toDto(m: {
  id: string;
  agentId: string;
  sender: string;
  content: string;
  createdAt: Date;
}): MessageDTO {
  return {
    id: m.id,
    agentId: m.agentId,
    sender: m.sender as MessageDTO["sender"],
    content: m.content,
    createdAt: m.createdAt.toISOString(),
  };
}

function syntheticDto(
  agentId: string,
  sender: MessageDTO["sender"],
  content: string
): MessageDTO {
  return {
    id: `local-${sender.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    agentId,
    sender,
    content,
    createdAt: new Date().toISOString(),
  };
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  try {
    const dbMessages = await prisma.message.findMany({
      where: { agentId: params.id },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    const fromDb = dbMessages.map(toDto);
    const merged = mergeMessageLists(cacheGetMessages(params.id), fromDb);
    cacheSetMessages(params.id, merged);

    return NextResponse.json(merged, { headers: privateNoStore });
  } catch (e) {
    console.error("[chat GET]", e);
    // Ephemeral DB may be mid-reseed — still return cache so clients keep history.
    return NextResponse.json(cacheGetMessages(params.id), {
      headers: privateNoStore,
    });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  const limited = rateLimitAi(
    req,
    "chat",
    { perMinute: AI_RATE.chatPerMinute, perDay: AI_RATE.chatPerDay },
    identity
  );
  if (limited) return limited;

  let content = "";
  try {
    const body = await req.json();
    content = typeof body?.content === "string" ? body.content.trim() : "";
  } catch {
    return NextResponse.json(
      { error: "جسم الطلب غير صالح" },
      { status: 400, headers: privateNoStore }
    );
  }

  if (!content) {
    return NextResponse.json(
      { error: "الرسالة مطلوبة" },
      { status: 400, headers: privateNoStore }
    );
  }
  // Cap body size to avoid giant prompts stalling Live.
  if (content.length > 4000) {
    content = content.slice(0, 4000);
  }

  try {
    const agent = await prisma.agent.findUnique({
      where: { id: params.id },
      include: { department: true },
    });
    if (!agent) {
      return NextResponse.json(
        { error: "الموظف غير موجود" },
        { status: 404, headers: privateNoStore }
      );
    }

    let ceoDto: MessageDTO;
    try {
      const ceoMsg = await prisma.message.create({
        data: { agentId: agent.id, sender: "CEO", content },
      });
      ceoDto = toDto(ceoMsg);
    } catch (e) {
      console.error("[chat] ceo persist", e);
      ceoDto = syntheticDto(agent.id, "CEO", content);
    }
    cacheAppendMessage(agent.id, ceoDto);

    let historySource: MessageDTO[] = [];
    try {
      const history = await prisma.message.findMany({
        where: { agentId: agent.id },
        orderBy: { createdAt: "desc" },
        take: 12,
      });
      historySource = mergeMessageLists(cacheGetMessages(agent.id), history.map(toDto))
        .slice(-12)
        .slice(0, -1)
        .filter((m) => m.sender === "CEO" || m.sender === "AGENT");
    } catch {
      historySource = cacheGetMessages(agent.id)
        .filter((m) => m.sender === "CEO" || m.sender === "AGENT")
        .slice(-11);
    }

    const chatHistory = historySource.map((m) => ({
      role: (m.sender === "CEO" ? "user" : "assistant") as "user" | "assistant",
      content: m.content,
    }));

    const system = `${agent.systemPrompt}\n\nالحواجز: ${agent.guardrails}\nالقسم: ${agent.department.name}\nالحالة: ${agent.status}\nأجب دائماً بالعربية بشكل مهني ومختصر.`;

    // chatCompletion always resolves (offline fallback) — never throw to gateway.
    const reply = await chatCompletion(system, content, chatHistory);

    let dto: MessageDTO;
    try {
      const agentMsg = await prisma.message.create({
        data: { agentId: agent.id, sender: "AGENT", content: reply },
      });
      dto = toDto(agentMsg);
    } catch (e) {
      console.error("[chat] agent persist", e);
      dto = syntheticDto(agent.id, "AGENT", reply);
    }
    cacheAppendMessage(agent.id, dto);

    return NextResponse.json(dto, { headers: privateNoStore });
  } catch (e) {
    console.error("[chat POST]", e);
    // Last resort: still return an agent-shaped reply so the client never shows bare 502.
    const fallback = syntheticDto(
      params.id,
      "AGENT",
      "تعذر إكمال الرد من الخادم الآن — أعد المحاولة خلال لحظات. (تم حفظ رسالتك محلياً)"
    );
    cacheAppendMessage(params.id, fallback);
    return NextResponse.json(fallback, { status: 200, headers: privateNoStore });
  }
}
