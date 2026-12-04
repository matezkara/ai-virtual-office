import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toAgentDTO } from "@/lib/office";
import { hasWriteAccess, privateNoStore, requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const identity = await requireAuth(request);
  if (identity instanceof Response) return identity;

  const agents = await prisma.agent.findMany({
    include: { department: true },
    orderBy: { name: "asc" },
  });
  const opts = { includeSecrets: hasWriteAccess(request) };
  return NextResponse.json(
    agents.map((a) => toAgentDTO(a, opts)),
    { headers: privateNoStore }
  );
}
