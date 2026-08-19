import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { services } from "../config/content/services";
import { PrismaClient } from "../generated/prisma/client";
import { BCRYPT_COST } from "../lib/password";
import { resolveSeedAdmin } from "../lib/seed-admin";

/**
 * This script is destructive and must never run against a live practice.
 *
 * It opens by deleting every booking and every availability slot, and it
 * overwrites the admin user's password hash with whatever the local
 * environment happens to hold. Run by accident against a production
 * `DATABASE_URL` — a stale shell, a copied `.env`, a CI job with the wrong
 * secret — it destroys the appointment book and locks the practice out of
 * their own dashboard in the same breath.
 *
 * CLAUDE.md said "never do this". Prose does not stop a mistyped command, so
 * it is a check now. `ALLOW_DESTRUCTIVE_SEED=1` is the deliberate override for
 * the one legitimate case: seeding a brand-new client's database during
 * onboarding, before it has any real data to lose.
 */
function assertSafeToSeed(): void {
  if (process.env.NODE_ENV !== "production") return;
  if (process.env.ALLOW_DESTRUCTIVE_SEED === "1") {
    console.warn(
      "ALLOW_DESTRUCTIVE_SEED=1 in a production environment — deleting all bookings and slots.",
    );
    return;
  }

  throw new Error(
    [
      "Refusing to seed: NODE_ENV=production.",
      "",
      "This script deletes every booking and availability slot, and resets the",
      "admin password. If this really is a new client database with nothing to",
      "lose, re-run with ALLOW_DESTRUCTIVE_SEED=1.",
    ].join("\n"),
  );
}

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const SLOT_HOURS = [9, 10, 11, 13, 14, 15];
const WEEKDAYS_AHEAD = 3;
// Long enough for the longest seeded service, so every service is bookable.
const SLOT_MINUTES = Math.max(...services.map((service) => service.durationMinutes));

function nextWeekdays(count: number): Date[] {
  const days: Date[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  cursor.setDate(cursor.getDate() + 1);
  while (days.length < count) {
    const dayOfWeek = cursor.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      days.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

async function main() {
  assertSafeToSeed();

  await prisma.booking.deleteMany();
  await prisma.availabilitySlot.deleteMany();

  const days = nextWeekdays(WEEKDAYS_AHEAD);

  // One slot per opening, not one per service: a slot is a unit of the
  // business's time and the customer picks a service when booking. SLOT_MINUTES
  // must be at least as long as the longest service, or that service cannot be
  // booked online at all.
  for (const day of days) {
    for (const hour of SLOT_HOURS) {
      const startsAt = new Date(day);
      startsAt.setHours(hour, 0, 0, 0);

      await prisma.availabilitySlot.create({
        data: {
          startsAt,
          endsAt: new Date(startsAt.getTime() + SLOT_MINUTES * 60_000),
          capacity: 1,
        },
      });
    }
  }

  const slotCount = await prisma.availabilitySlot.count();
  console.log(`Seeded ${slotCount} availability slots.`);

  const admin = resolveSeedAdmin({
    email: process.env.SEED_ADMIN_EMAIL,
    password: process.env.SEED_ADMIN_PASSWORD,
  });
  if (admin) {
    const passwordHash = await bcrypt.hash(admin.password, BCRYPT_COST);
    await prisma.adminUser.upsert({
      where: { email: admin.email },
      update: { passwordHash },
      create: { email: admin.email, passwordHash, name: "Admin" },
    });
    console.log(
      `Seeded admin user ${admin.email} — dev-only credentials, never use in production.`,
    );
  } else {
    console.warn("SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD not set — skipped admin user seed.");
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
