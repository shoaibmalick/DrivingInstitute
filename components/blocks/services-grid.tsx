import { formatMajorUnits } from "@/lib/money";
import Image from "next/image";

import type { Service } from "@/config/schema/content.schema";

type ServicesGridProps = {
  services: Service[];
};

/**
 * The services a visitor can book, as cards.
 *
 * Each card links into the booking form with that service preselected. That is
 * not a new capability: `BookingForm` already reads `?service=` from the query,
 * checks it against the bookable list, sets the dropdown and scrolls itself
 * into view — with a comment explaining why it has to scroll manually.
 *
 * Nothing on the site ever produced that link. These were plain `<div>`s, so
 * the whole mechanism was unreachable and the grid looked clickable while doing
 * nothing. Somebody who reads a service, decides on it and clicks got no
 * response of any kind, which reads as a broken page rather than as a card that
 * happens not to be a link.
 *
 * Both parts of the href earn their place: `?service=` is what the form reads,
 * and `#booking` is what gets the visitor to the form — including when the
 * query names something this client does not offer online, which the form
 * ignores deliberately.
 *
 * A plain anchor rather than next/link, and that is a decision rather than an
 * oversight. This grid renders on the same route it links to, and clicking a
 * `<Link>` whose only difference is the query left the address bar on `/` with
 * the dropdown unset — measured in a browser, not assumed. The preselect reads
 * the query during render, so it needs a navigation that actually carries one;
 * a full load does, and it also lets the browser honour the hash itself
 * instead of relying on the form scrolling itself into view.
 *
 * The cost is a page load on a marketing page, which is the cheaper half of
 * the trade. The alternative was a card that looks clickable and does nothing,
 * which is what shipped before.
 */
export function ServicesGrid({ services }: ServicesGridProps) {
  return (
    <section id="services" className="mx-auto max-w-5xl px-6 py-20">
      <h2 className="text-foreground text-3xl font-semibold tracking-tight">Services</h2>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {services.map((service) => (
          <a
            key={service.slug}
            href={`/?service=${encodeURIComponent(service.slug)}#booking`}
            className="border-border hover:border-foreground/30 focus-visible:ring-ring/50 block overflow-hidden rounded-xl border transition-colors focus-visible:ring-3 focus-visible:outline-none"
          >
            {service.image && (
              // Decorative: the service name and description directly below
              // carry the meaning, so an empty alt avoids a redundant readout.
              <div className="bg-muted relative aspect-video w-full">
                <Image
                  src={service.image}
                  alt=""
                  fill
                  sizes="(min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            )}
            <div className="p-6">
              <h3 className="text-foreground text-lg font-medium">{service.name}</h3>
              <p className="text-muted-foreground mt-2 text-sm">{service.description}</p>
              <div className="text-muted-foreground mt-4 flex items-center justify-between text-sm">
                <span>{service.durationMinutes} min</span>
                {service.priceFrom !== undefined && (
                  <span>
                    {service.priceFrom === 0
                      ? "Free"
                      : `From ${formatMajorUnits(service.priceFrom)}`}
                  </span>
                )}
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
