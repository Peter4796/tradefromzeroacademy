import Link from "next/link";
import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { Container } from "@/components/layout/container";
import { TradeForm } from "@/components/journal/trade-form";
import { createTradeAction } from "@/app/actions/journal";
import { journalContext } from "@/lib/journal/page-context";
import { TZ_COOKIE } from "@/lib/journal/timezone";

export const metadata = { title: "Quick log", robots: { index: false, follow: false } };

export default async function JournalPage() {
  const user = await currentUser();
  if (!user) return null;
  const ctx = await journalContext(await getDb(), user.userId, (await cookies()).get(TZ_COOKIE)?.value);

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Quick log</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
        Record a closed trade with five fields. Add details only when they help you. Your account and instrument stay filled in for the next trade.
      </p>

      {ctx.activeAccounts.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-ivory-300 bg-white p-6">
          <h2 className="font-serif text-xl text-navy-950">Add a trading account first</h2>
          <p className="mt-2 text-sm text-slate-700">Each trade belongs to one account in its own currency.</p>
          <Link href="/dashboard/accounts" className="mt-4 inline-block font-medium text-navy-950 underline underline-offset-4">Go to trading accounts</Link>
        </div>
      ) : (
        <section aria-labelledby="log-title" className="mt-8 max-w-3xl rounded-lg border border-ivory-300 bg-white p-6">
          <h2 id="log-title" className="sr-only">New trade</h2>
          <TradeForm
            mode="create"
            action={createTradeAction}
            accounts={ctx.activeAccounts}
            strategies={ctx.strategies}
            suggestions={ctx.suggestions}
            timezone={ctx.timezone}
            initial={{ accountId: ctx.preferredAccountId ?? ctx.activeAccounts[0].id }}
          />
        </section>
      )}
    </Container>
  );
}
