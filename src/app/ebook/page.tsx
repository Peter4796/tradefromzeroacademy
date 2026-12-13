import { buildMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site-config";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section, SectionHeading } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";

export const metadata = buildMetadata({
  title: "Trading E-book: USD 5 Digital Guide",
  description: "A concise digital trading guide for USD 5. Delivered as a secure download to your library.",
  path: "/ebook",
});

export default function EbookPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "E-book", path: "/ebook" }]} />
      <PageHero eyebrow="Digital e-book" title="The Trading E-book" description={`A focused digital guide for USD ${SITE.ebookPriceUsd}.`}>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="caution">Not yet on sale</Badge>
          <span className="text-sm text-slate-500">The title, cover and final text are being finalised.</span>
        </div>
      </PageHero>

      <Section>
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex aspect-[3/4] max-w-xs flex-col justify-between rounded-sm bg-navy-950 p-8 text-ivory-50">
              <span className="text-xs uppercase tracking-[0.2em] text-gold-500">Cover pending</span>
              <p className="font-serif text-2xl leading-tight">Title to be announced</p>
              <span className="num text-sm text-gold-500">USD {SITE.ebookPriceUsd}</span>
            </div>
            <p className="mt-4 max-w-xs text-xs text-slate-500">Placeholder artwork. It is not the final cover.</p>
          </div>
          <div className="lg:col-span-7">
            <SectionHeading eyebrow="What it is" title="A short guide to the core ideas" />
            <div className="prose-editorial mt-6 space-y-5">
              <p>
                The e-book condenses the foundations of the course into a single digital read. It is meant for people who want to understand
                how markets, leverage and risk interact before deciding whether to go further.
              </p>
              <p>
                The final table of contents and description will be published once the manuscript has been approved. Until then, this page
                does not describe content that has not been written.
              </p>
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="paper">
        <Container className="grid gap-12 lg:grid-cols-3">
          <div>
            <h2 className="font-serif text-xl text-navy-950">Learning outcomes</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">Confirmed when the manuscript is approved.</p>
          </div>
          <div>
            <h2 className="font-serif text-xl text-navy-950">Sample chapter</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">A free sample will be available before purchase, once it has been written and reviewed.</p>
          </div>
          <div>
            <h2 className="font-serif text-xl text-navy-950">Delivery</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">After purchase, the e-book appears in your library as a secure, time-limited download.</p>
          </div>
        </Container>
      </Section>

      <Section>
        <Container className="max-w-3xl">
          <div className="rounded-lg border border-ivory-300 bg-ivory-50 p-8">
            <p className="text-sm font-medium uppercase tracking-wider text-slate-500">Price</p>
            <p className="num mt-2 font-serif text-4xl text-navy-950">USD {SITE.ebookPriceUsd}</p>
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Checkout is not active. Purchasing opens once the approved file is in place and the payment workflow has been tested.
            </p>
            <div className="mt-6">
              <ButtonLink href="/learn" variant="outline">Read the free Academy first</ButtonLink>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
