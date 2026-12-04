import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toAgentDTO } from "@/lib/office";
import { privateNoStore, requireOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const identity = await requireOwner(request);
  if (identity instanceof Response) return identity;

  const agents = await prisma.agent.findMany({
    include: { department: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(
    agents.map((a) => toAgentDTO(a, { includeSecrets: true })),
    { headers: privateNoStore }
  );
}
