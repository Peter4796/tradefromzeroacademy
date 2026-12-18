/**
 * Strategies, with versioned rules. Editing a strategy's description creates a new version; trades keep the version
 * they were recorded under, so an old result is never silently re-attributed to a new rule.
 */
import { and, desc, eq, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/types";
import * as s from "@/db/schema";
import { isUuid } from "@/lib/accounts/service";

export type StrategyProblem = { ok: false; reason: "invalid_input" | "not_found" | "duplicate_name"; field?: string; message: string };

const MAX_NAME = 60;
const MAX_DESCRIPTION = 2000;

function clean(v: string | null | undefined, max: number, field: string, label: string, required: boolean): { value: string | null } | StrategyProblem {
  const t = (v ?? "").trim();
  if (t === "") return required ? { ok: false, reason: "invalid_input", field, message: `${label} is required.` } : { value: null };
  if (t.length > max) return { ok: false, reason: "invalid_input", field, message: `${label} must be ${max} characters or fewer.` };
  return { value: t };
}

export async function createStrategy(db: AppDatabase, userId: string, name: string, description: string | null) {
  const n = clean(name, MAX_NAME, "name", "Strategy name", true);
  if ("ok" in n) return n;
  const d = clean(description, MAX_DESCRIPTION, "description", "Description", false);
  if ("ok" in d) return d;
  try {
    return await db.transaction(async (tx) => {
      const [strategy] = await tx.insert(s.strategies).values({ userId, name: n.value as string }).returning();
      const [version] = await tx
        .insert(s.strategyVersions)
        .values({ strategyId: strategy.id, versionNumber: 1, description: d.value })
        .returning();
      return { ok: true as const, strategy, version };
    });
  } catch (err) {
    if (/strategies_user_name_unique|duplicate key/i.test(String(err) + String((err as { cause?: unknown })?.cause ?? ""))) {
      return { ok: false as const, reason: "duplicate_name" as const, field: "name", message: "You already have a strategy with this name." };
    }
    throw err;
  }
}

export interface StrategyView {
  id: string;
  name: string;
  archived: boolean;
  versionId: string;
  versionNumber: number;
  description: string | null;
  tradeCount: number;
}

export async function listStrategies(db: AppDatabase, userId: string): Promise<StrategyView[]> {
  const rows = await db
    .select({
      id: s.strategies.id,
      name: s.strategies.name,
      archivedAt: s.strategies.archivedAt,
      versionId: s.strategyVersions.id,
      versionNumber: s.strategyVersions.versionNumber,
      description: s.strategyVersions.description,
    })
    .from(s.strategies)
    .innerJoin(s.strategyVersions, eq(s.strategyVersions.strategyId, s.strategies.id))
    .where(
      and(
        eq(s.strategies.userId, userId),
        sql`${s.strategyVersions.versionNumber} = (select max(v2.version_number) from strategy_versions v2 where v2.strategy_id = ${s.strategies.id})`,
      ),
    )
    .orderBy(s.strategies.name);
  const counts = await db
    .select({ strategyId: s.strategyVersions.strategyId, n: sql<number>`count(${s.trades.id})::int` })
    .from(s.trades)
    .innerJoin(s.strategyVersions, eq(s.strategyVersions.id, s.trades.strategyVersionId))
    .where(eq(s.trades.userId, userId))
    .groupBy(s.strategyVersions.strategyId);
  const countBy = new Map(counts.map((c) => [c.strategyId, Number(c.n)]));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    archived: r.archivedAt !== null,
    versionId: r.versionId,
    versionNumber: r.versionNumber,
    description: r.description,
    tradeCount: countBy.get(r.id) ?? 0,
  }));
}

/** Saves a new version when the description changes. Unchanged text creates nothing. */
export async function updateStrategyRules(db: AppDatabase, userId: string, strategyId: string, description: string | null) {
  if (!isUuid(strategyId)) return { ok: false as const, reason: "not_found" as const, message: "Strategy not found." };
  const d = clean(description, MAX_DESCRIPTION, "description", "Description", false);
  if ("ok" in d) return d;
  return db.transaction(async (tx) => {
    const [owned] = await tx.select({ id: s.strategies.id }).from(s.strategies).where(and(eq(s.strategies.id, strategyId), eq(s.strategies.userId, userId))).limit(1);
    if (!owned) return { ok: false as const, reason: "not_found" as const, message: "Strategy not found." };
    const [latest] = await tx
      .select()
      .from(s.strategyVersions)
      .where(eq(s.strategyVersions.strategyId, strategyId))
      .orderBy(desc(s.strategyVersions.versionNumber))
      .limit(1);
    if ((latest.description ?? null) === d.value) return { ok: true as const, created: false, versionNumber: latest.versionNumber };
    const [next] = await tx
      .insert(s.strategyVersions)
      .values({ strategyId, versionNumber: latest.versionNumber + 1, description: d.value })
      .returning();
    return { ok: true as const, created: true, versionNumber: next.versionNumber };
  });
}

export async function setStrategyArchived(db: AppDatabase, userId: string, strategyId: string, archived: boolean) {
  if (!isUuid(strategyId)) return { ok: false as const, reason: "not_found" as const, message: "Strategy not found." };
  const [row] = await db
    .update(s.strategies)
    .set({ archivedAt: archived ? new Date() : null })
    .where(and(eq(s.strategies.id, strategyId), eq(s.strategies.userId, userId)))
    .returning({ id: s.strategies.id });
  if (!row) return { ok: false as const, reason: "not_found" as const, message: "Strategy not found." };
  return { ok: true as const };
}
