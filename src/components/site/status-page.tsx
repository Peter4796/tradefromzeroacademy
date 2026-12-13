import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "./breadcrumbs";
import { PageHero } from "./page-hero";
import { Container, Section } from "@/components/layout/container";

/**
 * Honest placeholder for routes that exist but whose content or back end is not
 * yet built. It states the status plainly instead of presenting unfinished work.
 */
export function StatusPage({
  title,
  description,
  path,
  breadcrumb,
  status,
  details,
}: {
  title: string;
  description: string;
  path: string;
  breadcrumb: string;
  status: string;
  details: string[];
}) {
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: breadcrumb, path }]} />
      <PageHero eyebrow="Status" title={title} description={description}>
        <Badge tone="caution">{status}</Badge>
      </PageHero>
      <Section>
        <Container className="max-w-3xl">
          <ul className="space-y-4 text-base leading-relaxed text-slate-700">
            {details.map((d) => (
              <li key={d} className="flex gap-3">
                <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />
                <span>{d}</span>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/learn" variant="outline">Visit the Free Academy</ButtonLink>
            <ButtonLink href="/journal">Explore the trading journal</ButtonLink>
          </div>
        </Container>
      </Section>
    </>
  );
}
