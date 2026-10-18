import { CourseCatalogEditor, getCourseCatalogState } from "@/features/course-catalog";
import { requireAdmin } from "@/lib/auth-guards";

export const dynamic = "force-dynamic";

/**
 * Courses and packages: every price and package detail on the public site,
 * edited by staff without a redeploy. See features/course-catalog.
 */
export default async function CoursesSettingsPage() {
  // Not left to proxy.ts alone, for the reasons given on the settings page.
  await requireAdmin();

  const { catalog, customised } = await getCourseCatalogState();

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-foreground text-2xl font-semibold tracking-tight">
          Courses and packages
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Prices and details for your BDE packages and hourly lessons. Changes go live on the
          website as soon as you save.
        </p>
      </div>
      <CourseCatalogEditor catalog={catalog} customised={customised} />
    </div>
  );
}
