import Link from "next/link";
import { PRIMARY_NAV, SECONDARY_NAV, SITE } from "@/lib/site-config";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/layout/container";
import { Logo } from "./logo";

/**
 * Header uses <details> for the mobile menu so it works without JavaScript and
 * remains keyboard accessible.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-ivory-300 bg-ivory-100/90 backdrop-blur supports-[backdrop-filter]:bg-ivory-100/80">
      <Container className="flex h-16 items-center justify-between gap-6">
        <Link href="/" className="shrink-0 rounded-sm" aria-label={`${SITE.name}, home`}>
          <Logo />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {PRIMARY_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-navy-900 hover:bg-ivory-200/70 hover:text-navy-950"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link href="/sign-in" className="rounded-md px-3 py-2 text-sm font-medium text-navy-900 hover:bg-ivory-200/70">
            Sign in
          </Link>
          <ButtonLink href="/sign-up" size="sm">
            Create free account
          </ButtonLink>
        </div>

        <details className="group relative lg:hidden">
          <summary className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-md text-navy-950 hover:bg-ivory-200/70 [&::-webkit-details-marker]:hidden">
            <span className="sr-only">Open menu</span>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="group-open:hidden">
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="hidden group-open:block">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </summary>
          <div className="fixed inset-x-0 top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-ivory-300 bg-ivory-50 shadow-lg">
            <Container className="flex flex-col gap-1 py-6">
              {PRIMARY_NAV.map((item) => (
                <Link key={item.href} href={item.href} className="rounded-md px-3 py-3 text-base font-medium text-navy-950 hover:bg-ivory-200/70">
                  {item.label}
                  {item.description && <span className="block text-sm font-normal text-slate-500">{item.description}</span>}
                </Link>
              ))}
              <div className="my-3 h-px bg-ivory-300" />
              {SECONDARY_NAV.map((item) => (
                <Link key={item.href} href={item.href} className="rounded-md px-3 py-2.5 text-sm text-slate-700 hover:bg-ivory-200/70">
                  {item.label}
                </Link>
              ))}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <ButtonLink href="/sign-in" variant="outline" className="w-full">Sign in</ButtonLink>
                <ButtonLink href="/sign-up" className="w-full">Sign up</ButtonLink>
              </div>
            </Container>
          </div>
        </details>
      </Container>
    </header>
  );
}
