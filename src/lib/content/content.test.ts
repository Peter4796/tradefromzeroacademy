import { describe, expect, it } from "vitest";
import { validateArticle, type ValidationContext } from "./validate";
import { analyseText } from "./source";
import { readFileSync } from "node:fs";
import path from "node:path";
import { EVIDENCE_DEPENDENT, type ArticleMeta, type ClaimType } from "./types";
import { CATEGORIES } from "@/content/categories";
import { PATHWAYS } from "@/content/pathways";
import { LESSONS, lessonsForModule, moduleMinutes } from "@/content/curriculum";
import { meta as whatIsTrading } from "@/content/articles/meta/what-is-trading";
import { meta as howPricesForm } from "@/content/articles/meta/how-prices-form";
import { meta as bidAsk } from "@/content/articles/meta/bid-ask-spread-order-types";
import { meta as leverage } from "@/content/articles/meta/leverage-margin-liquidation-risk";
import { meta as positionSize } from "@/content/articles/meta/position-size-risk-management";
import { meta as journal } from "@/content/articles/meta/trading-journal-why-keep-one";
import { meta as costs } from "@/content/articles/meta/costs-spread-commission-slippage";
import { meta as expectancy } from "@/content/articles/meta/expectancy-and-the-trading-plan";
import { meta as drawdowns } from "@/content/articles/meta/drawdowns-and-recovery";
import { meta as compounding } from "@/content/articles/meta/compounding-and-the-arithmetic-of-returns";
import { meta as sampleSize } from "@/content/articles/meta/sample-size-and-why-a-few-trades-prove-little";
import { meta as breakEvenWinRateAndRewardToRisk } from "@/content/articles/meta/break-even-win-rate-and-reward-to-risk";
import { meta as riskOfRuinModel } from "@/content/articles/meta/risk-of-ruin-model";
import { meta as losingStreaksUnderAFairCoinModel } from "@/content/articles/meta/losing-streaks-under-a-fair-coin-model";
import { meta as presentValueAndInterestRates } from "@/content/articles/meta/present-value-and-interest-rates";
import { meta as realReturnAndInflation } from "@/content/articles/meta/real-return-and-inflation";
import { meta as tickSizeAndProfitLoss } from "@/content/articles/meta/tick-size-and-profit-loss";
import { meta as readingAFeeSchedule } from "@/content/articles/meta/reading-a-fee-schedule";
import { meta as multipleTestingAndOverfitting } from "@/content/articles/meta/multiple-testing-and-overfitting";
import { meta as guaranteedReturnsArithmetic } from "@/content/articles/meta/guaranteed-returns-arithmetic";
import { meta as costOfCarryAndFuturesPrices } from "@/content/articles/meta/cost-of-carry-and-futures-prices";
import { meta as forwardsFuturesAndCfds } from "@/content/articles/meta/forwards-futures-and-cfds";
import { meta as optionsPayoffAtExpiry } from "@/content/articles/meta/options-payoff-at-expiry";
import { meta as candlestickAnatomy } from "@/content/articles/meta/candlestick-anatomy";
import { meta as liquidityAndMarketDepth } from "@/content/articles/meta/liquidity-and-market-depth";
import { meta as marketParticipants } from "@/content/articles/meta/market-participants";
import { meta as goldUnitsAndConversions } from "@/content/articles/meta/gold-units-and-conversions";
import { meta as fromIdeaToTestableRule } from "@/content/articles/meta/from-idea-to-testable-rule";
import { meta as transactionCostsInABacktest } from "@/content/articles/meta/transaction-costs-in-a-backtest";
import { meta as varianceOfTradeResults } from "@/content/articles/meta/variance-of-trade-results";

