import { prisma } from "@/lib/prisma";

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

// Singleton row (id always 1) — see schema.prisma's PaymentSettings comment
// for why this is DB-backed and admin-editable rather than agency config.
//
// The retry mirrors siteSettingsService: Prisma's upsert does not always
// compile to a single `INSERT … ON CONFLICT`, so two concurrent callers can
// both find no row and both insert. This surfaced for real on SiteSettings,
// where two parallel reads happen on every page load; PaymentSettings is read
// on the booking path, which is lower-concurrency but not single-threaded.
// Losing the race is not an error — the winner created the row we wanted.
async function getPaymentSettings() {
  try {
    return await prisma.paymentSettings.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    return prisma.paymentSettings.findUniqueOrThrow({ where: { id: 1 } });
  }
}

async function setPaymentTiming(timing: "UPFRONT" | "AFTER_SERVICE") {
  try {
    return await prisma.paymentSettings.upsert({
      where: { id: 1 },
      update: { timing },
      create: { id: 1, timing },
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    return prisma.paymentSettings.update({ where: { id: 1 }, data: { timing } });
  }
}

export const settingsService = {
  getPaymentSettings,
  setPaymentTiming,
};
