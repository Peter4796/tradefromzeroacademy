import { notFound } from "next/navigation";
import { getPreviewArticle } from "@/lib/content/registry";
import { ArticleLayout } from "@/components/education/article-layout";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

type Props = { params: Promise<{ slug: string }> };

export default async function ReviewArticle({ params }: Props) {
  const { slug } = await params;
  const entry = getPreviewArticle(slug);
  if (!entry) notFound();
  const summary = { ...entry.meta, readingMinutes: entry.readingMinutes, headings: entry.headings };
  return <ArticleLayout article={summary} Content={entry.Content} preview />;
}
