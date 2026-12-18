import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { exportTradesCsv } from "@/lib/journal/transfer-service";
import { isUuid } from "@/lib/accounts/service";

export const runtime = "nodejs";

/** Downloads the owner's closed trades as CSV. A byte-order mark keeps accented names readable in spreadsheet apps. */
export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user || !user.emailVerified) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const account = req.nextUrl.searchParams.get("account") ?? undefined;
  const csv = await exportTradesCsv(await getDb(), user.userId, account && isUuid(account) ? account : undefined);
  return new Response("﻿" + csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="trade-journal.csv"',
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
