-- The course catalogue becomes editable at /dashboard/courses, so staff can
-- change a price or a package without a redeploy.
--
-- A singleton row, absent until the first save. No row means the site renders
-- config/content/packages.ts and lesson-packages.ts exactly as before.
--
-- IF NOT EXISTS: an identical table may already exist in production, created
-- when another repo's migrations were once applied to this database by mistake.

-- CreateTable
CREATE TABLE IF NOT EXISTS "CourseCatalog" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourseCatalog_pkey" PRIMARY KEY ("id")
);
