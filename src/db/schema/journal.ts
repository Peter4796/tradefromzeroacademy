import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, numeric, pgTable, text, timestamp, uniqueIndex, uuid, char } from "drizzle-orm/pg-core";
import { users } from "./identity";
export { SESSIONS, EMOTIONAL_STATES };

/**
 * Money is stored as NUMERIC with fixed scale. Values are read as strings and handled with decimal.js.
 * Nothing in this schema uses a binary floating-point type for money.
 */
const money = (name: string) => numeric(name, { precision: 20, scale: 4 });

export const tradingAccounts = pgTable(
  "trading_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: text("type").notNull(),
    currency: char("currency", { length: 3 }).notNull(),
    startingBalance: money("starting_balance").notNull(),
    brokerName: text("broker_name"),
    openedOn: date("opened_on").notNull(),
    status: text("status").notNull().default("active"),
    defaultInstrument: text("default_instrument"),
    defaultRiskPercent: numeric("default_risk_percent", { precision: 6, scale: 3 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("trading_accounts_user_name_unique").on(t.userId, t.name),
    index("trading_accounts_user_idx").on(t.userId),
    check("accounts_type_valid", sql`${t.type} in ('live','demo','prop_firm','backtest')`),
    check("accounts_status_valid", sql`${t.status} in ('active','archived')`),
    check("accounts_currency_format", sql`${t.currency} ~ '^[A-Z]{3}$'`),
    check("accounts_starting_balance_nonneg", sql`${t.startingBalance} >= 0`),
    check("accounts_risk_range", sql`${t.defaultRiskPercent} is null or (${t.defaultRiskPercent} > 0 and ${t.defaultRiskPercent} <= 100)`),
  ],
);

/** Deposits and withdrawals. These are never trading profit. */
export const accountTransactions = pgTable(
  "account_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    accountId: uuid("account_id").notNull().references(() => tradingAccounts.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    amount: money("amount").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("account_tx_account_time_idx").on(t.accountId, t.occurredAt, t.id),
    check("account_tx_kind_valid", sql`${t.kind} in ('deposit','withdrawal')`),
    check("account_tx_amount_positive", sql`${t.amount} > 0`),
  ],
);

export const strategies = pgTable(
  "strategies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("strategies_user_name_unique").on(t.userId, t.name)],
);

export const strategyVersions = pgTable(
  "strategy_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    strategyId: uuid("strategy_id").notNull().references(() => strategies.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("strategy_versions_number_unique").on(t.strategyId, t.versionNumber),
    check("strategy_version_positive", sql`${t.versionNumber} >= 1`),
  ],
);

export const strategyChecklistItems = pgTable(
  "strategy_checklist_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    strategyVersionId: uuid("strategy_version_id").notNull().references(() => strategyVersions.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
  },
  (t) => [uniqueIndex("checklist_position_unique").on(t.strategyVersionId, t.position)],
);

import { EMOTIONAL_STATES, SESSIONS } from "@/lib/journal/vocab";

const sessionList = SESSIONS.map((x) => `'${x}'`).join(",");
const emotionList = EMOTIONAL_STATES.map((x) => `'${x}'`).join(",");

