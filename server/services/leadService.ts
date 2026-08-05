import { prisma } from "@/lib/prisma";

type CreateLeadInput = {
  name: string;
  email: string;
  phone?: string;
  message: string;
};

async function createLead(input: CreateLeadInput) {
  return prisma.lead.create({ data: input });
}

/** Capped for the same reason as bookings — leads only accumulate. */
const LEADS_PAGE_SIZE = 100;

async function listAllLeads(limit: number = LEADS_PAGE_SIZE) {
  // id breaks the tie so the order is at least *stable*: createdAt is
  // timestamp(3), and two leads submitted in the same millisecond would
  // otherwise come back in whatever order Postgres feels like, reshuffling
  // between page loads. cuid() is not guaranteed sortable, so this fixes
  // determinism, not chronology.
  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      take: limit,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    prisma.lead.count(),
  ]);

  return { leads, total };
}

function markHandled(id: string) {
  return prisma.lead.update({
    where: { id },
    data: { status: "HANDLED" },
  });
}

export const leadService = {
  createLead,
  listAllLeads,
  markHandled,
};
