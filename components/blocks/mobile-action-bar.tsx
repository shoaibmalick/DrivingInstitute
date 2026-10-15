import Link from "next/link";

import type { SiteConfig } from "@/config/schema/site.schema";

/**
 * Call · Directions · Packages · Book, pinned to the bottom on phones.
 *
 * This audience skews heavily mobile, and a meaningful share of it — a nervous
 * teenager's parent, an adult who has been putting this off — would rather ring
 * than fill in a form. Both are one thumb away from any page here.
 *
 * `sm:hidden` because a desktop visitor has the header.
 * `pb-[env(safe-area-inset-bottom)]` keeps it clear of the home indicator on a
 * modern iPhone, where a fixed bar otherwise sits under the gesture area and
 * eats its own taps.
 *
 * The phone is a real `tel:` link and the address a real maps link. Rendering
 * either as plain text is among the commonest failures on local-business sites.
 *
 * **On the layout's bottom padding:** a fixed bar overlays whatever is beneath
 * it, and the Golden Fork build this is modelled on does not compensate — its
 * bar sits on top of the last rows of its own footer on a phone. The padding
 * that prevents that lives in app/layout.tsx, on the body, keyed to the same
 * `sm` breakpoint that hides this component. If this bar's height changes, that
 * padding has to change with it.
 */
export function MobileActionBar({ business }: { business: SiteConfig["business"] }) {
  // The business comes from the layout's getBusiness(), so the phone number is
  // the one the owner sets at /dashboard/settings rather than the configured one.
  // The address is optional in the schema (a mobile business has none); the
  // business name alone is then the most useful thing to search a map for.
  const { address } = business;
  const mapsQuery = encodeURIComponent(
    address
      ? `${business.name}, ${address.street}, ${address.city}, ${address.state}`
      : business.name,
  );

  return (
    <div className="border-border bg-background/95 fixed inset-x-0 bottom-0 z-50 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
      <nav aria-label="Quick actions" className="grid grid-cols-4">
        <BarLink href={`tel:${business.phone}`} label="Call" />
        <BarLink
          href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
          label="Directions"
          external
        />
        <BarLink href="/packages" label="Packages" />
        <BarLink href="/book" label="Book" emphasis />
      </nav>
    </div>
  );
}

function BarLink({
  href,
  label,
  external = false,
  emphasis = false,
}: {
  href: string;
  label: string;
  external?: boolean;
  emphasis?: boolean;
}) {
  // min-h-14 is the touch target. Anything smaller is a coin-flip under a thumb.
  const className = `flex min-h-14 items-center justify-center text-sm font-medium transition-colors focus-visible:ring-ring/50 focus-visible:ring-3 focus-visible:outline-none ${
    emphasis
      ? "bg-primary text-primary-foreground hover:bg-primary/90"
      : "text-foreground hover:bg-muted"
  }`;

  if (external || href.startsWith("tel:")) {
    return (
      <a href={href} className={className} {...(external ? { rel: "noreferrer" } : {})}>
        {label}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {label}
    </Link>
  );
}
