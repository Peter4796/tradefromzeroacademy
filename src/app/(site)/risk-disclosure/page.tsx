import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";

export const metadata = buildMetadata({
  title: "Risk Disclosure",
  description: "Financial risk disclosure for Trading From Zero Academy: leveraged trading, educational content and the limits of our material.",
  path: "/risk-disclosure",
});

export default function RiskDisclosurePage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Risk disclosure", path: "/risk-disclosure" }]} />
      <PageHero eyebrow="Important" title="Risk disclosure" description="Please read this before using any content, tool or product on this site.">
        <Badge tone="caution">Draft pending legal review</Badge>
      </PageHero>
      <Section>
        <Container className="prose-editorial max-w-3xl space-y-6 text-[1.02rem]">
          <p><strong className="text-navy-950">Trading is risky.</strong> Forex, CFDs, futures, indices and gold are often traded with leverage. Leverage magnifies both gains and losses, and losses can exceed your initial deposit depending on your broker and jurisdiction.</p>
          <p><strong className="text-navy-950">Most traders lose money.</strong> Markets are competitive. Past performance, backtests and sample trades do not predict future results.</p>
          <p><strong className="text-navy-950">This is education, not advice.</strong> Content on this site is general. It does not take into account your objectives, financial situation, experience or tolerance for loss. Nothing here is a recommendation to buy, sell or hold any instrument.</p>
          <p><strong className="text-navy-950">Calculators and simulations are illustrations.</strong> They show what a formula implies under stated assumptions. They are not forecasts, and real execution, spreads, slippage and costs can differ.</p>
          <p><strong className="text-navy-950">Journal figures are your own.</strong> Analytics in the trading journal reflect the records you enter. Incomplete or inaccurate records produce incomplete or inaccurate analytics.</p>
          <p><strong className="text-navy-950">Only risk what you can afford to lose.</strong> Consider seeking independent professional advice before making financial decisions.</p>
        </Container>
      </Section>
    </>
  );
}