const ALL: { file: string; meta: ArticleMeta }[] = [
  { file: "what-is-trading", meta: whatIsTrading },
  { file: "how-prices-form", meta: howPricesForm },
  { file: "bid-ask-spread-order-types", meta: bidAsk },
  { file: "leverage-margin-liquidation-risk", meta: leverage },
  { file: "position-size-risk-management", meta: positionSize },
  { file: "trading-journal-why-keep-one", meta: journal },
  { file: "costs-spread-commission-slippage", meta: costs },
  { file: "expectancy-and-the-trading-plan", meta: expectancy },
  { file: "drawdowns-and-recovery", meta: drawdowns },
  { file: "compounding-and-the-arithmetic-of-returns", meta: compounding },
  { file: "sample-size-and-why-a-few-trades-prove-little", meta: sampleSize },
  { file: "break-even-win-rate-and-reward-to-risk", meta: breakEvenWinRateAndRewardToRisk },
  { file: "risk-of-ruin-model", meta: riskOfRuinModel },
  { file: "losing-streaks-under-a-fair-coin-model", meta: losingStreaksUnderAFairCoinModel },
  { file: "present-value-and-interest-rates", meta: presentValueAndInterestRates },
  { file: "real-return-and-inflation", meta: realReturnAndInflation },
  { file: "tick-size-and-profit-loss", meta: tickSizeAndProfitLoss },
  { file: "reading-a-fee-schedule", meta: readingAFeeSchedule },
  { file: "multiple-testing-and-overfitting", meta: multipleTestingAndOverfitting },
  { file: "guaranteed-returns-arithmetic", meta: guaranteedReturnsArithmetic },
  { file: "cost-of-carry-and-futures-prices", meta: costOfCarryAndFuturesPrices },
  { file: "forwards-futures-and-cfds", meta: forwardsFuturesAndCfds },
  { file: "options-payoff-at-expiry", meta: optionsPayoffAtExpiry },
  { file: "candlestick-anatomy", meta: candlestickAnatomy },
  { file: "liquidity-and-market-depth", meta: liquidityAndMarketDepth },
  { file: "market-participants", meta: marketParticipants },
  { file: "gold-units-and-conversions", meta: goldUnitsAndConversions },
  { file: "from-idea-to-testable-rule", meta: fromIdeaToTestableRule },
  { file: "transaction-costs-in-a-backtest", meta: transactionCostsInABacktest },
  { file: "variance-of-trade-results", meta: varianceOfTradeResults },
];

const ctx: ValidationContext = {
  categorySlugs: CATEGORIES.map((c) => c.slug),
  knownSlugs: ALL.map((a) => a.meta.slug),
};

/** A complete, valid published article, used as the base for the negative tests below. */
const publishable = (): ArticleMeta => ({
  basis: "sourced",
  slug: "sample-article",
  title: "A sample article for validation tests",
  summary: "A sample summary that is long enough to pass the minimum length check in the validator.",
  categorySlug: "trading-fundamentals",
  level: "Beginner",
  status: "published",
  learningObjectives: ["First objective.", "Second objective."],
  prerequisites: [],
  related: [],
  publishedAt: "2027-01-10",
  revisedAt: null,
  revisions: [],
  sources: [{ title: "A source", publisher: "A publisher", year: 2020, url: "https://example.org/source", supports: "A claim" , verification: "None"}],
  reviewedBy: "Named reviewer",
});

describe("all draft articles pass validation (hand-checked metadata)", () => {
  for (const { file, meta } of ALL) {
    it(`${file} has no validation issues`, () => {
      expect(validateArticle(meta, file, ctx)).toEqual([]);
    });
    it(`${file} is consistent with its status`, () => {
      if (meta.status === "published") {
        expect(meta.publishedAt).not.toBeNull();
        expect(meta.reviewedBy).not.toBeNull();
        expect(meta.sources.every((s) => s.url !== null && s.year !== null)).toBe(true);
      } else {
        expect(meta.publishedAt).toBeNull();
      }
    });
  }
  it("gives every sourced article at least one source, and every source states its verification need", () => {
    for (const { meta } of ALL) {
      if (meta.basis === "sourced") expect(meta.sources.length).toBeGreaterThan(0);
      for (const s of meta.sources) expect(s.verification.length).toBeGreaterThan(10);
    }
  });

  it("scans each article's markup: evidence-dependent claims appear only in sourced articles", () => {
    for (const { file, meta } of ALL) {
      const text = readFileSync(path.join(process.cwd(), "src/content/articles", `${file}.mdx`), "utf8");
      const types = [...text.matchAll(/<Claim type="([a-z]+)"/g)].map((m) => m[1] as ClaimType);
      for (const t of types) expect(["mechanic", "definition", "calculation", "example", "evidence", "regulation", "convention", "theory", "hypothesis", "opinion"]).toContain(t);
      const dependent = types.filter((t) => EVIDENCE_DEPENDENT.includes(t));
      if (dependent.length > 0) expect(meta.basis, `${file} has evidence-dependent claims ${dependent.join(", ")}`).toBe("sourced");
    }
  });
});

