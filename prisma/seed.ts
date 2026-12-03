import { PrismaClient } from "@prisma/client";
import { seedOffice } from "../src/lib/seedOffice";

async function main() {
  const prisma = new PrismaClient();
  try {
    await seedOffice(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
