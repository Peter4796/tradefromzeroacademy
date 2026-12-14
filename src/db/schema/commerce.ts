import { sql } from "drizzle-orm";
import { boolean, check, index, numeric, pgTable, text, timestamp, uniqueIndex, uuid, char } from "drizzle-orm/pg-core";
import { users } from "./identity";

/**
 * Prices are NUMERIC. A null price means "not yet decided" (the premium course price is open), and the product
 * cannot be purchased while the price is null or the product is inactive. Purchasing is not active in P3.
 */
export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  kind: text("kind").notNull(),
  price: numeric("price", { precision: 12, scale: 2 }),
  currency: char("currency", { length: 3 }).notNull().default("USD"),
  active: boolean("active").notNull().default(false),
}, (t) => [
  uniqueIndex("products_slug_unique").on(t.slug),
  check("products_kind_valid", sql`${t.kind} in ('ebook','course')`),
  check("products_price_nonneg", sql`${t.price} is null or ${t.price} >= 0`),
  check("products_currency_format", sql`${t.currency} ~ '^[A-Z]{3}$'`),
]);

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "restrict" }),
  status: text("status").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  currency: char("currency", { length: 3 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("orders_user_idx").on(t.userId),
  check("orders_status_valid", sql`${t.status} in ('pending','paid','refunded','cancelled')`),
  check("orders_amount_nonneg", sql`${t.amount} >= 0`),
]);

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "restrict" }),
  provider: text("provider").notNull(),
  providerReference: text("provider_reference").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("payments_provider_reference_unique").on(t.provider, t.providerReference),
  check("payments_status_valid", sql`${t.status} in ('pending','succeeded','failed','refunded')`),
]);

export const entitlements = pgTable("entitlements", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "restrict" }),
  grantedAt: timestamp("granted_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, (t) => [uniqueIndex("entitlements_unique").on(t.userId, t.productId)]);

export const downloadRecords = pgTable("download_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "restrict" }),
  downloadedAt: timestamp("downloaded_at", { withTimezone: true }).notNull().defaultNow(),
});
