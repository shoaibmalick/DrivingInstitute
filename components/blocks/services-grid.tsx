import { formatMajorUnits } from "@/lib/money";
import Image from "next/image";

import type { Service } from "@/config/schema/content.schema";

type ServicesGridProps = {
  services: Service[];
};

export function ServicesGrid({ services }: ServicesGridProps) {
  return (
    <section id="services" className="mx-auto max-w-5xl px-6 py-20">
      <h2 className="text-foreground text-3xl font-semibold tracking-tight">Services</h2>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {services.map((service) => (
          <div key={service.slug} className="border-border overflow-hidden rounded-xl border">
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
          </div>
        ))}
      </div>
    </section>
  );
}
