/**
 * CSV export and import for the journal. Owner-only. Import is two steps, and both re-validate on the server:
 * planImport reads a file and writes nothing; commitImport re-reads the same text, and writes only valid rows that
 * are not duplicates, in one transaction.
 */
import { and, asc, eq } from "drizzle-orm";
import type { AppDatabase } from "@/db/types";
import * as s from "@/db/schema";
import { getOwnedAccount } from "@/lib/accounts/service";
import { isValidTimeZone } from "@/lib/finance/dates";
import { EXPORT_HEADER, IMPORT_FIELDS, parseCsv, toCsv, type ImportFieldKey } from "./csv";
import { validateTradeInput, type TradeFormInput, type NormalizedTrade } from "./trade-input";

export const MAX_IMPORT_BYTES = 1024 * 1024;
export const MAX_IMPORT_ROWS = 1000;

const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

export async function exportTradesCsv(db: AppDatabase, userId: string, accountId?: string): Promise<string> {
  const conditions = [eq(s.trades.userId, userId), eq(s.trades.status, "closed")];
  if (accountId) {
    const owned = await getOwnedAccount(db, userId, accountId);
    if (!owned) return toCsv([...EXPORT_HEADER], []);
    conditions.push(eq(s.trades.accountId, accountId));
  }
  const rows = await db
    .select({ trade: s.trades, accountName: s.tradingAccounts.name, strategyName: s.strategies.name })
    .from(s.trades)
    .innerJoin(s.tradingAccounts, eq(s.tradingAccounts.id, s.trades.accountId))
    .leftJoin(s.strategyVersions, eq(s.strategyVersions.id, s.trades.strategyVersionId))
    .leftJoin(s.strategies, eq(s.strategies.id, s.strategyVersions.strategyId))
    .where(and(...conditions))
    .orderBy(asc(s.trades.closedAt), asc(s.trades.id));
  const tagRows = await db.select({ tradeId: s.tradeTags.tradeId, tag: s.tradeTags.tag }).from(s.tradeTags).where(eq(s.tradeTags.userId, userId)).orderBy(asc(s.tradeTags.tag));
  const tagsBy = new Map<string, string[]>();
  for (const t of tagRows) tagsBy.set(t.tradeId, [...(tagsBy.get(t.tradeId) ?? []), t.tag]);

  const yesNo = (v: boolean | null) => (v === null ? "" : v ? "yes" : "no");
  return toCsv(
    [...EXPORT_HEADER],
    rows.map(({ trade: t, accountName, strategyName }) => [
      t.id,
      accountName,
      t.instrument,
      t.direction === "long" ? "buy" : "sell",
      t.openedAt ? t.openedAt.toISOString() : "",
      t.closedAt ? t.closedAt.toISOString() : "",
      t.quantity,
      t.entryPrice,
      t.exitPrice,
      t.stopPrice,
      t.takePrice,
      t.initialRisk,
      t.grossPnl,
      t.commission,
      t.swap,
      t.fees,
      t.netPnl,
      t.netSource,
      t.timeframe,
      t.session,
      strategyName,
      t.emotionalState,
      yesNo(t.planFollowed),
      (tagsBy.get(t.id) ?? []).join("; "),
      t.mistakes,
      t.lessons,
      t.notes,
    ]),
  );
}

export interface ImportParams {
  text: string;
  fileName: string;
  accountId: string;
  timezone: string;
  mapping: Partial<Record<ImportFieldKey, number>>;
}

export type PreviewRow =
  | { line: number; status: "valid"; summary: { instrument: string; side: string; closedAt: string; netPnl: string }; normalized: NormalizedTrade }
  /** exact: matches a trade already in the journal. suspected: identical to an earlier row in this file. Neither is saved unless the user chooses. */
  | { line: number; status: "duplicate"; kind: "exact" | "suspected"; reason: string; summary: { instrument: string; side: string; closedAt: string; netPnl: string }; normalized: NormalizedTrade }
  | { line: number; status: "error"; errors: string[] };

