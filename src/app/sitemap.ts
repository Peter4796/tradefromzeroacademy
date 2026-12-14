import type { MetadataRoute } from "next";
import { SITE, sitemapRoutes } from "@/lib/site-config";
import { publicArticles } from "@/lib/content/registry";
import { PATHWAYS } from "@/content/pathways";

/**
 * Only public, live routes. Planned pages, dashboards, review previews and unpublished articles are excluded.
 * An article appears only when it is published and passes validation (see publicArticles).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const articles = publicArticles();
  const published = new Set(articles.map((a) => a.slug));
  const pathwayPaths = PATHWAYS.filter((p) => p.steps.some((s) => published.has(s))).map((p) => `/learn/pathways/${p.slug}`);
  const paths = [...sitemapRoutes(), ...articles.map((a) => `/learn/articles/${a.slug}`), ...pathwayPaths];
  return paths.map((path) => ({
    url: new URL(path, SITE.url).toString(),
    lastModified: now,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
