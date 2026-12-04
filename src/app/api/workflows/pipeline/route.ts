import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toTaskDTO } from "@/lib/office";
import { privateNoStore, requireOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  try {
    const body = await req.json().catch(() => ({}));
    const title = body.title || "دورة عمل متكاملة";
    const pipelineId = `pipe-${Date.now()}`;

    const find = async (name: string) =>
      prisma.agent.findFirst({ where: { name } });

    const fahd = await find("فهد");
    const ziyad = await find("د.زياد");
    const tariq = await find("طارق");
    const sara = await find("سارة");
    const adam = await find("آدم");
    const maryam = await find("مريم");
    const omar = await find("عمر");
    const hisham = await find("هشام");
    const nada = await find("ندى");
    const yasser = await find("ياسر");
    const salma = await find("سلمى");
    const lina = await find("لينا");

    const stages: {
      stage: string;
      agent: { id: string; name: string; status: string } | null;
      title: string;
      description: string;
      needsCeo?: boolean;
    }[] = [
      {
        stage: "research",
        agent: fahd || ziyad,
        title: `${title} — جمع معلومات`,
        description: "فهد/زياد: جمع مصادر وتحليل أولي للفرصة.",
      },
      {
        stage: "marketing",
        agent: tariq || sara,
        title: `${title} — صياغة تسويقية`,
        description: "طارق/سارة: تحويل التحليل إلى زاوية حملة.",
      },
      {
        stage: "creative",
        agent:
          maryam?.status === "ACTIVE" || maryam?.status === "BUSY"
            ? maryam
            : omar?.status === "ACTIVE" || omar?.status === "BUSY"
              ? omar
              : adam,
        title: `${title} — إنتاج إبداعي`,
        description: "آدم/مريم/عمر: تصميم أو مونتاج أولي (يتخطى غير المفعّلين).",
      },
      {
        stage: "quality",
        agent: salma,
        title: `${title} — مراجعة جودة`,
        description: "سلمى: فحص المخرجات وفق معايير الجودة.",
      },
      {
        stage: "legal",
        agent: yasser,
        title: `${title} — مراجعة قانونية`,
        description: "ياسر: امتثال وعقود إن لزم.",
      },
      {
        stage: "comms",
        agent: lina,
        title: `${title} — رسالة تواصل`,
        description: "لينا: صياغة رسالة علاقات/تواصل عند الحاجة.",
      },
      {
        stage: "finance",
        agent: hisham || nada,
        title: `${title} — مراجعة مالية`,
        description: "هشام/ندى: تقدير التكلفة والامتثال للحواجز.",
        needsCeo: true,
      },
    ];

    const created = [];
    for (const s of stages) {
      if (!s.agent) continue;
      const task = await prisma.task.create({
        data: {
          title: s.title,
          description: s.description,
          assignedToId: s.agent.id,
          createdBy: "CEO",
          status: s.needsCeo ? "AWAITING_CEO_APPROVAL" : "IN_PROGRESS",
          pipelineId,
          stage: s.stage,
          deliverable: s.needsCeo
            ? "تقدير تكلفة مبدئي — بانتظار موافقة CEO بسبب الحواجز المالية"
            : null,
        },
        include: { assignedTo: { include: { department: true } } },
      });
      await prisma.agent.update({
        where: { id: s.agent.id },
        data: { status: "BUSY" },
      });
      await prisma.message.create({
        data: {
          agentId: s.agent.id,
          sender: "SYSTEM",
          content: `تم تكليفك بمرحلة «${s.stage}» من خط الأنابيب ${pipelineId}: ${s.title}`,
        },
      });
      created.push(toTaskDTO(task, { includeSecrets: true }));
    }

    return NextResponse.json(
      {
        pipelineId,
        title,
        tasks: created,
        note: "المراحل الإبداعية تتخطى مريم/عمر إن كانا PENDING_APPROVAL",
      },
      { headers: privateNoStore }
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "فشل تشغيل خط الأنابيب" }, { status: 500, headers: privateNoStore });
  }
}
