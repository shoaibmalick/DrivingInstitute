-- Hero images can be hidden: kept in storage, not shown on the homepage, and
-- shown again later. Existing rows get an empty list, so nothing changes until
-- the admin hides one.

-- AlterTable
ALTER TABLE "SiteMedia" ADD COLUMN     "hiddenHeroImages" TEXT[] DEFAULT ARRAY[]::TEXT[];
