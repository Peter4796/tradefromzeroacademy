import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Container, Section, SectionHeading } from "@/components/layout/container";
import { JournalSnapshot } from "@/components/journal/journal-snapshot";
import { CATEGORIES } from "@/content/categories";
import { HOME_FAQ } from "@/content/faq";
import { TOOLS } from "@/content/tools";
import { COURSE_MODULES } from "@/content/course";
import { SITE } from "@/lib/site-config";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: SITE.tagline,
  description: SITE.description,
  path: "/",
});

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="border-b border-ivory-300 bg-ivory-100">
        <Container className="grid grid-cols-1 gap-12 py-16 sm:py-24 lg:grid-cols-12 lg:py-28">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">Trading education, held to evidence</p>
            <h1 className="mt-5 font-serif text-[2.6rem] leading-[1.08] text-navy-950 sm:text-6xl lg:text-[4rem] xl:text-[4.25rem]">
              <span className="block">Understand the market.</span>
              <span className="block text-gold-700">Question the hype.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-slate-700 sm:text-xl">
              Learn how financial markets actually work, build your own trading knowledge, manage risk and improve through
              deliberate practice.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/learn" size="lg" variant="primary">Start learning for free</ButtonLink>
              <ButtonLink href="/journal" size="lg" variant="outline">Explore the trading journal</ButtonLink>
            </div>
            <p className="mt-6 text-sm text-slate-500">No signals. No account management. No promises of profit.</p>
          </div>

          <aside aria-label="What we teach" className="lg:col-span-5 lg:self-end">
            <div className="rounded-lg border border-ivory-300 bg-navy-950 p-7 text-ivory-50 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-500">What the platform covers</p>
              <ul className="mt-5 divide-y divide-navy-700 text-sm">
                {["Market mechanics and order flow", "Risk, position sizing and expectancy", "Chart literacy and market structure", "Gold, macroeconomics and volatility", "Strategy testing and trading psychology", "Scam awareness and critical evaluation"].map((item) => (
                  <li key={item} className="flex items-center justify-between py-3">
                    <span>{item}</span>
                    <span aria-hidden="true" className="text-gold-500">→</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 font-serif text-base italic text-navy-100">
                We teach you how to think about markets, not which trades to take.
              </p>
            </div>
          </aside>
        </Container>
      </section>

      {/* Four pathways */}
      <Section>
        <Container>
          <SectionHeading
            eyebrow="Four products, one account"
            title="Learn for free. Build a course of study. Keep your records."
            description="Each product stands on its own. You can use any one without buying the others."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            <PathwayCard
              href="/learn"
              tag="Free"
              title="Free Academy"
              body="A structured public library from first principles to advanced topics. Categories, difficulty levels and sources on every article."
              status="Articles are in editorial review. The first publications follow founder approval."
            />
            <PathwayCard
              href="/course"
              tag="Paid course"
              title="Complete Trading Course"
              body={`A twelve-module programme with lessons, exercises, quizzes and progress tracking. ${COURSE_MODULES.length} modules.`}
              status="Price to be announced. Enrolment opens once the curriculum is approved."
            />
            <PathwayCard
              href="/ebook"
              tag={`USD ${SITE.ebookPriceUsd}`}
              title="Trading E-book"
              body="A concise digital guide delivered as a secure download to your library after purchase."
              status="Not yet on sale. The final manuscript is still in preparation."
            />
            <PathwayCard
              href="/journal"
              tag="Free"
              title="Trading Journal"
              body="A professional journal for recording trades, analysing performance and reviewing discipline. Free for every registered member."
              status="Preview available now. Accounts launch with the journal."
              highlight
            />
          </div>
        </Container>
      </Section>

      {/* Free Academy */}
      <Section tone="paper">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Free Academy"
              title="Organised by what you need to understand"
              description="Eighteen categories, from trading fundamentals to scam awareness. Each article carries a difficulty level, a reading time, its sources and a revision date."
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/start-here" variant="outline">Start with the beginner pathway</ButtonLink>
            </div>
          </div>
          <div className="lg:col-span-7">
            <ul className="divide-y divide-ivory-300 overflow-hidden rounded-lg border border-ivory-300 bg-ivory-50 sm:grid sm:grid-cols-2 sm:divide-y-0 sm:gap-px sm:bg-ivory-300">
              {CATEGORIES.slice(0, 6).map((c) => (
                <li key={c.slug} className="sm:bg-ivory-50">
                  <Link href={`/learn/category/${c.slug}`} className="group flex h-full items-center justify-between gap-4 px-5 py-4 hover:bg-ivory-100 sm:flex-col sm:items-stretch sm:gap-2 sm:p-5">
                    <span className="min-w-0">
                      <span className="block font-serif text-lg leading-snug text-navy-950 group-hover:underline underline-offset-4">{c.title}</span>
                      <span className="mt-1 hidden text-sm leading-relaxed text-slate-500 sm:block">{c.summary}</span>
                    </span>
                    <span className="shrink-0 text-xs font-medium uppercase tracking-wider text-gold-700 sm:mt-auto sm:pt-2">{c.level}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-slate-500">
              <Link href="/learn" className="font-medium text-navy-950 underline underline-offset-4">
                View all {CATEGORIES.length} categories
              </Link>
            </p>
          </div>
        </Container>
      </Section>

      {/* Featured content: honest empty state */}
      <Section>
        <Container>
          <SectionHeading eyebrow="Featured" title="Featured articles" description="Articles appear here after they pass editorial review, with their sources and revision dates." />
          <Card className="mt-10 border-dashed bg-transparent">
            <CardContent className="flex flex-col gap-3 p-8 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-2xl text-base leading-relaxed text-slate-700">
                No articles are published yet. We would rather publish fewer articles that are accurate and useful than fill the library
                with filler. The first set is in editorial review.
              </p>
              <Badge tone="caution" className="self-start sm:self-auto">Editorial review in progress</Badge>
            </CardContent>
          </Card>
        </Container>
      </Section>

      {/* Course */}
      <Section tone="dark">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionHeading
              tone="dark"
              eyebrow="Complete Trading Course"
              title="A structured path from market foundations to independent judgement"
              description="Progressive modules, each building on the last: instruments and execution, trading mathematics, chart literacy, market microstructure, institutional execution, macroeconomics, gold, strategy validation and psychology."
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/course" variant="gold">View the curriculum</ButtonLink>
            </div>
          </div>
          <ol className="lg:col-span-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            {COURSE_MODULES.map((m) => (
              <li key={m.slug} className="flex gap-3 border-b border-navy-700 pb-3">
                <span className="num w-6 shrink-0 text-gold-500">{String(m.number).padStart(2, "0")}</span>
                <span className="text-navy-100">{m.title}</span>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      {/* E-book */}
      <Section>
        <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeading
              eyebrow="Trading E-book"
              title="A focused guide for USD 5"
              description="A short, digital edition for readers who want the core ideas in one place before deciding whether the full course is right for them."
            />
            <ul className="mt-8 space-y-2 text-slate-700">
              <li>• Delivered as a secure download in your library after purchase.</li>
              <li>• Includes a free sample chapter before you buy.</li>
              <li>• Title, cover and final text are being finalised. Purchasing opens when they are approved.</li>
            </ul>
            <div className="mt-8">
              <ButtonLink href="/ebook" variant="outline">See the e-book page</ButtonLink>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="flex aspect-[3/4] max-w-[220px] flex-col justify-between rounded-sm border border-navy-950/10 bg-navy-950 p-6 text-ivory-50 sm:max-w-xs sm:p-8 shadow-[0_18px_40px_-18px_rgb(11_22_40/0.5)]">
              <span className="text-xs uppercase tracking-[0.2em] text-gold-500">Cover pending</span>
              <div>
                <p className="font-serif text-2xl leading-tight">Title to be announced</p>
                <p className="mt-3 text-sm text-navy-300">Placeholder. Not the final product cover.</p>
              </div>
              <span className="num text-sm text-gold-500">USD {SITE.ebookPriceUsd}</span>
            </div>
          </div>
        </Container>
      </Section>

      {/* Journal feature */}
      <Section tone="paper" id="journal">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Free Trading Journal"
                title="Easy to record. Powerful to analyse. Free to use."
                description="Record a trade in seconds, then see what your results actually say: expectancy, drawdown, plan adherence and the patterns that repeat."
              />
              <ul className="mt-8 space-y-3 text-slate-700">
                <li>• Quick log with an R-multiple calculated automatically.</li>
                <li>• Balance curve and drawdown from realized trades only.</li>
                <li>• Trading calendar, strategy playbook and weekly reviews.</li>
                <li>• Free for any registered member, with no purchase required.</li>
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/journal">Explore the journal</ButtonLink>
                <ButtonLink href="/sign-up" variant="outline">Create a free account</ButtonLink>
              </div>
            </div>
            <div className="lg:col-span-7">
              <JournalSnapshot />
            </div>
          </div>
        </Container>
      </Section>

      {/* Tools */}
      <Section>
        <Container>
          <SectionHeading
            eyebrow="Free trading tools"
            title="Calculators that show their assumptions"
            description="Position sizing, risk-to-reward, expectancy and drawdown tools are being built and tested. Each will state its formula, inputs and limits."
          />
          <ul className="mt-8 divide-y divide-ivory-300 rounded-lg border border-ivory-300 bg-ivory-50 sm:grid sm:grid-cols-2 sm:divide-y-0 sm:gap-px sm:bg-ivory-300 sm:p-0 lg:grid-cols-3">
            {TOOLS.slice(0, 6).map((t) => (
              <li key={t.slug} className="sm:bg-ivory-50">
                <Link href={`/tools/${t.slug}`} className="group flex items-center justify-between gap-4 px-5 py-4 hover:bg-ivory-100 sm:h-full sm:flex-col sm:items-start sm:gap-1.5 sm:p-6">
                  <span className="font-serif text-lg leading-snug text-navy-950 group-hover:underline underline-offset-4">{t.title}</span>
                  <span className="shrink-0 text-xs font-medium uppercase tracking-wider text-gold-700 sm:mt-auto sm:pt-2">In development</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* Philosophy */}
      <Section tone="paper">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="Our approach" title="Evidence first. Claims last." />
          </div>
          <div className="prose-editorial lg:col-span-7 space-y-6">
            <p>
              Markets are competitive and mostly unpredictable over short horizons. Most people who trade lose money, and the
              industry has a strong incentive to hide that. We start from what is known: how orders are matched, what leverage does to
              a loss, why sample sizes matter, and where popular frameworks rest on untested assumptions.
            </p>
            <p>
              We clearly separate established market mechanics, empirical evidence, trading conventions, hypotheses and opinion. When
              we do not know, we say so. We will not publish fake testimonials, invented track records or claims of guaranteed returns.
            </p>
          </div>
        </Container>
      </Section>

      {/* Founder */}
      <Section>
        <Container className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="Founder’s journey" title="Why this platform exists" />
          </div>
          <div className="lg:col-span-7">
            <p className="text-base leading-relaxed text-slate-700">
              The founder’s own trading history, credentials and lessons will be published here once they have been verified and
              approved. We will not describe qualifications or results that cannot be substantiated.
            </p>
            <div className="mt-6">
              <ButtonLink href="/journey" variant="outline">Read about the founder’s journey</ButtonLink>
            </div>
          </div>
        </Container>
      </Section>

      {/* Newsletter */}
      <Section tone="dark">
        <Container className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <SectionHeading tone="dark" title="A monthly note on market education" description="New articles, corrections and product updates. No trade ideas." />
          </div>
          <form className="lg:col-span-6" aria-describedby="newsletter-status">
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="newsletter-email"
                type="email"
                name="email"
                autoComplete="email"
                disabled
                placeholder="you@example.com"
                className="h-12 flex-1 rounded-md border border-navy-700 bg-navy-900 px-4 text-ivory-50 placeholder:text-navy-300 disabled:opacity-60"
              />
              <button type="submit" disabled className="h-12 rounded-md bg-gold-500 px-6 font-medium text-navy-950 disabled:opacity-60">
                Subscribe
              </button>
            </div>
            <p id="newsletter-status" className="mt-3 text-sm text-navy-300">
              Sign-up opens when our email service is connected. Nothing you type here is sent or stored.
            </p>
          </form>
        </Container>
      </Section>

      {/* FAQ */}
      <Section>
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading eyebrow="Questions" title="Frequently asked" />
          </div>
          <div className="lg:col-span-8 divide-y divide-ivory-300 border-y border-ivory-300">
            {HOME_FAQ.map((item) => (
              <details key={item.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-left text-lg font-medium text-navy-950 [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span aria-hidden="true" className="text-gold-700 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl leading-relaxed text-slate-700">{item.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </Section>

      {/* Risk disclosure */}
      <Section className="pt-0">
        <Container>
          <div className="rounded-lg border border-caution/30 bg-caution-bg p-6 text-sm leading-relaxed text-navy-950 sm:p-8">
            <p className="font-semibold">Risk warning</p>
            <p className="mt-2">
              Trading leveraged instruments such as forex, CFDs, futures and gold can result in losses that exceed your initial deposit,
              depending on your broker and jurisdiction. Past performance does not predict future results. Nothing on this site is
              personal financial advice. Read the full{" "}
              <Link href="/risk-disclosure" className="font-medium underline underline-offset-4">risk disclosure</Link>.
            </p>
          </div>
        </Container>
      </Section>
    </>
  );
}

function PathwayCard({
  href,
  tag,
  title,
  body,
  status,
  highlight = false,
}: {
  href: string;
  tag: string;
  title: string;
  body: string;
  status: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group flex h-full flex-col rounded-lg border p-5 transition-colors sm:p-8 ${
        highlight ? "border-navy-950 bg-navy-950 text-ivory-50 hover:bg-navy-800" : "border-ivory-300 bg-ivory-50 hover:border-navy-950/40"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className={`text-xs font-semibold uppercase tracking-[0.16em] ${highlight ? "text-gold-500" : "text-gold-700"}`}>{tag}</span>
        <span aria-hidden="true" className={highlight ? "text-gold-500" : "text-navy-950"}>→</span>
      </div>
      <h3 className={`mt-3 font-serif text-xl leading-snug sm:mt-4 sm:text-2xl ${highlight ? "text-ivory-50" : "text-navy-950"} group-hover:underline underline-offset-4`}>{title}</h3>
      <p className={`mt-3 leading-relaxed ${highlight ? "text-navy-100" : "text-slate-700"}`}>{body}</p>
      <p className={`mt-auto pt-4 text-sm sm:pt-6 ${highlight ? "text-navy-300" : "text-slate-500"}`}>{status}</p>
    </Link>
  );
}

