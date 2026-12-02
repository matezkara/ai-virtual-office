import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toAgentDTO } from "@/lib/office";

export const dynamic = "force-dynamic";

export async function GET() {
  const agents = await prisma.agent.findMany({
    include: { department: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(agents.map(toAgentDTO));
}
