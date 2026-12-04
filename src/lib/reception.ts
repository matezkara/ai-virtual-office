import { prisma } from "./prisma";
import { toReceptionDTO } from "./office";
import { assignAndRun } from "./executeWork";
import type { TaskDTO } from "./types";

export async function createReceptionRequest(input: {
  channel: string;
  externalId?: string | null;
  senderName?: string | null;
  senderRef?: string | null;
  subject: string;
  body: string;
  /** When true (default), receptionist immediately produces a work product. */
  execute?: boolean;
}) {
  const receptionists = await prisma.agent.findMany({
    where: {
      officeRole: "reception",
      status: { in: ["ACTIVE", "BUSY"] },
    },
    include: { department: true },
  });
  const head = receptionists.find((a) => a.isDepartmentHead) || receptionists[0];

  const row = await prisma.receptionRequest.create({
    data: {
      channel: input.channel,
      externalId: input.externalId ?? null,
      senderName: input.senderName ?? null,
      senderRef: input.senderRef ?? null,
      subject: input.subject.slice(0, 200),
      body: input.body.slice(0, 4000),
      status: "NEW",
      assignedTo: head?.name ?? null,
      updatedAt: new Date(),
    },
  });

  if (head) {
    await prisma.message.create({
      data: {
        agentId: head.id,
        sender: "SYSTEM",
        content: `طلب استقبال جديد عبر ${input.channel}: ${input.subject}`,
      },
    });
  }

  let task: TaskDTO | null = null;
  if (head && input.execute !== false) {
    try {
      task = await assignAndRun({
        title: `استقبال: ${input.subject.slice(0, 80)}`,
        description: `قناة: ${input.channel}\nالمرسل: ${input.senderName || "غير معروف"}\nالموضوع: ${input.subject}\nالنص:\n${input.body}\n\nصغ رد استقبال مهني وخطوات المتابعة الداخلية.`,
        assignedToId: head.id,
        createdBy: `reception:${input.channel}`,
        stage: "reception",
      });
      await prisma.receptionRequest.update({
        where: { id: row.id },
        data: {
          status: "IN_PROGRESS",
          notes: task.deliverable?.slice(0, 500) || null,
          updatedAt: new Date(),
        },
      });
    } catch (e) {
      console.error("reception execute", e);
    }
  }

  const fresh = await prisma.receptionRequest.findUniqueOrThrow({ where: { id: row.id } });
  return { ...toReceptionDTO(fresh), task };
}
