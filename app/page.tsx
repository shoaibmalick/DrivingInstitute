import { Booking } from "@/components/blocks/booking";
import { ContactCTA } from "@/components/blocks/contact-cta";
import { ContactForm } from "@/components/blocks/contact-form";
import { Gallery } from "@/components/blocks/gallery";
import { HeroCinematic } from "@/components/blocks/hero-cinematic";
import { QuoteCalculator } from "@/components/blocks/quote-calculator";
import { Reviews } from "@/components/blocks/reviews";
import { ServicesGrid } from "@/components/blocks/services-grid";
import { TeamGrid } from "@/components/blocks/team-grid";
import { Testimonials } from "@/components/blocks/testimonials";
import { gallery } from "@/config/content/gallery";
import { services } from "@/config/content/services";
import { testimonials } from "@/config/content/testimonials";
import { siteConfig } from "@/config/site.config";
import { getAvailableSlots } from "@/features/booking";
import { listApprovedReviews } from "@/features/reviews";
import { listTeam } from "@/features/team";
import { isFeatureEnabled } from "@/lib/features";

// Booking availability and approved reviews are read live from the database —
// this page must never be prerendered as static HTML, or that data would
// freeze at build time (stale-forever, and a double-booking risk if slots
// fill up).
export const dynamic = "force-dynamic";

export default async function Home() {
  const bookingEnabled = isFeatureEnabled("booking");
  const slots = bookingEnabled ? await getAvailableSlots() : [];

  const reviewsEnabled = isFeatureEnabled("reviews");
  const approvedReviews = reviewsEnabled ? await listApprovedReviews() : [];

  // Editable by the client at /dashboard/settings, so this is a database read
  // rather than the config import it used to be. Seeded from
  // config/content/team.ts on first read.
  const team = await listTeam();

  return (
    <main className="flex-1">
      <HeroCinematic business={siteConfig.business} />
      <ServicesGrid services={services} />
      <Gallery images={gallery} />
      {bookingEnabled && (
        <Booking
          slots={slots}
          services={services}
          timezone={siteConfig.business.timezone}
          phone={siteConfig.business.phone}
        />
      )}
      {isFeatureEnabled("quoteCalculator") && <QuoteCalculator />}
      <TeamGrid team={team} />
      <Testimonials testimonials={testimonials} />
      {reviewsEnabled && <Reviews reviews={approvedReviews} />}
      <ContactForm />
      <ContactCTA business={siteConfig.business} />
    </main>
  );
}
