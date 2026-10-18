import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { g1SeedQuestions } from "@/config/content/g1-questions";
import { prisma } from "@/lib/prisma";
import { G1QuestionNotFoundError, g1QuestionService } from "./g1QuestionService";

const NEW_QUESTION = {
  category: "RULES" as const,
  prompt: "A question an admin typed in themselves?",
  options: ["Yes", "No"],
  correctIndex: 0,
  explanation: "Because they could.",
};

describe("g1QuestionService", () => {
  beforeEach(async () => {
    await prisma.g1Question.deleteMany();
    await prisma.siteSettings.deleteMany();
  });

  afterAll(async () => {
    await prisma.g1Question.deleteMany();
    await prisma.siteSettings.deleteMany();
    await prisma.$disconnect();
  });

  describe("seeding", () => {
    it("seeds from config the first time it is read", async () => {
      const questions = await g1QuestionService.listActive();

      expect(questions).toHaveLength(g1SeedQuestions.length);
      const settings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
      expect(settings?.g1QuestionsSeededAt).toBeInstanceOf(Date);
    });

    it("seeds exactly once when several cold requests arrive together", async () => {
      const results = await Promise.all(
        Array.from({ length: 5 }, () => g1QuestionService.listActive()),
      );

      for (const questions of results) expect(questions).toHaveLength(g1SeedQuestions.length);
      expect(await prisma.g1Question.count()).toBe(g1SeedQuestions.length);
    });

    it("leaves a deliberately emptied bank empty", async () => {
      await g1QuestionService.listActive();
      await prisma.g1Question.deleteMany();

      expect(await g1QuestionService.listActive()).toEqual([]);
      expect((await g1QuestionService.listForAdmin()).total).toBe(0);
    });

    it("still seeds when the first thing that ever happens is an admin adding a question", async () => {
      await g1QuestionService.create(NEW_QUESTION);

      expect(await prisma.g1Question.count()).toBe(g1SeedQuestions.length + 1);
    });

    it("lists signs before rules, in seed order", async () => {
      const questions = await g1QuestionService.listActive();
      // The seed file lists signs first, then rules, each in seedKey order.
      expect(questions.map((q) => q.seedKey)).toEqual(g1SeedQuestions.map((q) => q.seedKey));
    });
  });

  describe("editing", () => {
    it("hides a question from the public list but keeps it for admins", async () => {
      const [first] = await g1QuestionService.listActive();
      await g1QuestionService.setActive(first.id, false);

      const publicIds = (await g1QuestionService.listActive()).map((q) => q.id);
      expect(publicIds).not.toContain(first.id);
      const { questions } = await g1QuestionService.listForAdmin({ active: false });
      expect(questions.map((q) => q.id)).toEqual([first.id]);
    });

    it("updates every field and clears a blank source", async () => {
      const [first] = await g1QuestionService.listActive();
      const updated = await g1QuestionService.update(first.id, { ...NEW_QUESTION, source: "" });

      expect(updated.prompt).toBe(NEW_QUESTION.prompt);
      expect(updated.options).toEqual(NEW_QUESTION.options);
      expect(updated.source).toBeNull();
      // The seedKey survives an edit, so the row is never re-seeded.
      expect(updated.seedKey).toBe(first.seedKey);
    });

    it("throws a typed error for a question that no longer exists", async () => {
      await g1QuestionService.listActive();
      await expect(g1QuestionService.update("missing", NEW_QUESTION)).rejects.toBeInstanceOf(
        G1QuestionNotFoundError,
      );
      await expect(g1QuestionService.setActive("missing", false)).rejects.toBeInstanceOf(
        G1QuestionNotFoundError,
      );
      await expect(g1QuestionService.remove("missing")).rejects.toBeInstanceOf(
        G1QuestionNotFoundError,
      );
    });

    it("deletes a question", async () => {
      const [first] = await g1QuestionService.listActive();
      await g1QuestionService.remove(first.id);
      expect(await prisma.g1Question.count()).toBe(g1SeedQuestions.length - 1);
    });
  });

  describe("listForAdmin", () => {
    it("filters in the query, so a search finds a row beyond the page cap", async () => {
      await g1QuestionService.listActive();
      const added = await g1QuestionService.create({
        ...NEW_QUESTION,
        prompt: "A uniquely worded zebra question?",
      });

      // A cap of 1 means only the first seeded sign would be fetched; a filter
      // applied over fetched rows would miss the admin-added question.
      const { questions, matching, total } = await g1QuestionService.listForAdmin(
        { search: "ZEBRA" },
        1,
      );

      expect(questions.map((q) => q.id)).toEqual([added.id]);
      expect(matching).toBe(1);
      expect(total).toBe(g1SeedQuestions.length + 1);
    });

    it("filters by section", async () => {
      await g1QuestionService.listActive();
      const { questions, matching } = await g1QuestionService.listForAdmin({ category: "SIGNS" });

      expect(questions.every((q) => q.category === "SIGNS")).toBe(true);
      expect(matching).toBe(g1SeedQuestions.filter((q) => q.category === "SIGNS").length);
    });
  });
});
