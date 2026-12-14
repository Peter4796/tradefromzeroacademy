/**
 * Typed view of an educational article module. Each .mdx article exports a plain-JavaScript `meta`
 * object (MDX cannot contain TypeScript syntax), which is checked at runtime by validateArticle().
 */
declare module "*.mdx" {
  import type { ComponentType } from "react";
  import type { ArticleMeta } from "@/lib/content/types";
  export const meta: ArticleMeta;
  const MDXContent: ComponentType<Record<string, unknown>>;
  export default MDXContent;
}
