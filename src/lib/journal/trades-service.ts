/**
 * Trade storage: create, read, edit, delete, list. Every function takes the authenticated user's id from the
 * caller's server session. A trade owned by someone else is reported as not_found, the same as a missing trade.
 *
 * Duplicate submissions: a create with a clientRequestId that already exists returns the existing trade and creates
 * nothing. The database enforces this with a unique index, so simultaneous submissions cannot both succeed.
 * Edits are guarded by the version the editor loaded: a stale edit is refused, not silently overwritten.
 */
import { and, asc, desc, eq, gte, inArray, isNotNull, lt, sql, type SQL } from "drizzle-orm";
import type { AppDatabase } from "@/db/types";
import * as s from "@/db/schema";
import { getOwnedAccount, isUuid, updatePreferences } from "@/lib/accounts/service";
import { validateTradeInput, type NormalizedTrade, type TradeFormInput } from "./trade-input";
import type { JournalTrade } from "./stats";
import type { FlagKey } from "./trade-input";
import { BEHAVIOUR_FLAGS } from "./trade-input";

export type TradeProblem =
  | { ok: false; reason: "invalid_input"; errors: Record<string, string>; message: string }
  | { ok: false; reason: "not_found"; message: string }
  | { ok: false; reason: "stale"; message: string };

const NOT_FOUND = { ok: false as const, reason: "not_found" as const, message: "Trade not found." };

/** Resolves a strategy to its latest version, when the strategy belongs to the user. */
async function latestStrategyVersion(db: AppDatabase, userId: string, strategyId: string): Promise<string | null> {
  if (!isUuid(strategyId)) return null;
  const [row] = await db
    .select({ versionId: s.strategyVersions.id })
    .from(s.strategyVersions)
    .innerJoin(s.strategies, eq(s.strategies.id, s.strategyVersions.strategyId))
    .where(and(eq(s.strategies.id, strategyId), eq(s.strategies.userId, userId), sql`${s.strategies.archivedAt} is null`))
    .orderBy(desc(s.strategyVersions.versionNumber))
    .limit(1);
  return row?.versionId ?? null;
}

function rowValues(userId: string, v: NormalizedTrade, strategyVersionId: string | null) {
  return {
    userId,
    accountId: v.accountId,
    strategyVersionId,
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
    emotionalState: v.emotionalState,
    planFollowed: v.planFollowed,
    fomo: v.flags.fomo,
    revengeTrading: v.flags.revengeTrading,
    overtrading: v.flags.overtrading,
    prematureExit: v.flags.prematureExit,
    movedStop: v.flags.movedStop,
    riskViolation: v.flags.riskViolation,
    notes: v.notes,
    mistakes: v.mistakes,
    lessons: v.lessons,
    clientRequestId: v.clientRequestId,
  };
}

export type CreateResult =
  | { ok: true; trade: typeof s.trades.$inferSelect; duplicate: boolean; ambiguousTime: boolean }
  | TradeProblem;

export async function createTrade(db: AppDatabase, userId: string, raw: TradeFormInput): Promise<CreateResult> {
  const checked = validateTradeInput(raw);
  if (!checked.ok) return { ok: false, reason: "invalid_input", errors: checked.errors, message: "Check the highlighted fields." };
  const v = checked.value;

  const owned = await getOwnedAccount(db, userId, v.accountId);
  if (!owned) return { ok: false, reason: "invalid_input", errors: { accountId: "Choose one of your trading accounts." }, message: "Choose one of your trading accounts." };

  let strategyVersionId: string | null = null;
  if (v.strategyId) {
    strategyVersionId = await latestStrategyVersion(db, userId, v.strategyId);
    if (!strategyVersionId) return { ok: false, reason: "invalid_input", errors: { strategyId: "That strategy is not available." }, message: "Choose a strategy from the list." };
  }

  const result = await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(s.trades)
      .values(rowValues(userId, v, strategyVersionId))
      .onConflictDoNothing({
        target: [s.trades.userId, s.trades.clientRequestId],
        where: sql`${s.trades.clientRequestId} is not null`,
      })
      .returning();
    if (inserted.length === 0) {
      // A previous submission with the same key already saved this trade.
      const [existing] = await tx
        .select()
        .from(s.trades)
        .where(and(eq(s.trades.userId, userId), eq(s.trades.clientRequestId, v.clientRequestId ?? "")))
        .limit(1);
      return { trade: existing, duplicate: true };
    }
    const trade = inserted[0];
    if (v.tags.length > 0) {
      await tx.insert(s.tradeTags).values(v.tags.map((tag) => ({ tradeId: trade.id, userId, tag })));
    }
    return { trade, duplicate: false };
  });

  // Remember the account for the next entry (visible and editable; never the P&L or prices).
  await updatePreferences(db, userId, { preferredAccountId: v.accountId });
  return { ok: true, trade: result.trade, duplicate: result.duplicate, ambiguousTime: v.ambiguousTime };
}

