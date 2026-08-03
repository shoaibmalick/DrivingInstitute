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
          <div key={service.slug} className="border-border rounded-xl border p-6">
            <h3 className="text-foreground text-lg font-medium">{service.name}</h3>
            <p className="text-muted-foreground mt-2 text-sm">{service.description}</p>
            <div className="text-muted-foreground mt-4 flex items-center justify-between text-sm">
              <span>{service.durationMinutes} min</span>
              {service.priceFrom !== undefined && (
                <span>{service.priceFrom === 0 ? "Free" : `From $${service.priceFrom}`}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
