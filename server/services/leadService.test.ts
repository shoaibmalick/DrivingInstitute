import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { leadService } from "./leadService";

describe("leadService", () => {
  beforeEach(async () => {
    await prisma.lead.deleteMany();
  });

  afterAll(async () => {
    await prisma.lead.deleteMany();
    await prisma.$disconnect();
  });

  it("creates a lead with NEW status by default", async () => {
    const lead = await leadService.createLead({
      name: "Jane",
      email: "jane@example.com",
      message: "Do you take walk-ins?",
    });
    expect(lead.status).toBe("NEW");
  });

  it("lists leads newest first", async () => {
    await leadService.createLead({ name: "First", email: "a@example.com", message: "m1" });
    await leadService.createLead({ name: "Second", email: "b@example.com", message: "m2" });

    const leads = await leadService.listAllLeads();
    expect(leads).toHaveLength(2);
    expect(leads[0].name).toBe("Second");
    expect(leads[1].name).toBe("First");
  });

  it("marks a lead as handled", async () => {
    const lead = await leadService.createLead({
      name: "Jane",
      email: "jane@example.com",
      message: "Question",
    });
    const updated = await leadService.markHandled(lead.id);
    expect(updated.status).toBe("HANDLED");
  });
});
