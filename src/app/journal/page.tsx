import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section, SectionHeading } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QuickLogDemo } from "@/components/journal/quick-log-demo";
import { DashboardPreview } from "@/components/journal/dashboard-preview";

export const metadata = buildMetadata({
  title: "Free Trading Journal for Forex and Gold Traders",
  description:
    "A free trading journal to record trades quickly and analyse performance: realized balance, expectancy, drawdown, plan adherence and a trading calendar. No purchase required.",
  path: "/journal",
});

const FEATURES = [
  {
    title: "Record in seconds",
    body: "A quick log asks for five things: instrument, direction, net P&L, optional risk and optional plan adherence. Everything else is optional, and you can add detail later.",
  },
  {
    title: "Analysis from realized results",
    body: "Win rate, profit factor, expectancy, average R and drawdown are calculated from closed trades only. Open trades are never counted as profit or loss.",
  },
  {
    title: "Behaviour, not just outcomes",
    body: "Record whether you followed your plan. Compare results across plan-adherence categories to see whether discipline, rather than luck, drives your numbers.",
  },
  {
    title: "Strategies and reviews",
    body: "Keep a playbook of your rules, tag trades to strategies and generate weekly and monthly reviews from your own records.",
  },
  {
    title: "Private by design",
    body: "Your trades, screenshots and notes are visible only to you. Administrators do not browse individual journals.",
  },
  {
    title: "Free, with no purchase needed",
    body: "Any registered member can use the journal, whether or not they buy the course or the e-book. We do not sell trading signals or accept broker referral fees.",
  },
];

export default function JournalPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Trading Journal", path: "/journal" }]} />
      <PageHero
        eyebrow="Free Trading Journal"
        title="Easy to record. Powerful to analyse. Free to use."
        description="A professional journal for forex, gold and index traders. Built so that logging a trade takes seconds, and reviewing your results takes minutes."
      >
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink href="/sign-up" size="lg">Create a free account</ButtonLink>
          <ButtonLink href="#preview" variant="outline" size="lg">See the preview</ButtonLink>
          <Badge tone="caution">Accounts launch with the journal</Badge>
        </div>
      </PageHero>

      <Section>
        <Container>
          <SectionHeading
            eyebrow="What it does"
            title="Built around the habit of logging every trade"
            description="Most journals fail because recording a trade feels like paperwork. This one is designed to remove that friction, then reward you with clear analysis."
          />
          <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title}>
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle>{f.title}</CardTitle>
                    <CardDescription className="text-base leading-relaxed text-slate-700">{f.body}</CardDescription>
                  </CardHeader>
                  <CardContent />
                </Card>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="paper" id="preview">
        <Container>
          <SectionHeading
            eyebrow="Preview"
            title="Try the quick log"
            description="This preview does not save anything. It shows how an outcome and an R-multiple are derived from the numbers you enter."
          />
          <div className="mt-10 max-w-3xl">
            <QuickLogDemo />
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <SectionHeading
            eyebrow="Analytics"
            title="Results that separate skill, luck and discipline"
            description="Every figure below is computed from sample trades by the same calculation engine the live journal will use. The data is fictional."
          />
          <div className="mt-12">
            <DashboardPreview />
          </div>
        </Container>
      </Section>

      <Section tone="dark">
        <Container className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <h2 className="font-serif text-3xl text-ivory-50 sm:text-4xl">Start your journal today. It costs nothing.</h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-navy-100">
              Create a free account to start recording. Connect nothing and share nothing. Your records stay in your account.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col gap-3 sm:flex-row lg:flex-col">
            <ButtonLink href="/sign-up" variant="gold" size="lg">Create a free account</ButtonLink>
            <ButtonLink href="/learn" variant="onDark" size="lg">Read the Free Academy</ButtonLink>
          </div>
        </Container>
      </Section>

      <Section>
        <Container className="max-w-3xl">
          <h2 className="font-serif text-2xl text-navy-950">What the journal does not do</h2>
          <ul className="mt-5 space-y-3 leading-relaxed text-slate-700">
            <li>• It does not connect to your broker, and it will never ask for brokerage passwords.</li>
            <li>• It does not place, manage or suggest trades.</li>
            <li>• It does not diagnose psychology or make personal trading recommendations.</li>
            <li>• It does not show results that are not your own. The preview data is clearly labelled as fictional.</li>
          </ul>
        </Container>
      </Section>
    </>
  );
}
