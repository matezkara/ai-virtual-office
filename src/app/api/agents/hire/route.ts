import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toAgentDTO } from "@/lib/office";
import { privateNoStore, requireOwner } from "@/lib/auth";
import { AI_RATE, rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const identity = await requireOwner(req);
  if (identity instanceof Response) return identity;

  const limited = rateLimit(
    req,
    "hire",
    { limit: AI_RATE.mutatePerMinute, windowMs: 60_000 },
    identity
  );
  if (limited) return limited;

  try {
    const body = await req.json();
    const { name, role, departmentId, gender, skills, tools, reportsTo } = body;

    if (!name || !role || !departmentId) {
      return NextResponse.json({ error: "الاسم والدور والقسم مطلوبة" }, { status: 400, headers: privateNoStore });
    }

    const dept = await prisma.department.findUnique({ where: { id: departmentId } });
    if (!dept) {
      return NextResponse.json({ error: "القسم غير موجود" }, { status: 404, headers: privateNoStore });
    }

    const layla = await prisma.agent.findFirst({ where: { name: "ليلى" } });

    const officeRole =
      dept.code === "RECEPTION"
        ? "reception"
        : dept.code === "EXEC_HR"
          ? "admin"
          : "dept";

    const agent = await prisma.agent.create({
      data: {
        name,
        role,
        avatar: name,
        departmentId,
        status: "PENDING_APPROVAL",
        gender: gender === "female" ? "female" : "male",
        reportsTo: reportsTo || dept.managerRole || "ليلى",
        isDepartmentHead: false,
        officeRole,
        xp: 0,
        level: 1,
        shiftStart: 9,
        shiftEnd: 17,
        systemPrompt: `اسمك: ${name}. أنت ${role} في قسم ${dept.name}. بانتظار موافقة التعيين من المدير التنفيذي.`,
        guardrails: "بانتظار موافقة التعيين. لا تنفذ مهاماً تشغيلية قبل التفعيل.",
        skills: JSON.stringify(Array.isArray(skills) ? skills : ["عام"]),
        tools: JSON.stringify(Array.isArray(tools) ? tools : ["أساسيات"]),
      },
      include: { department: true },
    });

    if (layla) {
      await prisma.message.create({
        data: {
          agentId: layla.id,
          sender: "SYSTEM",
          content: `طلب تعيين جديد عبر ليلى: ${name} — ${role} في ${dept.name}. بانتظار موافقة CEO.`,
        },
      });
      await prisma.message.create({
        data: {
          agentId: agent.id,
          sender: "SYSTEM",
          content: `مرحباً ${name}. تم استلام طلب تعيينك عبر الموارد البشرية (ليلى). بانتظار موافقة المدير التنفيذي.`,
        },
      });
    }

    return NextResponse.json(toAgentDTO(agent, { includeSecrets: true }), { status: 201, headers: privateNoStore });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "فشل التعيين" }, { status: 500, headers: privateNoStore });
  }
}
