import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/lib/prisma";

import {
  buildEnrolmentWhere,
  EnrolmentEnquiryNotFoundError,
  enrolmentEnquiryService,
} from "./enrolmentEnquiryService";

const enquiry = (
  over: Partial<Parameters<typeof enrolmentEnquiryService.create>[0]> = {},
) =>
  enrolmentEnquiryService.create({
    name: "Jane Doe",
    email: "jane@example.com",
    phone: "(416)-555-0148",
    packageTier: "GOLD",
    ...over,
  });

describe("enrolmentEnquiryService", () => {
  beforeEach(async () => {
    await prisma.enrolmentEnquiry.deleteMany();
  });

  afterAll(async () => {
    await prisma.enrolmentEnquiry.deleteMany();
    await prisma.$disconnect();
  });

  describe("create", () => {
    it("starts every enquiry at NEW", async () => {
      // The whole pipeline depends on this. An enquiry arriving at any other
      // status drops out of the queue staff actually work from, and that
      // student is never called back.
      const created = await enquiry();
      expect(created.status).toBe("NEW");
    });

    it("lower-cases the email so a returning student matches", async () => {
      const created = await enquiry({ email: "  Jane@Example.COM  " });
      expect(created.email).toBe("jane@example.com");
    });

    it("keeps preferredStartDate optional", async () => {
      // The central product decision: most people enquiring have not settled on
      // a date, and forcing one produces a diary full of dates nobody means.
      const created = await enquiry({ preferredStartDate: undefined });
      expect(created.preferredStartDate).toBeNull();
    });

    it("stores a preferred date as the day that was picked", async () => {
      // Guards the off-by-one this design is most exposed to: the column holds
      // UTC midnight of a calendar day, so anything that reads it back through
      // a Toronto-shifting formatter renders the day before.
      const created = await enquiry({
        preferredStartDate: new Date("2027-03-15T00:00:00.000Z"),
      });
      expect(created.preferredStartDate?.toISOString()).toBe("2027-03-15T00:00:00.000Z");
    });

    it("records an hourly-lesson enquiry with no package", async () => {
      const created = await enquiry({ packageTier: undefined, serviceSlug: "g2-lesson" });
      expect(created.packageTier).toBeNull();
      expect(created.serviceSlug).toBe("g2-lesson");
    });
  });

  describe("list", () => {
    it("returns enquiries newest first", async () => {
      await enquiry({ name: "First" });
      // createdAt is timestamp(3); without a gap these can share a millisecond
      // and the ordering becomes a tie that fails at random.
      await new Promise((resolve) => setTimeout(resolve, 5));
      await enquiry({ name: "Second" });

      const { enquiries } = await enrolmentEnquiryService.list();
      expect(enquiries.map((row) => row.name)).toEqual(["Second", "First"]);
    });

    it("counts matching separately from total", async () => {
      // The two numbers mean different things and the dashboard says both. With
      // one number it could only ever tell half the truth.
      await enquiry({ packageTier: "SILVER" });
      await enquiry({ packageTier: "GOLD" });

      const { matching, total } = await enrolmentEnquiryService.list({ packageTier: "SILVER" });
      expect(matching).toBe(1);
      expect(total).toBe(2);
    });
  });

  describe("countNew", () => {
    it("counts only enquiries still waiting to be called", async () => {
      const contacted = await enquiry();
      await enquiry();
      await enrolmentEnquiryService.setStatus(contacted.id, "CONTACTED");

      expect(await enrolmentEnquiryService.countNew()).toBe(1);
    });
  });

  describe("setStatus", () => {
    it("moves an enquiry along the pipeline", async () => {
      const created = await enquiry();
      const updated = await enrolmentEnquiryService.setStatus(created.id, "ENROLLED");
      expect(updated.status).toBe("ENROLLED");
    });

    it("throws a named error when the enquiry is gone", async () => {
      // The two-tabs case: the list a member of staff is looking at is a
      // snapshot, and the row may have been deleted since it was drawn.
      await expect(enrolmentEnquiryService.setStatus("does-not-exist", "CLOSED")).rejects.toThrow(
        EnrolmentEnquiryNotFoundError,
      );
    });
  });

  describe("buildEnrolmentWhere", () => {
    it("is empty when nothing is filtered", () => {
      expect(buildEnrolmentWhere({})).toEqual({});
    });

    it("ANDs every active term rather than widening", () => {
      // Typing a name *and* a status means both. The opposite would make each
      // extra term return more rows, which is the reverse of what a person
      // filling in two boxes expects.
      const where = buildEnrolmentWhere({ status: "NEW", name: "jane" });
      expect(where.status).toBe("NEW");
      expect(where.name).toEqual({ contains: "jane", mode: "insensitive" });
    });

    it("matches names case-insensitively", () => {
      expect(buildEnrolmentWhere({ name: "JANE" })).toEqual({
        name: { contains: "JANE", mode: "insensitive" },
      });
    });
  });
});
