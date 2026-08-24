/**
 * One-off: create or reset MegaCity's real admin user.
 *
 * The onboarding checklist is explicit that a real client's admin credentials
 * are set directly in that client's database rather than through the dev seed —
 * SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD ship blank precisely so a live admin
 * account cannot leak out of a copied .env.example.
 *
 * Generates the password rather than taking one as an argument: a password
 * passed on the command line lands in the shell history of whoever ran it.
 * It is printed once and stored nowhere else.
 *
 *   npx tsx --env-file=.env.local scripts/create-megacity-admin.ts <email>
 */
import { randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";

import { BCRYPT_COST } from "@/lib/password";
import { prisma } from "@/lib/prisma";

async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("Usage: tsx scripts/create-megacity-admin.ts <email>");

  const password = randomBytes(18).toString("base64url");
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  const admin = await prisma.adminUser.upsert({
    where: { email },
    update: { passwordHash },
    create: { email, passwordHash, name: "MegaCity Admin" },
  });

  console.log(`admin:    ${admin.email}`);
  console.log(`password: ${password}`);

  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
