-- Hero images and the logo become editable at /dashboard/media.
--
-- Uploads are stored as bytes (SiteImage), like TeamPhoto, because the
-- deployed filesystem is read-only. SiteMedia is a singleton that is absent
-- until the first save; without it the site renders the configured images
-- exactly as before, so this is a no-op for a deployment that never opens the
-- new tab.

-- CreateEnum
CREATE TYPE "SiteImageKind" AS ENUM ('HERO', 'LOGO');

-- CreateTable
CREATE TABLE "SiteImage" (
    "id" TEXT NOT NULL,
    "kind" "SiteImageKind" NOT NULL,
    "contentType" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteMedia" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "heroImages" TEXT[],
    "logo" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteMedia_pkey" PRIMARY KEY ("id")
);