export type ImportPlan =
  | { ok: false; message: string }
  | { ok: true; rows: PreviewRow[]; counts: { valid: number; duplicate: number; exact: number; suspected: number; error: number }; ambiguousRows: number };

function cellOf(cells: string[], mapping: ImportParams["mapping"], key: ImportFieldKey): string | undefined {
  const i = mapping[key];
  return i === undefined ? undefined : cells[i];
}

/** Turns one mapped CSV row into the same input the quick log uses. */
function rowToInput(cells: string[], mapping: ImportParams["mapping"], p: ImportParams): TradeFormInput {
  const raw = (k: ImportFieldKey) => cellOf(cells, mapping, k)?.trim();
  const closed = raw("closedAt") ?? "";
  const isIso = ISO_WITH_OFFSET.test(closed);
  const notes = raw("notes");
  return {
    accountId: p.accountId,
    instrument: raw("instrument"),
    side: raw("side"),
    closedAtIso: isIso ? closed : undefined,
    closedLocal: isIso ? undefined : closed.replace(" ", "T"),
    timezone: p.timezone,
    netPnl: raw("netPnl"),
    grossPnl: raw("grossPnl"),
    commission: raw("commission"),
    swap: raw("swap"),
    otherCosts: raw("otherCosts"),
    entryPrice: raw("entryPrice"),
    exitPrice: raw("exitPrice"),
    quantity: raw("quantity"),
    stopPrice: raw("stopPrice"),
    takePrice: raw("takePrice"),
    plannedRisk: raw("plannedRisk"),
    timeframe: raw("timeframe"),
    session: raw("session")?.toLowerCase().replace(/\s+/g, "_"),
    notes: notes,
  };
}

/** Reads and validates a file. Writes nothing. */
export async function planImport(db: AppDatabase, userId: string, p: ImportParams): Promise<ImportPlan> {
  if (new TextEncoder().encode(p.text).length > MAX_IMPORT_BYTES) return { ok: false, message: "The file is larger than 1 MB. Split it and import in parts." };
  if (!isValidTimeZone(p.timezone)) return { ok: false, message: "Choose a valid timezone for local times." };
  const owned = await getOwnedAccount(db, userId, p.accountId);
  if (!owned) return { ok: false, message: "Choose one of your trading accounts." };

  const missing = IMPORT_FIELDS.filter((f) => f.required && p.mapping[f.key] === undefined).map((f) => f.label);
  if (missing.length > 0) return { ok: false, message: `Map a column to: ${missing.join(", ")}.` };

  const { rows } = parseCsv(p.text);
  const dataRows = rows.slice(1);
  if (dataRows.length === 0) return { ok: false, message: "The file has no data rows under its header." };
  if (dataRows.length > MAX_IMPORT_ROWS) return { ok: false, message: `Import up to ${MAX_IMPORT_ROWS} rows at a time.` };

  // Existing trades in this account, for duplicate detection.
  const existing = await db
    .select({ instrument: s.trades.instrument, direction: s.trades.direction, closedAt: s.trades.closedAt, netPnl: s.trades.netPnl })
    .from(s.trades)
    .where(and(eq(s.trades.userId, userId), eq(s.trades.accountId, p.accountId), eq(s.trades.status, "closed")));
  // Value: where the first matching trade came from, and whether it was already in the journal.
  const seen = new Map<string, { kind: "exact" | "suspected"; reason: string }>();
  for (const e of existing) seen.set(dupKey(e.instrument, e.direction, e.closedAt, e.netPnl), { kind: "exact", reason: "already in your journal" });

  let valid = 0;
  let duplicate = 0;
  let exact = 0;
  let suspected = 0;
  let error = 0;
  let ambiguousRows = 0;
  const out: PreviewRow[] = dataRows.map((cells, i) => {
    const line = i + 2;
    const checked = validateTradeInput(rowToInput(cells, p.mapping, p));
    const summary = {
      instrument: cellOf(cells, p.mapping, "instrument") ?? "",
      side: cellOf(cells, p.mapping, "side") ?? "",
      closedAt: cellOf(cells, p.mapping, "closedAt") ?? "",
      netPnl: cellOf(cells, p.mapping, "netPnl") ?? "",
    };
    if (!checked.ok) {
      error++;
      return { line, status: "error", errors: Object.values(checked.errors) };
    }
    const v = checked.value;
    if (v.ambiguousTime) ambiguousRows++;
    const key = dupKey(v.instrument, v.direction, v.closedAt, v.netPnl);
    const match = seen.get(key);
    if (match) {
      duplicate++;
      if (match.kind === "exact") exact++;
      else suspected++;
      return { line, status: "duplicate", kind: match.kind, reason: match.reason, summary, normalized: v };
    }
    seen.set(key, { kind: "suspected", reason: `same as row ${line} of this file` });
    valid++;
    return { line, status: "valid", summary, normalized: v };
  });

  return { ok: true, rows: out, counts: { valid, duplicate, exact, suspected, error }, ambiguousRows };
}

