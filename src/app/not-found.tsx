import { ButtonLink } from "@/components/ui/button";
import { Container, Section } from "@/components/layout/container";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

/** Unknown routes sit outside the (site) group, so this page supplies the public header and footer itself. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <NotFoundContent />
      </main>
      <SiteFooter />
    </>
  );
}

function NotFoundContent() {
  return (
    <Section>
      <Container className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Error 404</p>
        <h1 className="mt-3 font-serif text-4xl text-navy-950">This page is not here.</h1>
        <p className="mt-4 text-lg leading-relaxed text-slate-500">It may have moved, or the link may be wrong. The Free Academy and the journal are good places to start.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/">Go to the homepage</ButtonLink>
          <ButtonLink href="/learn" variant="outline">Browse the Free Academy</ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
