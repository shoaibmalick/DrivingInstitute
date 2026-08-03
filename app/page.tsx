import { ContactCTA } from "@/components/blocks/contact-cta";
import { Hero } from "@/components/blocks/hero";
import { ServicesGrid } from "@/components/blocks/services-grid";
import { TeamGrid } from "@/components/blocks/team-grid";
import { Testimonials } from "@/components/blocks/testimonials";
import { services } from "@/config/content/services";
import { team } from "@/config/content/team";
import { testimonials } from "@/config/content/testimonials";
import { siteConfig } from "@/config/site.config";

export default function Home() {
  return (
    <main className="flex-1">
      <Hero business={siteConfig.business} />
      <ServicesGrid services={services} />
      <TeamGrid team={team} />
      <Testimonials testimonials={testimonials} />
      <ContactCTA business={siteConfig.business} />
    </main>
  );
}
