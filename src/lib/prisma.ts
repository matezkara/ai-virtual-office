import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";

// Published host has no .env; default to a writable SQLite path.
if (!process.env.DATABASE_URL?.trim()) {
  process.env.DATABASE_URL = "file:/tmp/ai-virtual-office.db";
}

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
  const sqlPath = join(
    process.cwd(),
    "prisma/migrations/20261202084039_init/migration.sql"
  );
  const sql = readFileSync(sqlPath, "utf8");
  const statements = sql
    .split(";")
    .map((chunk) =>
      chunk
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !line.startsWith("--"))
        .join("\n")
        .trim()
    )
    .filter((s) => s.length > 0);
  for (const statement of statements) {
    await prisma.$executeRawUnsafe(statement);
  }
}

/** Ensure schema exists and seed sample office data once when empty. */
export async function ensureOfficeDb(): Promise<void> {
  if (!globalForPrisma.officeDbReady) {
    globalForPrisma.officeDbReady = (async () => {
      try {
        await prisma.department.count();
      } catch {
        await applyInitMigration();
      }

      const departments = await prisma.department.count();
      if (departments === 0) {
        const { seedOffice } = await import("../../prisma/seed");
        await seedOffice(prisma);
      }
    })().catch((err) => {
      globalForPrisma.officeDbReady = undefined;
      throw err;
    });
  }
  await globalForPrisma.officeDbReady;
}
