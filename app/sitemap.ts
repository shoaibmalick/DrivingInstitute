import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

/**
 * The public surface is a single page, so this is deliberately small.
 *
 * It exists because a marketing site's whole purpose is being found, and
 * /sitemap.xml previously 404'd. Add entries here if a client gains real pages;
 * do not add the in-page anchors (#services, #booking) — they are the same
 * document and listing them tells a crawler nothing it does not already have.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
