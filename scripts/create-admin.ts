/**
 * Create — or deliberately reset — Northline's admin user.
 *
 * The onboarding checklist is explicit that a real client's admin credentials
 * are set directly in that client's database rather than through the dev seed:
 * SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD ship blank precisely so a live admin
 * account cannot leak out of a copied .env.example.
 *
 *   npx tsx --env-file=.env.local scripts/create-northline-admin.ts <email>
 *
 * ## Why this file has a guard
 *
 * The first version had none, and the security review's H5 is exactly this
 * mistake made in prisma/seed.ts: a destructive script that reads whatever
 * DATABASE_URL happens to be loaded. `vercel env pull` puts a production URL in
 * .env.local, and from that moment an innocuous-looking "create the admin"
 * command silently resets the live admin's password and prints a new one to a
 * terminal nobody is reading. The business is locked out of its own dashboard
 * and the only copy of the new password is in scrollback.
 *
 * So: local hosts run freely, anything else refuses unless overridden, and an
 * override with a human present still has to be typed out. Host classification
 * reuses `lib/seed-guard.ts::isNonProductionHost` — an allowlist of known-local
 * hosts, where an unfamiliar or unparseable URL counts as production because
 * that is the safe direction when the answer is unknown.
 *
 * The seed's own `assessSeed` is deliberately NOT reused: its wording is about
 * deleting bookings and availability, which this script does not touch. Sharing
 * the primitive is right; sharing the message would tell an operator something
 * untrue at the moment they are deciding whether to proceed.
 *
 * ## Why overwriting is opt-in separately
 *
 * Creating an admin that does not exist is safe. Replacing the password of one
 * that does is not, and it is the same keystroke. `--reset` separates them.
 */
import { createInterface } from "node:readline/promises";
import { randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";

import { BCRYPT_COST } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { databaseHost, isNonProductionHost } from "@/lib/seed-guard";

const ALLOW_ENV = "ALLOW_PRODUCTION_ADMIN";

async function confirmHost(host: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(
      `About to write an admin account on "${host}", which is not a recognised local host.\n` +
        `Type the host name to confirm: `,
    );
    return answer.trim() === host;
  } finally {
    rl.close();
  }
}

/**
 * Refuse, confirm, or allow — mirroring the seed guard's three verdicts.
 *
 * Returns false when the caller must stop.
 */
async function guard(reset: boolean): Promise<boolean> {
  const url = process.env.DATABASE_URL;
  const host = databaseHost(url) ?? "<unparseable>";

  if (isNonProductionHost(url)) return true;

  if (process.env[ALLOW_ENV] !== "1") {
    console.error(
      [
        `Refusing to run: DATABASE_URL points at "${host}", which is not a recognised local host.`,
        "",
        reset
          ? "This would REPLACE the password of the admin account on that database."
          : "This would create an admin account on that database.",
        "",
        `If that is genuinely what you want, re-run with ${ALLOW_ENV}=1.`,
      ].join("\n"),
    );
    return false;
  }

  // Overridden. With a person at the keyboard, an exported shell variable is
  // not enough on its own — the same reasoning the seed guard applies.
  if (process.stdin.isTTY) return confirmHost(host);

  console.warn(
    `Writing an admin account on "${host}" with ${ALLOW_ENV}=1 and no terminal to confirm at.`,
  );
  return true;
}

async function main() {
  const args = process.argv.slice(2);
  const reset = args.includes("--reset");
  const email = args.find((arg) => !arg.startsWith("--"));

  if (!email) {
    throw new Error(
      "Usage: tsx scripts/create-northline-admin.ts <email> [--reset]\n" +
        "  --reset  replace the password of an admin that already exists",
    );
  }

  if (!(await guard(reset))) {
    process.exitCode = 1;
    return;
  }

  const normalised = email.trim().toLowerCase();
  const existing = await prisma.adminUser.findUnique({ where: { email: normalised } });

  if (existing && !reset) {
    console.error(
      [
        `An admin already exists for ${normalised}.`,
        "",
        "Re-run with --reset to replace its password. Doing so signs that account",
        "out of nothing and breaks nothing else, but the current password stops",
        "working immediately and cannot be recovered.",
      ].join("\n"),
    );
    process.exitCode = 1;
    return;
  }

  // Generated rather than taken as an argument: a password passed on the
  // command line lands in the shell history of whoever ran it. Printed once
  // and stored nowhere else.
  const password = randomBytes(18).toString("base64url");
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  const admin = existing
    ? await prisma.adminUser.update({ where: { email: normalised }, data: { passwordHash } })
    : await prisma.adminUser.create({
        data: { email: normalised, passwordHash, name: "Northline Admin" },
      });

  console.log(existing ? "Password reset." : "Admin created.");
  console.log(`admin:    ${admin.email}`);
  console.log(`password: ${password}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
