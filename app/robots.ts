import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

/**
 * Without this, /robots.txt 404s and crawlers apply their own defaults —
 * including crawling the admin and account routes, which are behind auth and so
 * produce nothing useful in an index.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Not a security measure — proxy.ts is. This keeps sign-in pages and
      // private areas out of search results, where they only confuse.
      disallow: ["/dashboard", "/account", "/login", "/api/", "/credits"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