function dupKey(instrument: string, direction: string, closedAt: Date | string | null, netPnl: string | null): string {
  const t = closedAt instanceof Date ? closedAt.getTime() : new Date(closedAt ?? 0).getTime();
  const dir = direction === "long" || direction === "buy" ? "long" : "short";
  return [instrument.toUpperCase(), dir, t, Number(netPnl ?? 0).toFixed(4)].join("|");
}

/**
 * Saves the valid rows, plus any duplicate rows whose line numbers the user chose to keep. Re-plans from the text, so the
 * preview is never trusted: a line is only saved if it is currently classified as valid or as a duplicate. Error rows are never saved.
 */
export async function commitImport(db: AppDatabase, userId: string, p: ImportParams, keepLines: number[] = []) {
  const plan = await planImport(db, userId, p);
  if (!plan.ok) return plan;
  const keep = new Set(keepLines);
  const toInsert = plan.rows.filter(
    (r): r is Extract<PreviewRow, { status: "valid" | "duplicate" }> => r.status === "valid" || (r.status === "duplicate" && keep.has(r.line)),
  );
  const kept = toInsert.filter((r) => r.status === "duplicate").length;
  const inserted = await db.transaction(async (tx) => {
    let n = 0;
    for (const r of toInsert) {
      const v = r.normalized;
      await tx
        .insert(s.trades)
        .values({
          userId,
          accountId: v.accountId,
          instrument: v.instrument,
          direction: v.direction,
          status: "closed",
          openedAt: v.openedAt,
          closedAt: v.closedAt,
          quantity: v.quantity,
          entryPrice: v.entryPrice,
          exitPrice: v.exitPrice,
          stopPrice: v.stopPrice,
          takePrice: v.takePrice,
          initialRisk: v.initialRisk,
          grossPnl: v.grossPnl,
          commission: v.commission,
          swap: v.swap,
          fees: v.fees,
          netPnl: v.netPnl,
          netSource: v.netSource,
          session: v.session,
          timeframe: v.timeframe,
          notes: v.notes,
          mistakes: v.mistakes,
          lessons: v.lessons,
          planFollowed: v.planFollowed,
        })
        .returning({ id: s.trades.id });
      n++;
    }
    await tx.insert(s.importRecords).values({ userId, source: "csv", fileName: p.fileName.slice(0, 120), status: "completed", rowCount: n });
    return n;
  });
  return {
    ok: true as const,
    inserted,
    keptDuplicates: kept,
    skippedDuplicates: plan.counts.duplicate - kept,
    errors: plan.counts.error,
    ambiguousRows: plan.ambiguousRows,
  };
}

