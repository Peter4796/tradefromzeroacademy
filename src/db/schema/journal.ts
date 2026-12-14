import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, numeric, pgTable, text, timestamp, uniqueIndex, uuid, char } from "drizzle-orm/pg-core";
import { users } from "./identity";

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
    openedAt: timestamp("opened_at", { withTimezone: true }).notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    quantity: numeric("quantity", { precision: 20, scale: 8 }).notNull(),
    entryPrice: numeric("entry_price", { precision: 20, scale: 8 }).notNull(),
    exitPrice: numeric("exit_price", { precision: 20, scale: 8 }),
    /** Null means the initial risk is unknown. Unknown risk never produces an R-multiple. */
    initialRisk: money("initial_risk"),
    grossPnl: money("gross_pnl"),
    commission: money("commission").notNull().default("0"),
    fees: money("fees").notNull().default("0"),
    netPnl: money("net_pnl"),
    notes: text("notes"),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("trades_account_opened_idx").on(t.accountId, t.openedAt, t.id),
    index("trades_user_idx").on(t.userId),
    check("trades_direction_valid", sql`${t.direction} in ('long','short')`),
    check("trades_status_valid", sql`${t.status} in ('open','closed','cancelled')`),
    check("trades_quantity_positive", sql`${t.quantity} > 0`),
    check("trades_entry_positive", sql`${t.entryPrice} > 0`),
    check("trades_exit_positive", sql`${t.exitPrice} is null or ${t.exitPrice} > 0`),
    check("trades_risk_positive_when_known", sql`${t.initialRisk} is null or ${t.initialRisk} > 0`),
    check("trades_costs_nonneg", sql`${t.commission} >= 0 and ${t.fees} >= 0`),
    check("trades_close_after_open", sql`${t.closedAt} is null or ${t.closedAt} >= ${t.openedAt}`),
    // An open trade has no close. A closed trade has a close, an exit price and realised P&L.
    // A cancelled trade has no P&L.
    check(
      "trades_state_consistent",
      sql`(
        (${t.status} = 'open' and ${t.closedAt} is null and ${t.exitPrice} is null and ${t.netPnl} is null)
        or (${t.status} = 'closed' and ${t.closedAt} is not null and ${t.exitPrice} is not null and ${t.netPnl} is not null and ${t.grossPnl} is not null)
        or (${t.status} = 'cancelled' and ${t.closedAt} is null and ${t.netPnl} is null and ${t.grossPnl} is null)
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
    /** Private storage key. Files are never publicly addressable. Storage is implemented in P4. */
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("attachments_size_positive", sql`${t.byteSize} > 0`)],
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
