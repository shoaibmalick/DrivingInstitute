import { prisma } from "@/lib/prisma";

// Singleton row (id always 1) — see schema.prisma's PaymentSettings comment
// for why this is DB-backed and admin-editable rather than agency config.
async function getPaymentSettings() {
  return prisma.paymentSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
}

function setPaymentTiming(timing: "UPFRONT" | "AFTER_SERVICE") {
  return prisma.paymentSettings.upsert({
    where: { id: 1 },
    update: { timing },
    create: { id: 1, timing },
  });
}

export const settingsService = {
  getPaymentSettings,
  setPaymentTiming,
};
