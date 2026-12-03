import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { chatCompletion } from "@/lib/ai";
import { privateNoStore, requireOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  // CEO chat history is owner-only on a public app.
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  const messages = await prisma.message.findMany({
    where: { agentId: params.id },
    orderBy: { createdAt: "asc" },
    take: 100,
  });
  return NextResponse.json(
    messages.map((m) => ({
      id: m.id,
      agentId: m.agentId,
      sender: m.sender,
      content: m.content,
      createdAt: m.createdAt.toISOString(),
    })),
    { headers: privateNoStore }
  );
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  try {
    const { content } = await req.json();
    if (!content || typeof content !== "string") {
      return NextResponse.json({ error: "الرسالة مطلوبة" }, { status: 400, headers: privateNoStore });
    }

    const agent = await prisma.agent.findUnique({
      where: { id: params.id },
      include: { department: true },
    });
    if (!agent) {
      return NextResponse.json({ error: "الموظف غير موجود" }, { status: 404, headers: privateNoStore });
    }

    await prisma.message.create({
      data: { agentId: agent.id, sender: "CEO", content },
    });

    const history = await prisma.message.findMany({
      where: { agentId: agent.id },
      orderBy: { createdAt: "desc" },
      take: 12,
    });

    const chatHistory = history
      .reverse()
      .slice(0, -1)
      .filter((m) => m.sender === "CEO" || m.sender === "AGENT")
      .map((m) => ({
        role: (m.sender === "CEO" ? "user" : "assistant") as "user" | "assistant",
        content: m.content,
      }));

    const system = `${agent.systemPrompt}\n\nالحواجز: ${agent.guardrails}\nالقسم: ${agent.department.name}\nالحالة: ${agent.status}\nأجب دائماً بالعربية بشكل مهني ومختصر.`;

    const reply = await chatCompletion(system, content, chatHistory);

    const agentMsg = await prisma.message.create({
      data: { agentId: agent.id, sender: "AGENT", content: reply },
    });

    return NextResponse.json(
      {
        id: agentMsg.id,
        agentId: agent.id,
        sender: "AGENT",
        content: reply,
        createdAt: agentMsg.createdAt.toISOString(),
      },
      { headers: privateNoStore }
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "فشل الإرسال" }, { status: 500, headers: privateNoStore });
  }
}
