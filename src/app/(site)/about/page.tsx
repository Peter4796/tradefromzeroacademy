import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section } from "@/components/layout/container";

export const metadata = buildMetadata({
  title: "About Trading From Zero Academy",
  description: "Why Trading From Zero Academy exists, how we approach trading education and what we will not do.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "About", path: "/about" }]} />
      <PageHero eyebrow="About" title="Trading education for people who want to understand, not be sold to" />
      <Section>
        <Container className="prose-editorial max-w-3xl space-y-6">
          <p>
            Trading From Zero Academy exists to demystify financial trading. We teach how markets, instruments and orders actually work,
            how to measure risk and evidence honestly, and how to keep a record that shows you what is really happening.
          </p>
          <h2 className="pt-4 font-serif text-2xl text-navy-950">What we will not do</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li>Sell trading signals or recommend specific trades.</li>
            <li>Manage anyone’s trading account, or ask for brokerage credentials.</li>
            <li>Guarantee profits, or promise financial freedom.</li>
            <li>Earn money from broker referral incentives.</li>
            <li>Publish fake testimonials, invented track records or fabricated credentials.</li>
          </ul>
          <h2 className="pt-4 font-serif text-2xl text-navy-950">How we label claims</h2>
          <p>
            Every article will distinguish established market mechanics, empirical evidence, trading conventions, hypotheses and personal
            opinion. Where something is uncertain, we will say so.
          </p>
        </Container>
      </Section>
    </>
  );
}
