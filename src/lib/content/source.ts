/**
 * Reads an article's source file at build or request time to derive reading time and a table of contents.
 * Server-only. Uses the file system, so never import it from a client component.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

export interface SourceAnalysis {
  readingMinutes: number;
  headings: { id: string; text: string }[];
}

const WORDS_PER_MINUTE = 200;

export function analyseSource(slug: string): SourceAnalysis {
  const file = path.join(process.cwd(), "src", "content", "articles", `${slug}.mdx`);
  const raw = readFileSync(file, "utf8");
  return analyseText(raw);
}

/** Pure part, separated so it can be tested without the file system. */
export function analyseText(raw: string): SourceAnalysis {
  const withoutMeta = raw.replace(/export const meta = \{[\s\S]*?\n\};/, "");
  const withoutImports = withoutMeta.replace(/^import .*$/gm, "");
  // Quiz questions are interactive, not reading text. Their prompts are counted below only via the heading structure.
  const withoutQuiz = withoutImports.replace(/<Quiz[\s\S]*?\/>/g, "");
  const prose = withoutQuiz
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_`#>|-]/g, " ");
  const words = prose.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const readingMinutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));

  const headings = withoutQuiz
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .map((line) => {
      const text = line.slice(3).trim();
      return { id: slugify(text), text };
    });

  return { readingMinutes, headings };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}
