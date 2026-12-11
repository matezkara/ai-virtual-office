import { PrismaClient } from "@prisma/client";

const published =
  Boolean(process.env.CURSOR_APP_ID?.trim()) ||
  process.env.VERCEL === "1" ||
  process.env.NODE_ENV === "production";

if (!process.env.DATABASE_URL?.trim()) {
  if (published && process.env.NEXT_PHASE !== "phase-production-build") {
    // Fail at query time with a clear message rather than writing ephemeral SQLite.
    console.error(
      "DATABASE_URL is not set. Configure Postgres (Neon/Vercel Postgres/Supabase) or cursor-app.json database."
    );
  }
}

const INIT_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "Department" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "managerRole" TEXT
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Department_code_key" ON "Department"("code")`,
  `CREATE TABLE IF NOT EXISTS "Agent" (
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
    CONSTRAINT "Agent_departmentId_fkey"
      FOREIGN KEY ("departmentId") REFERENCES "Department"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS "Task" (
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
    "progressPercent" INTEGER NOT NULL DEFAULT 0,
    "progressLabel" TEXT,
    "etaSeconds" INTEGER,
    "startedAt" TIMESTAMPTZ,
    "completedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "Task_assignedToId_fkey"
      FOREIGN KEY ("assignedToId") REFERENCES "Agent"("id")
      ON DELETE SET NULL ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS "Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "agentId" TEXT NOT NULL,
    "sender" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "Message_agentId_fkey"
      FOREIGN KEY ("agentId") REFERENCES "Agent"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS "LiveMeetingMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sender" TEXT NOT NULL,
    "agentId" TEXT,
    "agentName" TEXT,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "MeetingTranscript" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topic" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "attendeeIds" TEXT NOT NULL,
    "transcript" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "ReceptionRequest" (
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
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "AppSetting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "label" TEXT,
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "AppSetting_key_key" ON "AppSetting"("key")`,
];

const COLUMN_UPGRADES: { table: string; column: string; ddl: string }[] = [
  {
    table: "Task",
    column: "progressPercent",
    ddl: 'ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "progressPercent" INTEGER NOT NULL DEFAULT 0',
  },
  {
    table: "Task",
    column: "progressLabel",
    ddl: 'ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "progressLabel" TEXT',
  },
  {
    table: "Task",
    column: "etaSeconds",
    ddl: 'ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "etaSeconds" INTEGER',
  },
  {
    table: "Task",
    column: "startedAt",
    ddl: 'ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "startedAt" TIMESTAMPTZ',
  },
  {
    table: "Task",
    column: "completedAt",
    ddl: 'ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMPTZ',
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
  for (const statement of INIT_STATEMENTS) {
    await prisma.$executeRawUnsafe(statement);
  }
}

async function applyColumnUpgrades() {
  for (const u of COLUMN_UPGRADES) {
    await prisma.$executeRawUnsafe(u.ddl);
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
  if (!process.env.DATABASE_URL?.trim()) {
    throw new Error(
      "DATABASE_URL is required (Postgres). Ephemeral SQLite /tmp is no longer used."
    );
  }

  if (!globalForPrisma.officeDbReady) {
    globalForPrisma.officeDbReady = withTimeout(
      (async () => {
        await applyInitMigration();
        await applyColumnUpgrades();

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
