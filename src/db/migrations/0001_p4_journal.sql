CREATE TABLE "daily_reflections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	"body" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "daily_reflection_length" CHECK (char_length("daily_reflections"."body") between 1 and 4000)
);
--> statement-breakpoint
ALTER TABLE "trade_attachments" DROP CONSTRAINT "attachments_size_positive";--> statement-breakpoint
ALTER TABLE "trades" DROP CONSTRAINT "trades_quantity_positive";--> statement-breakpoint
ALTER TABLE "trades" DROP CONSTRAINT "trades_entry_positive";--> statement-breakpoint
ALTER TABLE "trades" DROP CONSTRAINT "trades_costs_nonneg";--> statement-breakpoint
ALTER TABLE "trades" DROP CONSTRAINT "trades_close_after_open";--> statement-breakpoint
ALTER TABLE "trades" DROP CONSTRAINT "trades_state_consistent";--> statement-breakpoint
DROP INDEX "trades_account_opened_idx";--> statement-breakpoint
ALTER TABLE "trades" ALTER COLUMN "opened_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "trades" ALTER COLUMN "quantity" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "trades" ALTER COLUMN "entry_price" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "trades" ALTER COLUMN "commission" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "trades" ALTER COLUMN "commission" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "trades" ALTER COLUMN "fees" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "trades" ALTER COLUMN "fees" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "timezone_manual" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "trade_attachments" ADD COLUMN "kind" text DEFAULT 'other' NOT NULL;--> statement-breakpoint
ALTER TABLE "trade_attachments" ADD COLUMN "display_name" text;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "stop_price" numeric(20, 8);--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "take_price" numeric(20, 8);--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "swap" numeric(20, 4);--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "net_source" text;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "session" text;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "timeframe" text;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "emotional_state" text;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "plan_followed" boolean;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "fomo" boolean;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "revenge_trading" boolean;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "overtrading" boolean;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "premature_exit" boolean;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "moved_stop" boolean;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "risk_violation" boolean;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "mistakes" text;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "lessons" text;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "client_request_id" text;--> statement-breakpoint
ALTER TABLE "daily_reflections" ADD CONSTRAINT "daily_reflections_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "daily_reflections_unique" ON "daily_reflections" USING btree ("user_id","day");--> statement-breakpoint
CREATE INDEX "attachments_trade_idx" ON "trade_attachments" USING btree ("trade_id");--> statement-breakpoint
CREATE INDEX "trades_account_closed_idx" ON "trades" USING btree ("account_id","closed_at","id");--> statement-breakpoint
CREATE UNIQUE INDEX "trades_user_request_unique" ON "trades" USING btree ("user_id","client_request_id") WHERE "trades"."client_request_id" is not null;--> statement-breakpoint
ALTER TABLE "trade_attachments" ADD CONSTRAINT "attachments_kind_valid" CHECK ("trade_attachments"."kind" in ('before','after','other'));--> statement-breakpoint
ALTER TABLE "trade_attachments" ADD CONSTRAINT "attachments_mime_valid" CHECK ("trade_attachments"."mime_type" in ('image/png','image/jpeg','image/webp'));--> statement-breakpoint
ALTER TABLE "trade_attachments" ADD CONSTRAINT "attachments_size_positive" CHECK ("trade_attachments"."byte_size" > 0 and "trade_attachments"."byte_size" <= 5242880);--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_net_source_valid" CHECK ("trades"."net_source" is null or "trades"."net_source" in ('entered','computed'));--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_session_valid" CHECK ("trades"."session" is null or "trades"."session" in ('asia','london','new_york','london_new_york_overlap','other'));--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_emotion_valid" CHECK ("trades"."emotional_state" is null or "trades"."emotional_state" in ('calm','confident','anxious','frustrated','excited','bored','other'));--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_timeframe_length" CHECK ("trades"."timeframe" is null or char_length("trades"."timeframe") between 1 and 20);--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_stop_positive" CHECK ("trades"."stop_price" is null or "trades"."stop_price" > 0);--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_take_positive" CHECK ("trades"."take_price" is null or "trades"."take_price" > 0);--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_quantity_positive" CHECK ("trades"."quantity" is null or "trades"."quantity" > 0);--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_entry_positive" CHECK ("trades"."entry_price" is null or "trades"."entry_price" > 0);--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_costs_nonneg" CHECK (("trades"."commission" is null or "trades"."commission" >= 0) and ("trades"."fees" is null or "trades"."fees" >= 0));--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_close_after_open" CHECK ("trades"."closed_at" is null or "trades"."opened_at" is null or "trades"."closed_at" >= "trades"."opened_at");--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_state_consistent" CHECK ((
        ("trades"."status" = 'open' and "trades"."closed_at" is null and "trades"."net_pnl" is null and "trades"."net_source" is null)
        or ("trades"."status" = 'closed' and "trades"."closed_at" is not null and "trades"."net_pnl" is not null and "trades"."net_source" is not null)
        or ("trades"."status" = 'cancelled' and "trades"."closed_at" is null and "trades"."net_pnl" is null)
      ));