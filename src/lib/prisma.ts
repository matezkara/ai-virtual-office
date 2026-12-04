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
    "xp" INTEGER NOT NULL DEFAULT 0,
    "level" INTEGER NOT NULL DEFAULT 1,
    "officeRole" TEXT NOT NULL DEFAULT 'dept',
    "shiftStart" INTEGER NOT NULL DEFAULT 0,
    "shiftEnd" INTEGER NOT NULL DEFAULT 24,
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
CREATE TABLE IF NOT EXISTS "MeetingTranscript" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topic" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "attendeeIds" TEXT NOT NULL,
    "transcript" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS "ReceptionRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "channel" TEXT NOT NULL,
    "externalId" TEXT,
    "senderName" TEXT,
    "senderRef" TEXT,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "assignedTo" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "Department_code_key" ON "Department"("code");
`;

const COLUMN_UPGRADES: { table: string; column: string; ddl: string }[] = [
  { table: "Agent", column: "xp", ddl: 'ALTER TABLE "Agent" ADD COLUMN "xp" INTEGER NOT NULL DEFAULT 0' },
  { table: "Agent", column: "level", ddl: 'ALTER TABLE "Agent" ADD COLUMN "level" INTEGER NOT NULL DEFAULT 1' },
  {
    table: "Agent",
    column: "officeRole",
    ddl: 'ALTER TABLE "Agent" ADD COLUMN "officeRole" TEXT NOT NULL DEFAULT \'dept\'',
  },
  {
    table: "Agent",
    column: "shiftStart",
    ddl: 'ALTER TABLE "Agent" ADD COLUMN "shiftStart" INTEGER NOT NULL DEFAULT 0',
  },
  {
    table: "Agent",
    column: "shiftEnd",
    ddl: 'ALTER TABLE "Agent" ADD COLUMN "shiftEnd" INTEGER NOT NULL DEFAULT 24',
  },
];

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

async function tableColumns(table: string): Promise<Set<string>> {
  const rows = await prisma.$queryRawUnsafe<Array<{ name: string }>>(
    `PRAGMA table_info("${table}")`
  );
  return new Set(rows.map((r) => r.name));
}

async function applyColumnUpgrades() {
  const tables = await prisma.$queryRaw<Array<{ name: string }>>`
    SELECT name FROM sqlite_master WHERE type='table' AND name='Agent'
  `;
  if (tables.length === 0) return;

  const cols = await tableColumns("Agent");
  for (const u of COLUMN_UPGRADES) {
    if (!cols.has(u.column)) {
      await prisma.$executeRawUnsafe(u.ddl);
    }
  }

  // Ensure new tables exist even on older DBs
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "MeetingTranscript" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "topic" TEXT NOT NULL,
      "mode" TEXT NOT NULL,
      "attendeeIds" TEXT NOT NULL,
      "transcript" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "ReceptionRequest" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "channel" TEXT NOT NULL,
      "externalId" TEXT,
      "senderName" TEXT,
      "senderRef" TEXT,
      "subject" TEXT NOT NULL,
      "body" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'NEW',
      "assignedTo" TEXT,
      "notes" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL
    )
  `);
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
        } else {
          await applyColumnUpgrades();
        }

        const departments = await prisma.department.count();
        if (departments === 0) {
          const { seedOffice } = await import("@/lib/seedOffice");
          await seedOffice(prisma);
        } else {
          const { ensureNewDepartments } = await import("@/lib/seedOffice");
          await ensureNewDepartments(prisma);
        }
      })(),
      25_000,
      "ensureOfficeDb"
    ).catch((err) => {
      globalForPrisma.officeDbReady = undefined;
      throw err;
    });
  }
  await globalForPrisma.officeDbReady;
}
