import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assignAndRun } from "@/lib/executeWork";
import { privateNoStore, requireOwner } from "@/lib/auth";
import { AI_RATE, rateLimitAi } from "@/lib/rateLimit";
import type { TaskDTO } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  const limited = rateLimitAi(
    req,
    "pipeline",
    { perMinute: AI_RATE.pipelinePerMinute, perDay: AI_RATE.pipelinePerDay },
    identity
  );
  if (limited) return limited;

  try {
    const body = await req.json().catch(() => ({}));
    const title = (typeof body.title === "string" && body.title.trim()) || "دورة عمل متكاملة";
    const pipelineId = `pipe-${Date.now()}`;

    const find = async (name: string) => prisma.agent.findFirst({ where: { name } });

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
        description: `حلّل الفرصة «${title}» وقدّم مصادر ورؤى أولية قابلة للتنفيذ.`,
      },
      {
        stage: "marketing",
        agent: tariq || sara,
        title: `${title} — صياغة تسويقية`,
        description: `حوّل موضوع «${title}» إلى زاوية حملة ورسائل جمهور مستهدف.`,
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
        description: `اقترح مفهوماً بصرياً/محتوى إبداعياً لحملة «${title}».`,
      },
      {
        stage: "quality",
        agent: salma,
        title: `${title} — مراجعة جودة`,
        description: `افحص جودة المخرجات المتوقعة لـ«${title}» وفق معايير الجودة.`,
      },
      {
        stage: "legal",
        agent: yasser,
        title: `${title} — مراجعة قانونية`,
        description: `راجع مخاطر الامتثال والعقود المتعلقة بـ«${title}».`,
      },
      {
        stage: "comms",
        agent: lina,
        title: `${title} — رسالة تواصل`,
        description: `صغ رسالة علاقات عامة قصيرة حول «${title}».`,
      },
      {
        stage: "finance",
        agent: hisham || nada,
        title: `${title} — مراجعة مالية`,
        description: `قدّر التكلفة والمخاطر المالية لـ«${title}» مع توصية للمدير.`,
        needsCeo: true,
      },
    ];

    const runnable = stages.filter((s) => s.agent);
    const settled = await Promise.allSettled(
      runnable.map((s) =>
        assignAndRun({
          title: s.title,
          description: s.description,
          assignedToId: s.agent!.id,
          createdBy: "CEO",
          stage: s.stage,
          needsCeo: s.needsCeo,
          pipelineId,
        })
      )
    );

    const created: TaskDTO[] = [];
    const errors: string[] = [];
    for (let i = 0; i < settled.length; i++) {
      const r = settled[i];
      if (r.status === "fulfilled") created.push(r.value);
      else {
        const reason = r.reason instanceof Error ? r.reason.message : String(r.reason);
        errors.push(`${runnable[i].stage}: ${reason}`);
      }
    }

    const completed = created.filter((t) => t.status === "COMPLETED").length;
    const awaiting = created.filter((t) => t.status === "AWAITING_CEO_APPROVAL").length;

    return NextResponse.json(
      {
        pipelineId,
        title,
        tasks: created,
        errors: errors.length ? errors : undefined,
        summary: {
          stages: created.length,
          completed,
          awaitingCeo: awaiting,
        },
        note:
          created.length === 0
            ? "لم تُنفَّذ أي مرحلة — تحقق من الموظفين أو مفتاح AI"
            : `الموظفون أنجزوا ${completed} مخرجاً، و${awaiting} بانتظار موافقتك في صندوق المدير`,
      },
      { headers: privateNoStore }
    );
  } catch (e) {
    console.error(e);
    const msg = e instanceof Error ? e.message : "فشل تشغيل خط الأنابيب";
    return NextResponse.json({ error: msg }, { status: 500, headers: privateNoStore });
  }
}