export type UpdateResult = { ok: true; trade: typeof s.trades.$inferSelect; ambiguousTime: boolean } | TradeProblem;

export async function updateTrade(db: AppDatabase, userId: string, tradeId: string, raw: TradeFormInput): Promise<UpdateResult> {
  if (!isUuid(tradeId)) return NOT_FOUND;
  const [current] = await db.select({ id: s.trades.id, version: s.trades.version }).from(s.trades).where(and(eq(s.trades.id, tradeId), eq(s.trades.userId, userId))).limit(1);
  if (!current) return NOT_FOUND;

  const checked = validateTradeInput({ ...raw, clientRequestId: undefined });
  if (!checked.ok) return { ok: false, reason: "invalid_input", errors: checked.errors, message: "Check the highlighted fields." };
  const v = checked.value;
  const owned = await getOwnedAccount(db, userId, v.accountId);
  if (!owned) return { ok: false, reason: "invalid_input", errors: { accountId: "Choose one of your trading accounts." }, message: "Choose one of your trading accounts." };
  let strategyVersionId: string | null = null;
  if (v.strategyId) {
    strategyVersionId = await latestStrategyVersion(db, userId, v.strategyId);
    if (!strategyVersionId) return { ok: false, reason: "invalid_input", errors: { strategyId: "That strategy is not available." }, message: "Choose a strategy from the list." };
  }

  const expected = Number(raw.version);
  if (!Number.isInteger(expected) || expected < 1) {
    return { ok: false, reason: "invalid_input", errors: {}, message: "The form is out of date. Reload the trade and try again." };
  }

  const values = { ...rowValues(userId, v, strategyVersionId), clientRequestId: undefined, version: sql`${s.trades.version} + 1`, updatedAt: new Date() };
  const trade = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(s.trades)
      .set(values)
      .where(and(eq(s.trades.id, tradeId), eq(s.trades.userId, userId), eq(s.trades.version, expected)))
      .returning();
    if (!row) return null;
    await tx.delete(s.tradeTags).where(and(eq(s.tradeTags.tradeId, tradeId), eq(s.tradeTags.userId, userId)));
    if (v.tags.length > 0) await tx.insert(s.tradeTags).values(v.tags.map((tag) => ({ tradeId, userId, tag })));
    return row;
  });
  if (!trade) {
    return { ok: false, reason: "stale", message: "This trade was changed in another window. Reload it to see the latest values before saving." };
  }
  return { ok: true, trade, ambiguousTime: v.ambiguousTime };
}

export async function deleteTrade(db: AppDatabase, userId: string, tradeId: string): Promise<{ ok: true; storageKeys: string[] } | TradeProblem> {
  if (!isUuid(tradeId)) return NOT_FOUND;
  const [trade] = await db.select({ id: s.trades.id }).from(s.trades).where(and(eq(s.trades.id, tradeId), eq(s.trades.userId, userId))).limit(1);
  if (!trade) return NOT_FOUND;
  // Attachment rows cascade with the trade. Their files are returned so the caller can remove them.
  const files = await db.select({ key: s.tradeAttachments.storageKey }).from(s.tradeAttachments).where(eq(s.tradeAttachments.tradeId, tradeId));
  await db.delete(s.trades).where(and(eq(s.trades.id, tradeId), eq(s.trades.userId, userId)));
  return { ok: true, storageKeys: files.map((f) => f.key) };
}

