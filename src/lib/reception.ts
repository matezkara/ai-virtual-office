import { prisma } from "./prisma";
import { toReceptionDTO } from "./office";

export async function createReceptionRequest(input: {
  channel: string;
  externalId?: string | null;
  senderName?: string | null;
  senderRef?: string | null;
  subject: string;
  body: string;
}) {
  // Prefer on-duty reception head / agent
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

  return toReceptionDTO(row);
}
