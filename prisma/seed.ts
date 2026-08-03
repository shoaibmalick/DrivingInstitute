import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { services } from "../config/content/services";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const SLOT_HOURS = [9, 10, 11, 13, 14, 15];
const WEEKDAYS_AHEAD = 3;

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
  await prisma.booking.deleteMany();
  await prisma.availabilitySlot.deleteMany();

  const days = nextWeekdays(WEEKDAYS_AHEAD);

  for (const service of services) {
    for (const day of days) {
      for (const hour of SLOT_HOURS) {
        const startsAt = new Date(day);
        startsAt.setHours(hour, 0, 0, 0);
        const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);

        await prisma.availabilitySlot.create({
          data: {
            serviceSlug: service.slug,
            startsAt,
            endsAt,
            capacity: 1,
          },
        });
      }
    }
  }

  const slotCount = await prisma.availabilitySlot.count();
  console.log(`Seeded ${slotCount} availability slots.`);

  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await prisma.adminUser.upsert({
      where: { email: adminEmail },
      update: { passwordHash },
      create: { email: adminEmail, passwordHash, name: "Admin" },
    });
    console.log(`Seeded admin user ${adminEmail} — dev-only credentials, never use in production.`);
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