export interface TradeView {
  trade: typeof s.trades.$inferSelect;
  accountName: string;
  accountCurrency: string;
  strategyId: string | null;
  strategyName: string | null;
  tags: string[];
}

export async function getOwnedTrade(db: AppDatabase, userId: string, tradeId: string): Promise<TradeView | null> {
  if (!isUuid(tradeId)) return null;
  const [row] = await db
    .select({
      trade: s.trades,
      accountName: s.tradingAccounts.name,
      accountCurrency: s.tradingAccounts.currency,
      strategyId: s.strategies.id,
      strategyName: s.strategies.name,
    })
    .from(s.trades)
    .innerJoin(s.tradingAccounts, eq(s.tradingAccounts.id, s.trades.accountId))
    .leftJoin(s.strategyVersions, eq(s.strategyVersions.id, s.trades.strategyVersionId))
    .leftJoin(s.strategies, eq(s.strategies.id, s.strategyVersions.strategyId))
    .where(and(eq(s.trades.id, tradeId), eq(s.trades.userId, userId)))
    .limit(1);
  if (!row) return null;
  const tags = await db.select({ tag: s.tradeTags.tag }).from(s.tradeTags).where(and(eq(s.tradeTags.tradeId, tradeId), eq(s.tradeTags.userId, userId))).orderBy(asc(s.tradeTags.tag));
  return { ...row, tags: tags.map((t) => t.tag) };
}

export type Outcome = "win" | "loss" | "breakeven";

export interface TradeFilters {
  accountId?: string;
  instrument?: string;
  direction?: "long" | "short";
  outcome?: Outcome;
  /** Inclusive lower bound on closed time, in UTC. */
  from?: Date;
  /** Exclusive upper bound on closed time, in UTC. */
  to?: Date;
  strategyId?: string;
  session?: string;
  tag?: string;
  planFollowed?: "yes" | "no" | "not_assessed";
}

export type SortKey = "closed_desc" | "closed_asc" | "net_desc" | "net_asc" | "instrument_asc";
const SORTS: Record<SortKey, SQL[]> = {
  closed_desc: [desc(s.trades.closedAt), desc(s.trades.id)],
  closed_asc: [asc(s.trades.closedAt), asc(s.trades.id)],
  net_desc: [desc(s.trades.netPnl), desc(s.trades.id)],
  net_asc: [asc(s.trades.netPnl), asc(s.trades.id)],
  instrument_asc: [asc(s.trades.instrument), desc(s.trades.closedAt)],
};
export const PAGE_SIZE = 50;

function filterConditions(userId: string, f: TradeFilters): SQL[] {
  const c: SQL[] = [eq(s.trades.userId, userId), eq(s.trades.status, "closed")];
  if (f.accountId && isUuid(f.accountId)) c.push(eq(s.trades.accountId, f.accountId));
  if (f.instrument) c.push(eq(s.trades.instrument, f.instrument.toUpperCase()));
  if (f.direction) c.push(eq(s.trades.direction, f.direction));
  if (f.outcome === "win") c.push(sql`${s.trades.netPnl} > 0`);
  if (f.outcome === "loss") c.push(sql`${s.trades.netPnl} < 0`);
  if (f.outcome === "breakeven") c.push(sql`${s.trades.netPnl} = 0`);
  if (f.from) c.push(gte(s.trades.closedAt, f.from));
  if (f.to) c.push(lt(s.trades.closedAt, f.to));
  if (f.session) c.push(eq(s.trades.session, f.session));
  if (f.strategyId && isUuid(f.strategyId)) {
    c.push(sql`${s.trades.strategyVersionId} in (select v.id from strategy_versions v join strategies st on st.id = v.strategy_id where st.id = ${f.strategyId} and st.user_id = ${userId})`);
  }
  if (f.tag) c.push(sql`exists (select 1 from trade_tags t where t.trade_id = ${s.trades.id} and t.user_id = ${userId} and t.tag = ${f.tag.toLowerCase()})`);
  if (f.planFollowed === "yes") c.push(eq(s.trades.planFollowed, true));
  if (f.planFollowed === "no") c.push(eq(s.trades.planFollowed, false));
  if (f.planFollowed === "not_assessed") c.push(sql`${s.trades.planFollowed} is null`);
  return c;
}

