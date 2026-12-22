"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/content/categories";
import type { ArticleSummary } from "@/lib/content/types";

/**
 * Client-side search and filtering over the public article list. The list is passed in from the server,
 * so only published articles can ever appear here. Nothing is sent back to a server.
 */
export function ArticleFilter({ articles }: { articles: ArticleSummary[] }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (level !== "all" && a.level !== level) return false;
      if (category !== "all" && a.categorySlug !== category) return false;
      if (!q) return true;
      const haystack = [a.title, a.summary, ...a.learningObjectives].join(" ").toLowerCase();
      return haystack.includes(q);
    });
  }, [articles, query, level, category]);

  return (
    <div>
      <form role="search" className="grid gap-4 md:grid-cols-[2fr_1fr_1fr]" onSubmit={(e) => e.preventDefault()}>
        <label className="block text-sm font-medium text-navy-950">
          Search articles
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="For example: spread, leverage, journal"
            className="mt-1 block w-full rounded-md border border-ivory-300 bg-white px-3 py-2 text-base"
          />
        </label>
        <label className="block text-sm font-medium text-navy-950">
          Level
          <select value={level} onChange={(e) => setLevel(e.target.value)} className="mt-1 block w-full rounded-md border border-ivory-300 bg-white px-3 py-2">
            <option value="all">All levels</option>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-navy-950">
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 block w-full rounded-md border border-ivory-300 bg-white px-3 py-2">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>{c.title}</option>
            ))}
          </select>
        </label>
      </form>

      <p role="status" className="mt-6 text-sm text-slate-500">
        {articles.length === 0
          ? "No articles are published in this category yet."
          : `${results.length} of ${articles.length} article${articles.length === 1 ? "" : "s"} shown.`}
      </p>

      {results.length > 0 && (
        <ul className="mt-4 divide-y divide-ivory-300 border-y border-ivory-300">
          {results.map((a) => (
            <li key={a.slug}>
              <Link href={`/learn/articles/${a.slug}`} className="block py-5 hover:bg-ivory-100">
                <span className="font-serif text-xl text-navy-950 underline-offset-4 hover:underline">{a.title}</span>
                <span className="mt-1 block text-sm text-slate-500">{a.summary}</span>
                <span className="mt-2 block text-xs uppercase tracking-wider text-gold-700">
                  {a.level} · about {a.readingMinutes} min read
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