describe("validateArticle: basis and evidence safeguards", () => {
  it("accepts a published derivation article with no external source", () => {
    expect(validateArticle({ ...publishable(), basis: "derivation", sources: [] }, "sample-article", ctx)).toEqual([]);
  });
  it("rejects a published sourced article with no source", () => {
    expect(validateArticle({ ...publishable(), basis: "sourced", sources: [] }, "sample-article", ctx).join(" ")).toMatch(/at least one source/);
  });
  it("rejects an unknown basis", () => {
    expect(validateArticle({ ...publishable(), basis: "guess" as never }, "sample-article", ctx).join(" ")).toMatch(/basis must be/);
  });
});

describe("validateArticle: publication rules", () => {
  const file = "sample-article";
  it("accepts a complete published article", () => {
    expect(validateArticle(publishable(), file, ctx)).toEqual([]);
  });
  it("rejects a published article with no source", () => {
    expect(validateArticle({ ...publishable(), sources: [] }, file, ctx)).toContain("a sourced article needs at least one source");
  });
  it("rejects a published source that has no verified address", () => {
    const m = publishable();
    m.sources = [{ ...m.sources[0], url: null }];
    expect(validateArticle(m, file, ctx)).toContain("every source of a published article needs a verified address");
  });
  it("rejects a published article without a named reviewer", () => {
    expect(validateArticle({ ...publishable(), reviewedBy: null }, file, ctx)).toContain("a published article needs a named reviewer");
  });
  it("rejects a published article without a publication date", () => {
    expect(validateArticle({ ...publishable(), publishedAt: null }, file, ctx)).toContain("a published article needs a publication date");
  });
  it("rejects a draft that already has a publication date", () => {
    expect(validateArticle({ ...publishable(), status: "draft" }, file, ctx)).toContain("only a published article can have a publication date");
  });
  it("rejects a revision date before the publication date", () => {
    expect(validateArticle({ ...publishable(), revisedAt: "2026-12-01" }, file, ctx)).toContain("the revision date is before the publication date");
  });
  it("rejects an impossible calendar date, such as 30 February", () => {
    expect(validateArticle({ ...publishable(), publishedAt: "2027-02-30" }, file, ctx).join(" ")).toContain("real date");
  });
  it("rejects a slug that does not match its file name", () => {
    expect(validateArticle(publishable(), "another-file", ctx).join(" ")).toContain("does not match the file name");
  });
  it("rejects an unknown category", () => {
    expect(validateArticle({ ...publishable(), categorySlug: "no-such-category" }, file, ctx).join(" ")).toContain("does not exist");
  });
  it("rejects a cross-reference to an article that does not exist", () => {
    expect(validateArticle({ ...publishable(), related: ["missing"] }, file, ctx).join(" ")).toContain("does not match any article");
  });
  it("rejects an article that refers to itself", () => {
    expect(validateArticle({ ...publishable(), prerequisites: [file] }, file, ctx).join(" ")).toContain("cannot refer to itself");
  });
  it("requires at least two learning objectives", () => {
    expect(validateArticle({ ...publishable(), learningObjectives: ["Only one."] }, file, ctx).join(" ")).toContain("at least two learning objectives");
  });
});

