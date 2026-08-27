import type { Service } from "@/config/schema/content.schema";

export type ServiceGroup = {
  /** null is the trailing group of services with no category set. */
  category: string | null;
  services: Service[];
};

/**
 * Groups services for display, without reordering them.
 *
 * Two properties the callers depend on. Groups come out in the order their
 * category is first seen in config, and services keep their config order
 * inside a group — so the whole menu's ordering stays editable in one place by
 * moving lines in `config/content/services.ts`, which is where a person
 * arranging a price list expects to work. Sorting alphabetically here would
 * take that control away and put "Balayage" above "Root Touch Up" on a menu
 * whose author wanted the cheap, quick things first.
 *
 * Uncategorised services collect into a trailing `null` group rather than
 * being dropped. `category` is optional (see content.schema.ts), so a client
 * that has not adopted it renders exactly one group and looks as it always did.
 */
export function groupServicesByCategory(services: Service[]): ServiceGroup[] {
  const byCategory = new Map<string, Service[]>();
  const uncategorised: Service[] = [];

  for (const service of services) {
    if (service.category === undefined) {
      uncategorised.push(service);
      continue;
    }
    const existing = byCategory.get(service.category);
    if (existing) existing.push(service);
    else byCategory.set(service.category, [service]);
  }

  // Map iteration is insertion order for string keys, which is what gives
  // first-appearance ordering without keeping a separate index.
  const groups: ServiceGroup[] = [...byCategory].map(([category, list]) => ({
    category,
    services: list,
  }));

  if (uncategorised.length > 0) groups.push({ category: null, services: uncategorised });

  return groups;
}

/**
 * A category name as a stable anchor id.
 *
 * Lives here rather than in a block because two components need the same
 * answer: the heading that carries the id, and the card that links to it. Two
 * copies of this would drift the first time one of them learned about an
 * accent, and the link would then land nowhere with no error anywhere.
 *
 * Strips non-ASCII rather than transliterating it — "Ombré Brows" becomes
 * `ombr-brows`. Ugly in a URL bar and completely stable, which is the property
 * an anchor target actually needs; a transliteration table is a dependency and
 * a source of drift for something nobody reads aloud.
 */
export function slugifyCategory(category: string): string {
  return category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
