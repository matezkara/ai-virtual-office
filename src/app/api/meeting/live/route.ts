import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { chatCompletion, meetingBroadcast } from "@/lib/ai";
import {
  addLiveMessage,
  endLiveMeeting,
  getLiveMeeting,
  matchSpecialistsByTopic,
  startLiveMeeting,
} from "@/lib/liveMeeting";
import { privateNoStore, requireOwner } from "@/lib/auth";
import { AI_RATE, rateLimitAi } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  return NextResponse.json({ live: getLiveMeeting() }, { headers: privateNoStore });
}

export async function POST(req: NextRequest) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  const limited = rateLimitAi(
    req,
    "meeting-live",
    {
      perMinute: AI_RATE.meetingLivePerMinute,
      perDay: AI_RATE.meetingLivePerDay,
    },
    identity
  );
  if (limited) return limited;

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "طلب غير صالح" },
        { status: 400, headers: privateNoStore }
      );
    }
    const action = typeof body.action === "string" ? body.action : "";
    const topic =
      typeof body.topic === "string" ? body.topic.trim().slice(0, 500) : "";
    const contentRaw =
      typeof body.content === "string" ? body.content.trim() : "";
    const content = contentRaw.slice(0, 2000);
    const agentId = typeof body.agentId === "string" ? body.agentId : undefined;
    const attendeeIds = body.attendeeIds;
    const autoSpecialists = body.autoSpecialists;
    const MAX_ATTENDEES = 8;
    const MAX_OPENING_SPEAKERS = 3;

    if (action === "start") {
      const all = await prisma.agent.findMany({
        where: { status: { in: ["ACTIVE", "BUSY", "TRAINING"] } },
        include: { department: true },
      });

      let ids: string[] = Array.isArray(attendeeIds)
        ? attendeeIds.filter((x: unknown) => typeof x === "string").slice(0, MAX_ATTENDEES)
        : [];

      if (ids.length === 0 || autoSpecialists !== false) {
        if (ids.length === 0) {
          ids = matchSpecialistsByTopic(topic || "", all).slice(0, MAX_ATTENDEES);
        }
      }

      // Always include CEO board heads if empty
      if (ids.length === 0) {
        ids = all.filter((a) => a.isDepartmentHead).slice(0, 6).map((a) => a.id);
      }
      ids = ids.slice(0, MAX_ATTENDEES);

      const attendees = all.filter((a) => ids.includes(a.id));
      const live = startLiveMeeting(
        topic || "اجتماع مباشر للمختصين",
        attendees.map((a) => a.id),
        "live"
      );

      const speakers = attendees.filter((a) => a.isDepartmentHead).slice(0, MAX_OPENING_SPEAKERS);
      const pool = speakers.length
        ? speakers
        : attendees.slice(0, MAX_OPENING_SPEAKERS);
      for (const h of pool) {
        const reply = await meetingBroadcast(h.name, h.role, live.topic, "live");
        addLiveMessage({
          sender: "AGENT",
          agentId: h.id,
          agentName: h.name,
          content: reply,
        });
      }

      return NextResponse.json({ live: getLiveMeeting() }, { headers: privateNoStore });
    }

    if (action === "speak") {
      const live = getLiveMeeting();
      if (!live?.active) {
        return NextResponse.json(
          { error: "لا يوجد اجتماع مباشر" },
          { status: 400, headers: privateNoStore }
        );
      }
      if (!content) {
        return NextResponse.json(
          { error: "المحتوى مطلوب" },
          { status: 400, headers: privateNoStore }
        );
      }

      addLiveMessage({
        sender: "CEO",
        agentId: null,
        agentName: "المدير التنفيذي",
        content,
      });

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
        const system = `${responder.systemPrompt}\nأنت في اجتماع مباشر حول: ${live.topic}. ساعد في حل المشكلة بجملة أو جملتين بالعربية.`;
        const reply = await chatCompletion(system, content);
        addLiveMessage({
          sender: "AGENT",
          agentId: responder.id,
          agentName: responder.name,
          content: reply,
        });
      }

      return NextResponse.json({ live: getLiveMeeting() }, { headers: privateNoStore });
    }

    if (action === "end") {
      const ended = await endLiveMeeting();
      return NextResponse.json({ live: null, ended }, { headers: privateNoStore });
    }

    return NextResponse.json({ error: "إجراء غير معروف" }, { status: 400, headers: privateNoStore });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "فشل الاجتماع المباشر" },
      { status: 500, headers: privateNoStore }
    );
  }
}
