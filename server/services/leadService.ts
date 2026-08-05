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

function listAllLeads() {
  // id breaks the tie so the order is at least *stable*: createdAt is
  // timestamp(3), and two leads submitted in the same millisecond would
  // otherwise come back in whatever order Postgres feels like, reshuffling
  // between page loads. cuid() is not guaranteed sortable, so this fixes
  // determinism, not chronology.
  return prisma.lead.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }] });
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
