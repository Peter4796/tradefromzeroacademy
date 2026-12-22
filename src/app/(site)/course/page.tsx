import { buildMetadata } from "@/lib/seo";
import { COURSE_MODULES } from "@/content/course";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section, SectionHeading } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = buildMetadata({
  title: "Complete Trading Course: Beginner to Advanced",
  description:
    "A structured, twelve-module trading course covering market foundations, risk management, market microstructure, strategy validation and psychology.",
  path: "/course",
});

export default function CoursePage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Complete Course", path: "/course" }]} />
      <PageHero
        eyebrow="Complete Trading Course"
        title="A structured programme from market foundations to independent judgement"
        description="Twelve modules, built in sequence. Each lesson has prerequisites, practical exercises, quizzes and a progress record, so you can see what you have covered and what remains."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="caution">Not yet on sale</Badge>
          <span className="text-sm text-slate-500">Not yet available. Price to be announced; there is no enrolment or checkout on this site yet.</span>
        </div>
      </PageHero>

      <Section>
        <Container>
          <SectionHeading
            eyebrow="Curriculum"
            title="Twelve modules"
            description="Provisional curriculum. Module content will be published as it is written and reviewed."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {COURSE_MODULES.map((m) => (
              <Card key={m.slug}>
                <CardHeader>
                  <p className="num text-sm text-gold-700">Module {String(m.number).padStart(2, "0")}</p>
                  <CardTitle>{m.title}</CardTitle>
                  <CardDescription>{m.summary}</CardDescription>
                </CardHeader>
                <CardContent />
              </Card>
            ))}
          </div>
        </Container>
      </Section>

      <Section tone="paper">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="What you get" title="Built for practice, not passive viewing" />
          </div>
          <ul className="lg:col-span-7 grid gap-5 sm:grid-cols-2">
            {[
              ["Written lessons", "Clear explanations with diagrams and sources."],
              ["Video lessons", "Supported by the platform, added as content is produced."],
              ["Quizzes", "Check understanding before moving to the next module."],
              ["Exercises", "Practical work such as sizing a position or reviewing a trade."],
              ["Simulations", "Interactive models of order books and losing streaks."],
              ["Progress", "Completion records and continue-learning on your dashboard."],
            ].map(([t, d]) => (
              <li key={t} className="border-t border-ivory-300 pt-4">
                <p className="font-medium text-navy-950">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{d}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section>
        <Container className="max-w-3xl">
          <h2 className="font-serif text-2xl text-navy-950">Before you enrol</h2>
          <p className="mt-4 leading-relaxed text-slate-700">
            The course does not promise profits or a particular income. It is designed to build understanding of risk, probability and
            market mechanics, and it will say plainly what the evidence does and does not support. Please read the{" "}
            <a href="/risk-disclosure" className="font-medium underline underline-offset-4">risk disclosure</a> first.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/learn" variant="outline">Read free material first</ButtonLink>
            <ButtonLink href="/journal">Explore the trading journal</ButtonLink>
          </div>
        </Container>
      </Section>
    </>
  );
}
