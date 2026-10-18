import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/env";
import { isFeatureEnabled } from "@/lib/features";

/**
 * Northline's public pages.
 *
 * The kit ships this listing only the homepage, with a comment saying to add
 * entries when a client gains real pages. Northline has six, and each exists
 * precisely because it can rank on its own — "BDE course packages" and "how
 * getting your licence works" are separate searches, which is why they are
 * separate URLs rather than anchors on one scroll.
 *
 * Priorities are relative, and only to each other. The homepage and the two
 * pages that convert — packages and the enquiry form — lead. The FAQ is lower
 * not because it matters less but because it is the page most likely to be
 * reached from a search result rather than from the front door.
 *
 * Admin routes are absent on purpose: /dashboard and /login are behind auth and
 * listing them would be advertising the door.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const routes: { path: string; priority: number; changeFrequency: "weekly" | "monthly" }[] = [
    { path: "", priority: 1, changeFrequency: "weekly" },
    { path: "/packages", priority: 0.9, changeFrequency: "monthly" },
    { path: "/courses", priority: 0.9, changeFrequency: "monthly" },
    { path: "/book", priority: 0.8, changeFrequency: "monthly" },
    { path: "/about", priority: 0.6, changeFrequency: "monthly" },
    { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  ];
  // A standalone search target ("G1 practice test"), listed only while the
  // page exists.
  if (isFeatureEnabled("g1TestPrep")) {
    routes.push({ path: "/g1-practice-test", priority: 0.8, changeFrequency: "monthly" });
  }

  return routes.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
