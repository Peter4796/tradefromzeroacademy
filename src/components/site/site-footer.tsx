import Link from "next/link";
import { PRIMARY_NAV, SECONDARY_NAV, SITE } from "@/lib/site-config";
import { Container } from "@/components/layout/container";
import { Logo } from "./logo";

const LEGAL = [
  { label: "Risk disclosure", href: "/risk-disclosure" },
  { label: "Privacy policy", href: "/privacy" },
  { label: "Terms of service", href: "/terms" },
  { label: "Contact", href: "/contact" },
];

export function SiteFooter() {
  return (
    <footer className="bg-navy-950 text-navy-100">
      <Container className="grid gap-12 py-16 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo inverse />
          <p className="mt-6 max-w-sm font-serif text-lg italic text-ivory-100">{SITE.tagline}</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-navy-300">
            Educational content only. Nothing on this site is personal financial advice, a trading signal or a promise of
            profit. Trading carries a substantial risk of loss.
          </p>
        </div>

        <nav aria-label="Products" className="md:col-span-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-500">Products</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {PRIMARY_NAV.map((item) => (
              <li key={item.href}>
                <Link className="hover:text-gold-500" href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Learn and explore" className="md:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-500">Explore</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {SECONDARY_NAV.map((item) => (
              <li key={item.href}>
                <Link className="hover:text-gold-500" href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-500">Legal and contact</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {LEGAL.map((item) => (
              <li key={item.href}>
                <Link className="hover:text-gold-500" href={item.href}>{item.label}</Link>
              </li>
            ))}
            <li>
              <a className="break-all hover:text-gold-500" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
            </li>
          </ul>
        </div>
      </Container>
      <div className="border-t border-navy-800">
        <Container className="flex flex-col gap-2 py-6 text-xs text-navy-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</p>
          <p>Educational resource. Not investment advice.</p>
        </Container>
      </div>
    </footer>
  );
}
