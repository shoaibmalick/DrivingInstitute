import type { MetadataRoute } from "next";

/**
 * Without this, /robots.txt 404s and crawlers apply their own defaults —
 * including crawling the admin and account routes, which are behind auth and so
 * produce nothing useful in an index.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      /**
       * Everything, because this is a demonstration build for a driving school
       * that does not exist and its structured data carries fictional contact
       * details. See the robots note in app/layout.tsx — that noindex and this
       * disallow are a pair, and answer different questions: this asks a
       * crawler not to fetch, that tells one not to index what it fetched.
       *
       * A real business replaces this with `allow: "/"` and the disallow list
       * kept below, at the same time as filling in config/site.config.ts.
       */
      disallow: "/",
    },
    // Deliberately no `sitemap` entry while the whole site is disallowed:
    // advertising a sitemap for content nothing may crawl is a contradiction,
    // and some crawlers treat the sitemap as permission to fetch anyway.
    //
    // Restore alongside `allow: "/"`:
    //   allow: "/",
    //   disallow: ["/dashboard", "/account", "/login", "/api/", "/credits"],
    //   sitemap: `${siteUrl}/sitemap.xml`,   // re-import siteUrl from @/lib/env
  };
}
