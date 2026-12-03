import { PrismaClient } from "@prisma/client";

// Published host has no .env; default to a writable SQLite path.
if (!process.env.DATABASE_URL?.trim()) {
  process.env.DATABASE_URL = "file:/tmp/ai-virtual-office.db";
}

const INIT_SQL = `
CREATE TABLE IF NOT EXISTS "Department" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "managerRole" TEXT
);
CREATE TABLE IF NOT EXISTS "Agent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "avatar" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_APPROVAL',
    "systemPrompt" TEXT NOT NULL,
    "guardrails" TEXT NOT NULL,
    "skills" TEXT NOT NULL,
    "tools" TEXT NOT NULL,
    "reportsTo" TEXT,
    "isDepartmentHead" BOOLEAN NOT NULL DEFAULT false,
    "gender" TEXT,
    CONSTRAINT "Agent_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "Task" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "assignedToId" TEXT,
    "createdBy" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "deliverable" TEXT,
    "approvalNote" TEXT,
    "pipelineId" TEXT,
    "stage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Task_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "Agent" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "agentId" TEXT NOT NULL,
    "sender" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Message_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "LiveMeetingMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sender" TEXT NOT NULL,
    "agentId" TEXT,
    "agentName" TEXT,
    "content" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "Department_code_key" ON "Department"("code");
`;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient;
  officeDbReady?: Promise<void>;
};

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

async function applyInitMigration() {
  for (const statement of INIT_SQL.split(";")
    .map((s) => s.trim())
    .filter(Boolean)) {
    await prisma.$executeRawUnsafe(statement);
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      }
    );
  });
}

/** Ensure schema exists and seed sample office data once when empty. */
export async function ensureOfficeDb(): Promise<void> {
  if (!globalForPrisma.officeDbReady) {
    globalForPrisma.officeDbReady = withTimeout(
      (async () => {
        const tables = await prisma.$queryRaw<Array<{ name: string }>>`
          SELECT name FROM sqlite_master WHERE type='table' AND name='Department'
        `;
        if (tables.length === 0) {
          await applyInitMigration();
        }

        const departments = await prisma.department.count();
        if (departments === 0) {
          const { seedOffice } = await import("@/lib/seedOffice");
          await seedOffice(prisma);
        }
      })(),
      20_000,
      "ensureOfficeDb"
    ).catch((err) => {
      globalForPrisma.officeDbReady = undefined;
      throw err;
    });
  }
  await globalForPrisma.officeDbReady;
}