export async function listTrades(db: AppDatabase, userId: string, filters: TradeFilters, sort: SortKey, page: number) {
  const where = and(...filterConditions(userId, filters));
  const offset = Math.max(0, page - 1) * PAGE_SIZE;
  const rows = await db
    .select({
      trade: s.trades,
      accountName: s.tradingAccounts.name,
      accountCurrency: s.tradingAccounts.currency,
      strategyName: s.strategies.name,
    })
    .from(s.trades)
    .innerJoin(s.tradingAccounts, eq(s.tradingAccounts.id, s.trades.accountId))
    .leftJoin(s.strategyVersions, eq(s.strategyVersions.id, s.trades.strategyVersionId))
    .leftJoin(s.strategies, eq(s.strategies.id, s.strategyVersions.strategyId))
    .where(where)
    .orderBy(...SORTS[sort])
    .limit(PAGE_SIZE)
    .offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(s.trades).where(where);
  const ids = rows.map((r) => r.trade.id);
  const tagRows = ids.length
    ? await db.select({ tradeId: s.tradeTags.tradeId, tag: s.tradeTags.tag }).from(s.tradeTags).where(and(eq(s.tradeTags.userId, userId), inArray(s.tradeTags.tradeId, ids)))
    : [];
  const tagsBy = new Map<string, string[]>();
  for (const t of tagRows) tagsBy.set(t.tradeId, [...(tagsBy.get(t.tradeId) ?? []), t.tag]);
  return { total: Number(count), rows: rows.map((r) => ({ ...r, tags: tagsBy.get(r.trade.id) ?? [] })) };
}

/** Every closed trade for one account, in closing order. Used for analytics; the caller decides the period. */
export async function closedTradesForAccount(db: AppDatabase, userId: string, accountId: string, range?: { from?: Date; to?: Date }): Promise<JournalTrade[]> {
  if (!isUuid(accountId)) return [];
  const rows = await db
    .select({
      trade: s.trades,
      strategyName: s.strategies.name,
    })
    .from(s.trades)
    .leftJoin(s.strategyVersions, eq(s.strategyVersions.id, s.trades.strategyVersionId))
    .leftJoin(s.strategies, eq(s.strategies.id, s.strategyVersions.strategyId))
    .where(
      and(
        eq(s.trades.userId, userId),
        eq(s.trades.accountId, accountId),
        eq(s.trades.status, "closed"),
        isNotNull(s.trades.closedAt),
        ...(range?.from ? [gte(s.trades.closedAt, range.from)] : []),
        ...(range?.to ? [lt(s.trades.closedAt, range.to)] : []),
      ),
    )
    .orderBy(asc(s.trades.closedAt), asc(s.trades.id));
  return rows.map((r) => ({
    id: r.trade.id,
    instrument: r.trade.instrument,
    direction: r.trade.direction as "long" | "short",
    closedAt: r.trade.closedAt as Date,
    netPnl: r.trade.netPnl as string,
    initialRisk: r.trade.initialRisk,
    session: r.trade.session,
    strategyName: r.strategyName,
    planFollowed: r.trade.planFollowed,
    emotionalState: r.trade.emotionalState,
    flags: Object.fromEntries(BEHAVIOUR_FLAGS.map((f) => [f.key, r.trade[flagColumn(f.key)] ?? null])) as Record<FlagKey, boolean | null>,
  }));
}

/** Maps a flag key to its column. The keys are the column names, so no translation is needed. */
function flagColumn(key: FlagKey): FlagKey {
  return key;
}

/** Most recently used instruments first, for the quick log's suggestions. */
export async function recentInstruments(db: AppDatabase, userId: string, limit = 8): Promise<string[]> {
  const rows = await db
    .select({ instrument: s.trades.instrument, last: sql<Date>`max(${s.trades.closedAt})` })
    .from(s.trades)
    .where(and(eq(s.trades.userId, userId), eq(s.trades.status, "closed")))
    .groupBy(s.trades.instrument)
    .orderBy(sql`max(${s.trades.closedAt}) desc`)
    .limit(limit);
  return rows.map((r) => r.instrument);
}
