import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section, SectionHeading } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { JournalWorkspace } from "@/components/journal/journal-workspace";

export const metadata = buildMetadata({
  title: "Free Trading Journal for Forex and Gold Traders",
  description:
    "A free trading journal to record trades in seconds and analyse results: realized balance, expectancy, drawdown, risk, plan adherence, strategies and a trading calendar. No purchase required.",
  path: "/journal",
});

const FEATURES = [
  ["Record in seconds", "Net P&L is the only required field. Instrument and strategy are remembered between trades."],
  ["Realized results only", "Metrics use closed trades. Open trades are never counted as profit or loss."],
  ["Discipline, not just outcomes", "Compare results by whether you followed your plan, so behaviour is visible next to performance."],
  ["Strategies and reviews", "Tag trades to a strategy, then review weekly and monthly from your own records."],
  ["Private by design", "Your trades, screenshots and notes are visible only to you. Staff do not browse journals."],
  ["Free, with no purchase", "Any registered member can use it, with or without buying the course or e-book."],
];

export default function JournalPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Trading Journal", path: "/journal" }]} />
      <PageHero
        eyebrow="Free Trading Journal"
        title="Easy to record. Powerful to analyse. Free to use."
        description="A journal for forex, gold and index traders. Try it below with fictional trades: nothing you enter is saved, and no account is needed."
      >
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink href="#workspace" size="lg">Try the demonstration</ButtonLink>
          <ButtonLink href="/sign-up" variant="outline" size="lg">Create a free account</ButtonLink>
          <Badge tone="caution">Accounts launch with the journal</Badge>
        </div>
      </PageHero>

      <Section className="py-12 sm:py-16">
        <Container>
          <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([title, body]) => (
              <li key={title} className="border-t border-ivory-300 pt-4">
                <h2 className="font-serif text-lg text-navy-950">{title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="paper" className="py-12 sm:py-16">
        <Container>
          <SectionHeading
            eyebrow="Interactive demonstration"
            title="Add a few trades and watch the analysis update"
            description="The account and trades are fictional. Each entry flows through the same calculations the live journal will use."
          />
          <div className="mt-10">
            <JournalWorkspace />
          </div>
        </Container>
      </Section>

      <Section tone="dark" className="py-14">
        <Container className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <h2 className="font-serif text-3xl text-ivory-50 sm:text-4xl">Keep your own record. It costs nothing.</h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-navy-100">
              Create a free account when accounts open. Your records stay in your account. We never ask for brokerage passwords.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col">
            <ButtonLink href="/sign-up" variant="gold" size="lg">Create a free account</ButtonLink>
            <ButtonLink href="/learn" variant="onDark" size="lg">Read the Free Academy</ButtonLink>
          </div>
        </Container>
      </Section>

      <Section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h2 className="font-serif text-2xl text-navy-950">What the journal does not do</h2>
          <ul className="mt-5 space-y-3 leading-relaxed text-slate-700">
            <li>• It does not connect to your broker, and it will never ask for brokerage passwords.</li>
            <li>• It does not place, manage or suggest trades.</li>
            <li>• It does not diagnose psychology or make personal trading recommendations.</li>
            <li>• The figures on this page are fictional. Your own analytics will use only your records.</li>
          </ul>
        </Container>
      </Section>
    </>
  );
}