export const trades = pgTable(
  "trades",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    accountId: uuid("account_id").notNull().references(() => tradingAccounts.id, { onDelete: "cascade" }),
    strategyVersionId: uuid("strategy_version_id").references(() => strategyVersions.id, { onDelete: "set null" }),
    instrument: text("instrument").notNull(),
    direction: text("direction").notNull(),
    status: text("status").notNull(),
    /** Optional. Null means the entry time was not recorded. */
    openedAt: timestamp("opened_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    /** Optional position size. Null means not recorded. */
    quantity: numeric("quantity", { precision: 20, scale: 8 }),
    entryPrice: numeric("entry_price", { precision: 20, scale: 8 }),
    exitPrice: numeric("exit_price", { precision: 20, scale: 8 }),
    stopPrice: numeric("stop_price", { precision: 20, scale: 8 }),
    takePrice: numeric("take_price", { precision: 20, scale: 8 }),
    /** Planned monetary risk. Null means unknown. Unknown risk never produces an R-multiple. */
    initialRisk: money("initial_risk"),
    grossPnl: money("gross_pnl"),
    commission: money("commission"),
    /** Signed: a swap can be a credit. */
    swap: money("swap"),
    /** Other costs. Non-negative. */
    fees: money("fees"),
    /** Net realised P&L in account currency. This is the value used for every result. */
    netPnl: money("net_pnl"),
    /** 'entered' when the user typed net P&L; 'computed' when net was calculated from gross and costs. */
    netSource: text("net_source"),
    session: text("session"),
    timeframe: text("timeframe"),
    emotionalState: text("emotional_state"),
    /** True, false or null (not assessed). */
    planFollowed: boolean("plan_followed"),
    fomo: boolean("fomo"),
    revengeTrading: boolean("revenge_trading"),
    overtrading: boolean("overtrading"),
    prematureExit: boolean("premature_exit"),
    movedStop: boolean("moved_stop"),
    riskViolation: boolean("risk_violation"),
    notes: text("notes"),
    mistakes: text("mistakes"),
    lessons: text("lessons"),
    /** Per-form idempotency key. A repeated submission with the same key creates nothing new. */
    clientRequestId: text("client_request_id"),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("trades_account_closed_idx").on(t.accountId, t.closedAt, t.id),
    index("trades_user_idx").on(t.userId),
    uniqueIndex("trades_user_request_unique").on(t.userId, t.clientRequestId).where(sql`${t.clientRequestId} is not null`),
    check("trades_direction_valid", sql`${t.direction} in ('long','short')`),
    check("trades_status_valid", sql`${t.status} in ('open','closed','cancelled')`),
    check("trades_net_source_valid", sql`${t.netSource} is null or ${t.netSource} in ('entered','computed')`),
    check("trades_session_valid", sql`${t.session} is null or ${t.session} in (${sql.raw(sessionList)})`),
    check("trades_emotion_valid", sql`${t.emotionalState} is null or ${t.emotionalState} in (${sql.raw(emotionList)})`),
    check("trades_timeframe_length", sql`${t.timeframe} is null or char_length(${t.timeframe}) between 1 and 20`),
    check("trades_quantity_positive", sql`${t.quantity} is null or ${t.quantity} > 0`),
    check("trades_entry_positive", sql`${t.entryPrice} is null or ${t.entryPrice} > 0`),
    check("trades_exit_positive", sql`${t.exitPrice} is null or ${t.exitPrice} > 0`),
    check("trades_stop_positive", sql`${t.stopPrice} is null or ${t.stopPrice} > 0`),
    check("trades_take_positive", sql`${t.takePrice} is null or ${t.takePrice} > 0`),
    check("trades_risk_positive_when_known", sql`${t.initialRisk} is null or ${t.initialRisk} > 0`),
    check("trades_costs_nonneg", sql`(${t.commission} is null or ${t.commission} >= 0) and (${t.fees} is null or ${t.fees} >= 0)`),
    check("trades_close_after_open", sql`${t.closedAt} is null or ${t.openedAt} is null or ${t.closedAt} >= ${t.openedAt}`),
    // An open trade has no close and no result. A closed trade has a close time and a net result.
    // A cancelled trade has no result.
    check(
      "trades_state_consistent",
      sql`(
        (${t.status} = 'open' and ${t.closedAt} is null and ${t.netPnl} is null and ${t.netSource} is null)
        or (${t.status} = 'closed' and ${t.closedAt} is not null and ${t.netPnl} is not null and ${t.netSource} is not null)
        or (${t.status} = 'cancelled' and ${t.closedAt} is null and ${t.netPnl} is null)
      )`,
    ),
  ],
);

export const tradeChecklistResponses = pgTable(
  "trade_checklist_responses",
  {
    tradeId: uuid("trade_id").notNull().references(() => trades.id, { onDelete: "cascade" }),
    checklistItemId: uuid("checklist_item_id").notNull().references(() => strategyChecklistItems.id, { onDelete: "cascade" }),
    checked: boolean("checked").notNull(),
    answeredAt: timestamp("answered_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("trade_checklist_unique").on(t.tradeId, t.checklistItemId)],
);

export const tradeTags = pgTable(
  "trade_tags",
  {
    tradeId: uuid("trade_id").notNull().references(() => trades.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
  },
  (t) => [uniqueIndex("trade_tags_unique").on(t.tradeId, t.tag), index("trade_tags_user_idx").on(t.userId, t.tag)],
);

export const tradeReflections = pgTable("trade_reflections", {
  tradeId: uuid("trade_id").primaryKey().references(() => trades.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tradeAttachments = pgTable(
  "trade_attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tradeId: uuid("trade_id").notNull().references(() => trades.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    /** Private storage key. Files are never publicly addressable. */
    storageKey: text("storage_key").notNull(),
    kind: text("kind").notNull().default("other"),
    /** Display text only. Never used to build a path or choose a type. */
    displayName: text("display_name"),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("attachments_trade_idx").on(t.tradeId),
    check("attachments_size_positive", sql`${t.byteSize} > 0 and ${t.byteSize} <= 5242880`),
    check("attachments_kind_valid", sql`${t.kind} in ('before','after','other')`),
    check("attachments_mime_valid", sql`${t.mimeType} in ('image/png','image/jpeg','image/webp')`),
  ],
);

/** Optional daily reflection. One per user per calendar day in the user's display timezone. */
export const dailyReflections = pgTable(
  "daily_reflections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    body: text("body").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("daily_reflections_unique").on(t.userId, t.day),
    check("daily_reflection_length", sql`char_length(${t.body}) between 1 and 4000`),
  ],
);

export const weeklyReviews = pgTable(
  "weekly_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    weekStart: date("week_start").notNull(),
    body: text("body").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("weekly_reviews_unique").on(t.userId, t.weekStart)],
);

export const monthlyReviews = pgTable(
  "monthly_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    monthStart: date("month_start").notNull(),
    body: text("body").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("monthly_reviews_unique").on(t.userId, t.monthStart)],
);

export const importRecords = pgTable("import_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  source: text("source").notNull(),
  fileName: text("file_name").notNull(),
  status: text("status").notNull(),
  rowCount: integer("row_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
