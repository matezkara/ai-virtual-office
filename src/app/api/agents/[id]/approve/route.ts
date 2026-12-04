import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toAgentDTO } from "@/lib/office";
import { privateNoStore, requireOwner } from "@/lib/auth";
import { AI_RATE, rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  const limited = rateLimit(
    req,
    "approve",
    { limit: AI_RATE.mutatePerMinute, windowMs: 60_000 },
    identity
  );
  if (limited) return limited;

  try {
    const agent = await prisma.agent.findUnique({ where: { id: params.id } });
    if (!agent) {
      return NextResponse.json({ error: "الموظف غير موجود" }, { status: 404, headers: privateNoStore });
    }
    if (agent.status !== "PENDING_APPROVAL") {
      return NextResponse.json(
        { error: "الموظف ليس بانتظار الموافقة" },
        { status: 400, headers: privateNoStore }
      );
    }

    const nour = await prisma.agent.findFirst({ where: { name: "نور" } });

    const trainingPlan = `خطة تدريب لـ ${agent.name} (${agent.role}):\n1) تعريف بالسياسات والحواجز\n2) تدريب على الأدوات: ${agent.tools}\n3) ظل عمل مع ${agent.reportsTo || "المدير المباشر"}\n4) تقييم جاهزية وتفعيل`;

    await prisma.agent.update({
      where: { id: agent.id },
      data: { status: "TRAINING" },
    });

    await prisma.message.create({
      data: {
        agentId: agent.id,
        sender: "SYSTEM",
        content: `تمت الموافقة على التعيين. ${trainingPlan}`,
      },
    });

    if (nour) {
      await prisma.message.create({
        data: {
          agentId: nour.id,
          sender: "SYSTEM",
          content: `تم تكليفك بتدريب ${agent.name}. الخطة جاهزة وتم نقل الحالة إلى TRAINING ثم ACTIVE بعد الإكمال.`,
        },
      });
    }

    // Demo fluidity: complete training → ACTIVE in same call
    const activated = await prisma.agent.update({
      where: { id: agent.id },
      data: { status: "ACTIVE" },
      include: { department: true },
    });

    await prisma.message.create({
      data: {
        agentId: agent.id,
        sender: "SYSTEM",
        content: `أتمّت نور خطة التدريب. ${agent.name} أصبح نشطاً الآن.`,
      },
    });

    return NextResponse.json(toAgentDTO(activated, { includeSecrets: true }), { headers: privateNoStore });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "فشلت الموافقة" }, { status: 500, headers: privateNoStore });
  }
}
