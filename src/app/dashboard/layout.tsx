import Link from "next/link";
import { requireVerifiedUser } from "@/lib/auth/session-cookie";
import { databaseConfigured, ACCOUNTS_UNAVAILABLE_MESSAGE } from "@/lib/db-status";
import { signOutAction } from "@/app/actions/auth";
import { Container } from "@/components/layout/container";
import { WORKSPACE_NAV } from "@/components/workspace/nav";
import { Logo } from "@/components/site/logo";
import { BrowserZoneCookie } from "@/components/workspace/browser-zone-cookie";

/**
 * Authenticated workspace. Access is checked on the server for every request. The client is never trusted to decide
 * who may see a page: an unauthenticated or unverified request is redirected before any workspace data is read.
 */
export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!databaseConfigured()) {
    return (
      <Container className="max-w-xl py-16">
        <h1 className="font-serif text-3xl text-navy-950">Accounts are not open yet</h1>
        <p className="mt-4 text-base leading-relaxed text-slate-700">{ACCOUNTS_UNAVAILABLE_MESSAGE}</p>
        <p className="mt-6 text-sm"><Link href="/learn" className="font-medium text-navy-950 underline underline-offset-4">Go to the Academy</Link></p>
      </Container>
    );
  }
  const user = await requireVerifiedUser();
  return (
    <div className="bg-ivory-100">
      <div className="border-b border-ivory-300 bg-ivory-50">
        <Container className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/" className="inline-flex min-h-11 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700">
              <Logo />
            </Link>
            <p className="text-sm text-slate-700">
              Workspace. Signed in as <span className="font-medium text-navy-950">{user.email}</span>
            </p>
          </div>
          <form action={signOutAction}>
            <button type="submit" className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-navy-950 underline underline-offset-4">Sign out</button>
          </form>
        </Container>
        <nav aria-label="Workspace" className="border-t border-ivory-300">
          <Container className="flex gap-1 py-2 overflow-x-auto md:flex-wrap md:overflow-visible md:gap-x-1 md:gap-y-1">
            {WORKSPACE_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-ivory-200 hover:text-navy-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700"
              >
                {item.label}
                {item.available ? null : <span className="ml-1.5 text-xs text-slate-500">(later phase)</span>}
              </Link>
            ))}
          </Container>
        </nav>
      </div>
      <BrowserZoneCookie />
      <main id="main" className="min-h-[60dvh]">{children}</main>
    </div>
  );
}
