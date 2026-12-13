import type { MetadataRoute } from "next";
import { SITE, sitemapRoutes } from "@/lib/site-config";

/** Only live public routes. Planned pages, dashboards and unapproved content are excluded. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return sitemapRoutes().map((path) => ({
    url: new URL(path, SITE.url).toString(),
    lastModified: now,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
