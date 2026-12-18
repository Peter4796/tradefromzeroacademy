import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { getPreferences, isUuid } from "@/lib/accounts/service";
import { commitImport, planImport, MAX_IMPORT_BYTES } from "@/lib/journal/transfer-service";
import { resolveTimezone, TZ_COOKIE } from "@/lib/journal/timezone";
import { IMPORT_FIELDS, type ImportFieldKey } from "@/lib/journal/csv";
import { isSameOrigin } from "@/lib/journal/request-guard";
import { cookies } from "next/headers";

export const runtime = "nodejs";
const PRIVATE = { "Cache-Control": "private, no-store, max-age=0", "X-Content-Type-Options": "nosniff" };

/**
 * CSV import. mode=preview validates and writes nothing. mode=commit re-reads the same file, re-validates, and writes
 * the valid rows plus any duplicate rows the user chose to keep (`keep`, a JSON list of line numbers). Error rows are
 * never written. The client never supplies the owner.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Request refused." }, { status: 403, headers: PRIVATE });
  const user = await currentUser();
  if (!user || !user.emailVerified) return NextResponse.json({ error: "Sign in with a confirmed email address." }, { status: 401, headers: PRIVATE });

  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_IMPORT_BYTES + 64 * 1024) return NextResponse.json({ error: "The file is larger than 1 MB." }, { status: 413, headers: PRIVATE });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a CSV file." }, { status: 400, headers: PRIVATE });
  if (file.size > MAX_IMPORT_BYTES) return NextResponse.json({ error: "The file is larger than 1 MB." }, { status: 413, headers: PRIVATE });

  const accountId = String(form?.get("accountId") ?? "");
  if (!isUuid(accountId)) return NextResponse.json({ error: "Choose one of your trading accounts." }, { status: 400, headers: PRIVATE });

  let mapping: Partial<Record<ImportFieldKey, number>>;
  try {
    const raw = JSON.parse(String(form?.get("mapping") ?? "{}")) as Record<string, unknown>;
    const allowed = new Set(IMPORT_FIELDS.map((f) => f.key as string));
    mapping = {};
    for (const [k, v] of Object.entries(raw)) {
      if (!allowed.has(k)) continue;
      if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 100) mapping[k as ImportFieldKey] = v;
    }
  } catch {
    return NextResponse.json({ error: "The column mapping could not be read." }, { status: 400, headers: PRIVATE });
  }

  const db = await getDb();
  const prefs = (await getPreferences(db, user.userId)).prefs;
  const timezone = resolveTimezone({ timezone: prefs.timezone, timezoneManual: prefs.timezoneManual }, (await cookies()).get(TZ_COOKIE)?.value);
  const params = { text: await file.text(), fileName: file.name, accountId, timezone, mapping };

  if (form?.get("mode") === "commit") {
    let keep: number[] = [];
    try {
      const raw = JSON.parse(String(form?.get("keep") ?? "[]")) as unknown;
      if (Array.isArray(raw)) keep = raw.filter((n): n is number => Number.isInteger(n) && n >= 2 && n < 1_000_000).slice(0, 1000);
    } catch {
      return NextResponse.json({ error: "The choice of duplicate rows could not be read." }, { status: 400, headers: PRIVATE });
    }
    const result = await commitImport(db, user.userId, params, keep);
    if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400, headers: PRIVATE });
    return NextResponse.json(result, { headers: PRIVATE });
  }
  const plan = await planImport(db, user.userId, params);
  if (!plan.ok) return NextResponse.json({ error: plan.message }, { status: 400, headers: PRIVATE });
  // The preview returns summaries only, never the normalised values.
  return NextResponse.json({ counts: plan.counts, ambiguousRows: plan.ambiguousRows, rows: plan.rows.slice(0, 200).map((r) => ({ line: r.line, status: r.status, ...("summary" in r ? { summary: r.summary } : {}), ...("kind" in r ? { kind: r.kind } : {}), ...("reason" in r ? { reason: r.reason } : {}), ...("errors" in r ? { errors: r.errors } : {}) })) }, { headers: PRIVATE });
}