describe("learning pathways", () => {
  const slugs = new Set(ALL.map((a) => a.meta.slug));
  for (const p of PATHWAYS) {
    it(`${p.slug}: every step is a real article and appears once`, () => {
      for (const s of p.steps) expect(slugs.has(s)).toBe(true);
      expect(new Set(p.steps).size).toBe(p.steps.length);
    });
    it(`${p.slug}: prerequisites come before the articles that need them`, () => {
      p.steps.forEach((step, i) => {
        const meta = ALL.find((a) => a.meta.slug === step)!.meta;
        for (const pre of meta.prerequisites) {
          const at = p.steps.indexOf(pre);
          if (at !== -1) expect(at).toBeLessThan(i);
        }
      });
    });
  }
});

describe("curriculum structure", () => {
  const ids = LESSONS.map((l) => l.id);
  it("has unique lesson IDs in the form MNN-LNN", () => {
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^M\d{2}-L\d{2}$/);
  });
  it("covers all twelve modules with at least three lessons each", () => {
    for (let m = 1; m <= 12; m++) expect(lessonsForModule(m).length).toBeGreaterThanOrEqual(3);
  });
  it("lists every prerequisite as an existing lesson that comes earlier in the sequence", () => {
    LESSONS.forEach((lesson, index) => {
      for (const pre of lesson.prerequisites) {
        const at = ids.indexOf(pre);
        expect(at, `${lesson.id} needs ${pre}`).toBeGreaterThanOrEqual(0);
        expect(at, `${lesson.id} must come after ${pre}`).toBeLessThan(index);
      }
    });
  });
  it("gives every lesson objectives, an exercise, a time estimate and an assessment method", () => {
    for (const l of LESSONS) {
      expect(l.objectives.length).toBeGreaterThanOrEqual(1);
      expect(l.exercise.length).toBeGreaterThan(20);
      expect(l.minutes).toBeGreaterThanOrEqual(20);
      expect(l.minutes).toBeLessThanOrEqual(60);
      expect(l.assessment).toBeTruthy();
    }
  });
  it("starts the trading journal in Module 1, not in the final modules", () => {
    expect(LESSONS.find((l) => l.module === 1 && /journal/i.test(l.title))).toBeDefined();
  });
  it("introduces risk arithmetic by Module 3, before any chart work", () => {
    expect(lessonsForModule(3).some((l) => /sizing|position/i.test(l.title))).toBe(true);
    const sizingIndex = LESSONS.findIndex((l) => /sizing/i.test(l.title));
    const chartIndex = LESSONS.findIndex((l) => l.module === 4);
    expect(sizingIndex).toBeLessThan(chartIndex);
  });
  it("examines ICT and Smart Money Concepts critically, with observation separated from intent", () => {
    const ict = lessonsForModule(8).map((l) => l.title).join(" | ");
    expect(ict).toMatch(/observable/i);
    expect(ict).toMatch(/testing/i);
  });
  it("gives each module a total study time that is a whole number of minutes", () => {
    for (let m = 1; m <= 12; m++) expect(Number.isInteger(moduleMinutes(m))).toBe(true);
  });
});

describe("analyseText (pure reading-time and table-of-contents helper)", () => {
  it("lists second-level headings with stable identifiers", () => {
    const r = analyseText("# Title\n\n## First part\n\ntext\n\n## Second, part!\n\ntext");
    expect(r.headings).toEqual([
      { id: "first-part", text: "First part" },
      { id: "second-part", text: "Second, part!" },
    ]);
  });
  it("never reports less than one minute of reading", () => {
    expect(analyseText("# T").readingMinutes).toBe(1);
  });
  it("ignores the metadata block and quiz components when counting", () => {
    const body = "word ".repeat(400);
    const withQuiz = `export const meta = {\n  title: "x"\n};\n\n${body}\n<Quiz questions={[{ prompt: "many many many words here" }]} />`;
    expect(analyseText(withQuiz).readingMinutes).toBe(analyseText(body).readingMinutes);
  });
});
