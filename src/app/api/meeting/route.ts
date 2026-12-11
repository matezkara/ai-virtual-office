import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { meetingBroadcast } from "@/lib/ai";
import { privateNoStore, requireOwner } from "@/lib/auth";
import { AI_RATE, rateLimitAi } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  const limited = rateLimitAi(
    req,
    "meeting",
    { perMinute: AI_RATE.meetingPerMinute, perDay: AI_RATE.meetingPerDay },
    identity
  );
  if (limited) return limited;

  try {
    const body = await req.json().catch(() => null);
    const rawTopic = typeof body?.topic === "string" ? body.topic.trim() : "";
    if (!rawTopic) {
      return NextResponse.json({ error: "موضوع الاجتماع مطلوب" }, { status: 400, headers: privateNoStore });
    }
    // Bound paid AI spend: short topic + capped speakers.
    const topic = rawTopic.slice(0, 500);
    const meetingMode = body?.mode === "allhands" ? "allhands" : "executive";
    const MAX_SPEAKERS = 6;

    let agents;
    if (meetingMode === "executive") {
      // Heads: كريم، طارق، د.زياد، هشام (and any other heads reporting to CEO)
      agents = await prisma.agent.findMany({
        where: {
          isDepartmentHead: true,
          status: { in: ["ACTIVE", "BUSY"] },
          OR: [{ reportsTo: "CEO" }, { name: { in: ["كريم", "طارق", "د.زياد", "هشام"] } }],
        },
        include: { department: true },
      });
      // Prefer unique named board if present
      const boardNames = new Set(["كريم", "طارق", "د.زياد", "هشام"]);
      const board = agents.filter((a) => boardNames.has(a.name));
      if (board.length >= 3) agents = board;
    } else {
      agents = await prisma.agent.findMany({
        where: { status: { in: ["ACTIVE", "BUSY", "TRAINING"] } },
        include: { department: true },
        take: MAX_SPEAKERS,
      });
    }
    agents = agents.slice(0, MAX_SPEAKERS);

    const responses = [];
    for (const agent of agents) {
      const content = await meetingBroadcast(
        agent.name,
        agent.role,
        topic,
        meetingMode
      );
      const msg = await prisma.message.create({
        data: {
          agentId: agent.id,
          sender: "AGENT",
          content: `[اجتماع ${meetingMode === "executive" ? "مجلس تنفيذي" : "عام"}] ${content}`,
        },
      });
      responses.push({
        agentId: agent.id,
        name: agent.name,
        role: agent.role,
        content,
        messageId: msg.id,
      });
    }

    const transcript = responses.map((r) => ({
      sender: "AGENT",
      agentId: r.agentId,
      agentName: r.name,
      content: r.content,
      createdAt: new Date().toISOString(),
    }));
    await prisma.meetingTranscript.create({
      data: {
        topic,
        mode: meetingMode,
        attendeeIds: JSON.stringify(agents.map((a) => a.id)),
        transcript: JSON.stringify(transcript),
      },
    });

    return NextResponse.json(
      {
        mode: meetingMode,
        topic,
        attendees: agents.map((a) => ({ id: a.id, name: a.name, role: a.role })),
        responses,
        transcript: responses.map((r) => ({
          name: r.name,
          agentName: r.name,
          text: r.content,
          content: r.content,
        })),
      },
      { headers: privateNoStore }
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "فشل الاجتماع" }, { status: 500, headers: privateNoStore });
  }
}
