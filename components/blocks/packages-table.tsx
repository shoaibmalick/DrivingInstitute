import { PackagePicker } from "@/components/blocks/package-picker";
import { Reveal } from "@/components/motion/reveal";
import {
  BDE_CORE,
  extraInCarHours,
  hasPrice,
  type PackageTier,
  TAX_NOTE,
} from "@/config/content/packages";

/**
 * The Silver / Gold / Platinum comparison.
 *
 * ## The shared core is stated once, above the cards
 *
 * Ontario fixes BDE at forty hours and every approved school teaches the
 * identical curriculum, so putting "20 hours online, 10 in-car" inside each
 * card would present a regulatory constant as though Northline chose it — and
 * invite a reader to scan three columns looking for a difference that is not
 * there. It goes above, once, and the cards carry only what actually differs.
 *
 * ## Prices come in as props
 *
 * Tiers come from `getCourseCatalog`, so a price saved at /dashboard/courses
 * shows here. `BDE_CORE` is still read from config: it is the MTO's, not
 * something staff can edit.
 *
 * ## Unpriced tiers render honestly
 *
 * A tier whose `price` is a placeholder sentinel shows "Price on enquiry"
 * rather than printing REPLACE_WITH at a reviewer, and the same for in-car
 * hours, which are null until confirmed.
 */
export function PackagesTable({
  tiers,
  hourlyPrice,
  showHeading = true,
  headingLevel = "h2",
}: {
  /** From `getCourseCatalog`, so a price saved in the dashboard shows here. */
  tiers: PackageTier[];
  /**
   * The G2 hourly rate, for the finder's "own car and extra practice" answer.
   * Passed in rather than typed, so it follows a price change.
   */
  hourlyPrice: string;
  showHeading?: boolean;
  /**
   * `h1` on /packages, where this heading is the page's title; `h2` on the
   * homepage, where it is one section among several.
   */
  headingLevel?: "h1" | "h2";
}) {
  const Heading = headingLevel;
  // One level below the section heading, so the outline never skips a level.
  const CardHeading = headingLevel === "h1" ? "h2" : "h3";

  return (
    <div>
      {showHeading && (
        <Reveal>
          <div className="max-w-2xl">
            <Heading className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              BDE course packages
            </Heading>
            <p className="text-muted-foreground mt-4 text-base leading-relaxed">
              Every package is the full MTO-approved Beginner Driver Education course — the same{" "}
              {BDE_CORE.totalHours} hours the Ministry requires, taught the same way. What changes
              between them is how much extra time you get behind the wheel and how much support you
              want on road-test day.
            </p>
          </div>
        </Reveal>
      )}

      {/* The shared core, stated once. */}
      <Reveal delay={0.02}>
        <dl className="border-border bg-secondary text-secondary-foreground mt-8 grid gap-4 rounded-xl border p-6 sm:grid-cols-3">
          <div>
            <dt className="text-sm font-medium opacity-70">Online or in class</dt>
            <dd className="text-2xl font-semibold">{BDE_CORE.onlineHours} hours</dd>
          </div>
          <div>
            <dt className="text-sm font-medium opacity-70">Homework</dt>
            <dd className="text-2xl font-semibold">{BDE_CORE.homeworkHours} hours</dd>
          </div>
          <div>
            <dt className="text-sm font-medium opacity-70">One-on-one in-car</dt>
            <dd className="text-2xl font-semibold">{BDE_CORE.inCarHours} hours</dd>
          </div>
          <p className="text-sm opacity-80 sm:col-span-3">
            Included in all three packages, along with pickup and drop-off for in-car lessons. We
            file your completion with the Ministry, and graduates can take the G2 road test after{" "}
            {BDE_CORE.g2EligibilityMonths} months instead of 12.
          </p>
        </dl>
      </Reveal>

      <PackagePicker
        tiers={tiers.map((pack) => ({
          tier: pack.tier,
          name: pack.name,
          description: pack.description,
          price: pack.price,
          priced: hasPrice(pack),
          inCarHours: pack.inCarHours,
          extraHours: extraInCarHours(pack),
          roadTestVehicle: pack.roadTestVehicle,
          includes: pack.includes,
        }))}
        taxNote={TAX_NOTE}
        hourlyPrice={hourlyPrice}
        cardHeading={CardHeading}
        // The middle tier is the one most schools sell most of, and a row with
        // nothing emphasised makes the reader compare from scratch.
        featured="GOLD"
      />

      <Reveal delay={0.24}>
        <p className="text-muted-foreground mt-6 text-sm">
          Not sure which is right for you? Send an enquiry and we&apos;ll talk it through — or call
          us and we&apos;ll walk you through the differences.
        </p>
      </Reveal>
    </div>
  );
}
