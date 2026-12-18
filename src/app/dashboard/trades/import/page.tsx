import Link from "next/link";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { listAccounts } from "@/lib/accounts/service";
import { Container } from "@/components/layout/container";
import { ImportForm } from "@/components/journal/import-form";

export const metadata = { title: "Import trades", robots: { index: false, follow: false } };

export default async function ImportPage() {
  const user = await currentUser();
  if (!user) return null;
  const accounts = (await listAccounts(await getDb(), user.userId))
    .filter((a) => a.status === "active")
    .map((a) => ({ id: a.id, name: a.name, currency: a.currency }));
  return (
    <Container className="py-10 sm:py-14">
      <Link href="/dashboard/trades" className="text-sm font-medium text-navy-950 underline underline-offset-4">Back to trade history</Link>
      <h1 className="mt-4 font-serif text-3xl text-navy-950 sm:text-4xl">Import trades from CSV</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
        This is a file import only. Nothing connects to your broker, and no orders are placed. You preview every row before anything is saved, and rows that already exist are skipped.
      </p>
      <div className="mt-8">
        {accounts.length === 0 ? (
          <p className="rounded-md border border-dashed border-ivory-300 bg-white p-4 text-sm text-slate-700">Add an active trading account before importing.</p>
        ) : (
          <ImportForm accounts={accounts} />
        )}
      </div>
    </Container>
  );
}
