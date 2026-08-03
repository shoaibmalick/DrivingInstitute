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
  return prisma.lead.findMany({ orderBy: { createdAt: "desc" } });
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
