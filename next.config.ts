import type { NextConfig } from "next";

/**
 * Response headers applied to every route.
 *
 * None were set, which meant the site could be framed by anyone — clickjacking
 * a "Book an appointment" button is the obvious abuse — browsers were free to
 * MIME-sniff responses, and full URLs leaked to third parties in the Referer
 * header.
 *
 * Deliberately no Content-Security-Policy. A useful one has to account for
 * Next's inline scripts and whatever a client embeds (maps, chat widgets,
 * analytics), and one written blind here would either break those or be so
 * permissive it means nothing. That belongs with a real deployment.
 */
const securityHeaders = [
  // The site never needs framing, so deny outright rather than SAMEORIGIN.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Origin to other sites, full URL only to ourselves — so a customer's
  // booking URL is not handed to every third party they click through to.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Nothing here uses these; refuse them so an embedded script cannot ask.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
