-- CreateEnum
CREATE TYPE "PackageTier" AS ENUM ('SILVER', 'GOLD', 'PLATINUM');

-- CreateEnum
CREATE TYPE "EnrolmentStatus" AS ENUM ('NEW', 'CONTACTED', 'ENROLLED', 'CLOSED');

-- CreateTable
CREATE TABLE "EnrolmentEnquiry" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "packageTier" "PackageTier",
    "serviceSlug" TEXT,
    "preferredStartDate" TIMESTAMP(3),
    "pickupLocation" TEXT,
    "notes" TEXT,
    "status" "EnrolmentStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EnrolmentEnquiry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EnrolmentEnquiry_status_createdAt_idx" ON "EnrolmentEnquiry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "EnrolmentEnquiry_email_idx" ON "EnrolmentEnquiry"("email");
