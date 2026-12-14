import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { getPublicArticle, publicArticles } from "@/lib/content/registry";
import { ArticleLayout } from "@/components/education/article-layout";

type Props = { params: Promise<{ slug: string }> };

/** Only published articles are pre-rendered. Any other slug returns 404 (see getPublicArticle). */
export function generateStaticParams() {
  return publicArticles().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const article = getPublicArticle(slug);
  if (!article) return {};
  return buildMetadata({ title: article.title, description: article.summary, path: `/learn/articles/${article.slug}` });
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = getPublicArticle(slug);
  if (!article) notFound();
  const related = article.related
    .map((r) => getPublicArticle(r))
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => ({ slug: r.slug, title: r.title }));
  return <ArticleLayout article={article} Content={article.Content} related={related} />;
}
