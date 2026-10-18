-- The G1 practice-test question bank. Staff edit it at /dashboard/g1-questions;
-- it is seeded from config/content/g1-questions.ts on first read.

-- CreateEnum
CREATE TYPE "G1Category" AS ENUM ('SIGNS', 'RULES');

-- AlterTable
ALTER TABLE "SiteSettings" ADD COLUMN     "g1QuestionsSeededAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "G1Question" (
    "id" TEXT NOT NULL,
    "seedKey" TEXT,
    "category" "G1Category" NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" TEXT[],
    "correctIndex" INTEGER NOT NULL,
    "explanation" TEXT NOT NULL,
    "source" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "G1Question_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "G1Question_seedKey_key" ON "G1Question"("seedKey");

-- CreateIndex
CREATE INDEX "G1Question_category_active_idx" ON "G1Question"("category", "active");
