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

export const leadService = {
  createLead,
};
