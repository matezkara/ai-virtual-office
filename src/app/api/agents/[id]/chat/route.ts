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

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  const dbMessages = await prisma.message.findMany({
    where: { agentId: params.id },
    orderBy: { createdAt: "asc" },
    take: 100,
  });
  const fromDb = dbMessages.map(toDto);
  const merged = mergeMessageLists(cacheGetMessages(params.id), fromDb);
  cacheSetMessages(params.id, merged);

  return NextResponse.json(merged, { headers: privateNoStore });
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

  try {
    const { content } = await req.json();
    if (!content || typeof content !== "string") {
      return NextResponse.json(
        { error: "الرسالة مطلوبة" },
        { status: 400, headers: privateNoStore }
      );
    }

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

    const ceoMsg = await prisma.message.create({
      data: { agentId: agent.id, sender: "CEO", content },
    });
    cacheAppendMessage(agent.id, toDto(ceoMsg));

    const history = await prisma.message.findMany({
      where: { agentId: agent.id },
      orderBy: { createdAt: "desc" },
      take: 12,
    });

    const cached = cacheGetMessages(agent.id);
    const historySource = mergeMessageLists(
      cached,
      history.map(toDto)
    )
      .slice(-12)
      .slice(0, -1)
      .filter((m) => m.sender === "CEO" || m.sender === "AGENT");

    const chatHistory = historySource.map((m) => ({
      role: (m.sender === "CEO" ? "user" : "assistant") as "user" | "assistant",
      content: m.content,
    }));

    const system = `${agent.systemPrompt}\n\nالحواجز: ${agent.guardrails}\nالقسم: ${agent.department.name}\nالحالة: ${agent.status}\nأجب دائماً بالعربية بشكل مهني ومختصر.`;

    const reply = await chatCompletion(system, content, chatHistory);

    const agentMsg = await prisma.message.create({
      data: { agentId: agent.id, sender: "AGENT", content: reply },
    });
    const dto = toDto(agentMsg);
    cacheAppendMessage(agent.id, dto);

    return NextResponse.json(dto, { headers: privateNoStore });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "فشل الإرسال" },
      { status: 500, headers: privateNoStore }
    );
  }
}
