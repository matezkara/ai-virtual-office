import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { chatCompletion, meetingBroadcast } from "@/lib/ai";
import {
  addLiveMessage,
  endLiveMeeting,
  getLiveMeeting,
  startLiveMeeting,
} from "@/lib/liveMeeting";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ live: getLiveMeeting() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, topic, content, agentId } = body;

    if (action === "start") {
      const attendees = await prisma.agent.findMany({
        where: { status: { in: ["ACTIVE", "BUSY", "TRAINING"] } },
      });
      const live = startLiveMeeting(
        topic || "اجتماع مباشر للجميع",
        attendees.map((a) => a.id)
      );

      // Opening round from a few heads
      const heads = attendees.filter((a) => a.isDepartmentHead).slice(0, 4);
      for (const h of heads) {
        const reply = await meetingBroadcast(h.name, h.role, live.topic, "live");
        addLiveMessage({
          sender: "AGENT",
          agentId: h.id,
          agentName: h.name,
          content: reply,
        });
      }

      return NextResponse.json({ live: getLiveMeeting() });
    }

    if (action === "speak") {
      const live = getLiveMeeting();
      if (!live?.active) {
        return NextResponse.json({ error: "لا يوجد اجتماع مباشر" }, { status: 400 });
      }
      if (!content) {
        return NextResponse.json({ error: "المحتوى مطلوب" }, { status: 400 });
      }

      addLiveMessage({
        sender: "CEO",
        agentId: null,
        agentName: "المدير التنفيذي",
        content,
      });

      // Reply from a random active attendee or specific agent
      let responder = agentId
        ? await prisma.agent.findUnique({ where: { id: agentId } })
        : null;
      if (!responder) {
        const pool = await prisma.agent.findMany({
          where: {
            id: { in: live.attendeeIds },
            status: { in: ["ACTIVE", "BUSY", "TRAINING"] },
          },
        });
        responder = pool[Math.floor(Math.random() * pool.length)] || null;
      }

      if (responder) {
        const system = `${responder.systemPrompt}\nأنت في اجتماع مباشر حول: ${live.topic}. أجب بجملة أو جملتين بالعربية.`;
        const reply = await chatCompletion(system, content);
        addLiveMessage({
          sender: "AGENT",
          agentId: responder.id,
          agentName: responder.name,
          content: reply,
        });
      }

      return NextResponse.json({ live: getLiveMeeting() });
    }

    if (action === "end") {
      const ended = endLiveMeeting();
      return NextResponse.json({ live: null, ended });
    }

    return NextResponse.json({ error: "إجراء غير معروف" }, { status: 400 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "فشل الاجتماع المباشر" }, { status: 500 });
  }
}
