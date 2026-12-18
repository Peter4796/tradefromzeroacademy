/**
 * Trade entry rules. Pure: no database, no framework. Used by the quick log, the detail editor and the CSV import,
 * so every entry path follows the same rules.
 *
 * Net P&L rule (docs/P4_JOURNAL_DESIGN.md): net P&L is authoritative. If the user enters it, it is stored as entered
 * and no cost is subtracted from it. If it is empty and gross P&L is entered, net = gross - commission - swap - other
 * costs, and the result is marked "computed". Costs are never subtracted twice.
 */
import Decimal from "decimal.js";
import { isValidTimeZone } from "@/lib/finance/dates";
import { zonedLocalToUtc } from "./time";
import { EMOTIONAL_STATES, SESSIONS } from "./vocab";

export const SESSION_LABELS: Record<(typeof SESSIONS)[number], string> = {
  asia: "Asia",
  london: "London",
  new_york: "New York",
  london_new_york_overlap: "London and New York overlap",
  other: "Other",
};

export const EMOTION_LABELS: Record<(typeof EMOTIONAL_STATES)[number], string> = {
  calm: "Calm",
  confident: "Confident",
  anxious: "Anxious",
  frustrated: "Frustrated",
  excited: "Excited",
  bored: "Bored",
  other: "Other",
};

/** Behavioural flags. Each is tri-state: yes, no, or not recorded (null). */
export const BEHAVIOUR_FLAGS = [
  { key: "fomo", label: "Fear of missing out (FOMO)" },
  { key: "revengeTrading", label: "Revenge trading after a loss" },
  { key: "overtrading", label: "Overtrading" },
  { key: "prematureExit", label: "Premature exit" },
  { key: "movedStop", label: "Moved the stop-loss" },
  { key: "riskViolation", label: "Risk rule broken" },
] as const;
export type FlagKey = (typeof BEHAVIOUR_FLAGS)[number]["key"];

/** Raw values as they arrive from a form or a CSV cell. Every field is optional except the four required ones. */
export interface TradeFormInput {
  accountId?: string;
  instrument?: string;
  side?: string;
  /** Local wall-clock time, "YYYY-MM-DDTHH:mm". Interpreted in `timezone`. */
  closedLocal?: string;
  /** Instant with offset (used by CSV import and the API). Takes precedence over closedLocal when both are given. */
  closedAtIso?: string;
  timezone?: string;
  netPnl?: string;
  grossPnl?: string;
  commission?: string;
  swap?: string;
  otherCosts?: string;
  entryPrice?: string;
  exitPrice?: string;
  quantity?: string;
  stopPrice?: string;
  takePrice?: string;
  plannedRisk?: string;
  openedLocal?: string;
  session?: string;
  strategyId?: string;
  timeframe?: string;
  emotionalState?: string;
  /** "yes", "no" or "" (not assessed). */
  planFollowed?: string;
  flags?: Partial<Record<FlagKey, string>>;
  mistakes?: string;
  lessons?: string;
  notes?: string;
  tags?: string;
  clientRequestId?: string;
  /** Version the editor loaded. Required for updates. */
  version?: string;
}

export interface NormalizedTrade {
  accountId: string;
  instrument: string;
  direction: "long" | "short";
  closedAt: Date;
  openedAt: Date | null;
  netPnl: string;
  netSource: "entered" | "computed";
  grossPnl: string | null;
  commission: string | null;
  swap: string | null;
  fees: string | null;
  entryPrice: string | null;
  exitPrice: string | null;
  quantity: string | null;
  stopPrice: string | null;
  takePrice: string | null;
  initialRisk: string | null;
  session: string | null;
  strategyId: string | null;
  timeframe: string | null;
  emotionalState: string | null;
  planFollowed: boolean | null;
  flags: Record<FlagKey, boolean | null>;
  mistakes: string | null;
  lessons: string | null;
  notes: string | null;
  tags: string[];
  clientRequestId: string | null;
  /** True when a local time occurred twice and the earlier instant was used. Shown to the user. */
  ambiguousTime: boolean;
}

export type Errors = Record<string, string>;
export type ValidationResult = { ok: true; value: NormalizedTrade } | { ok: false; errors: Errors };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONEY_SIGNED = /^-?\d{1,15}(\.\d{1,4})?$/;
const MONEY_POSITIVE = /^\d{1,15}(\.\d{1,4})?$/;
const PRICE = /^\d{1,12}(\.\d{1,8})?$/;
const SYMBOL = /^[A-Z0-9._\/-]{1,20}$/;
const TAG = /^[a-z0-9][a-z0-9 -]{0,22}[a-z0-9]$|^[a-z0-9]$/;
export const MAX_TAGS = 10;
export const MAX_TEXT = 1000;

const clean = (v: string | undefined) => (v ?? "").trim();

function money(raw: string, field: string, errors: Errors, opts: { signed: boolean; required?: boolean; label: string }): string | null {
  const t = raw.trim();
  if (t === "") {
    if (opts.required) errors[field] = `${opts.label} is required.`;
    return null;
  }
  const pattern = opts.signed ? MONEY_SIGNED : MONEY_POSITIVE;
  if (!pattern.test(t)) {
    errors[field] = opts.signed
      ? `${opts.label} must be a number with up to four decimal places, such as -125.50.`
      : `${opts.label} must be a positive number with up to four decimal places.`;
    return null;
  }
  return new Decimal(t).toFixed(4);
}

function price(raw: string, field: string, errors: Errors, label: string): string | null {
  const t = raw.trim();
  if (t === "") return null;
  if (!PRICE.test(t) || new Decimal(t).lte(0)) {
    errors[field] = `${label} must be a positive number with up to eight decimal places.`;
    return null;
  }
  return new Decimal(t).toFixed(8);
}

function text(raw: string | undefined, field: string, errors: Errors, label: string, max = MAX_TEXT): string | null {
  const t = clean(raw);
  if (t === "") return null;
  if (t.length > max) {
    errors[field] = `${label} must be ${max} characters or fewer.`;
    return null;
  }
  return t;
}

export function parseTags(raw: string | undefined): { tags: string[]; error?: string } {
  const parts = (raw ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase().replace(/\s+/g, " "))
    .filter(Boolean);
  const unique = [...new Set(parts)];
  if (unique.length > MAX_TAGS) return { tags: [], error: `Use ${MAX_TAGS} tags or fewer.` };
  const bad = unique.find((t) => !TAG.test(t));
  if (bad) return { tags: [], error: `Tag "${bad}" must use letters, digits, spaces or hyphens (up to 24 characters).` };
  return { tags: unique };
}

export function parseFlag(raw: string | undefined): boolean | null {
  if (raw === "yes") return true;
  if (raw === "no") return false;
  return null;
}

/**
 * The net P&L rule. Returns the stored net and its source, or an error. Exported for direct testing.
 */
export function resolveNet(input: { net: string | null; gross: string | null; commission: string | null; swap: string | null; fees: string | null }):
  | { ok: true; net: string; source: "entered" | "computed" }
  | { ok: false; message: string } {
  if (input.net !== null) return { ok: true, net: input.net, source: "entered" };
  if (input.gross === null) return { ok: false, message: "Enter the net profit or loss. If you only know the gross figure, enter that and the costs instead." };
  const costs = new Decimal(input.commission ?? 0).plus(input.fees ?? 0);
  const net = new Decimal(input.gross).plus(input.swap ?? 0).minus(costs);
  return { ok: true, net: net.toFixed(4), source: "computed" };
}

export function validateTradeInput(raw: TradeFormInput): ValidationResult {
  const errors: Errors = {};

  const accountId = clean(raw.accountId);
  if (!UUID.test(accountId)) errors.accountId = "Choose a trading account.";

  const instrument = clean(raw.instrument).toUpperCase();
  if (!SYMBOL.test(instrument)) errors.instrument = "Enter an instrument symbol: letters, digits and . _ / - (up to 20).";

  const side = clean(raw.side).toLowerCase();
  let direction: "long" | "short" | null = null;
  if (side === "buy" || side === "long") direction = "long";
  else if (side === "sell" || side === "short") direction = "short";
  else errors.side = "Choose buy or sell.";

  const timezone = clean(raw.timezone) || "UTC";
  if (!isValidTimeZone(timezone)) errors.timezone = "Choose a valid timezone.";

  let closedAt: Date | null = null;
  let ambiguousTime = false;
  if (clean(raw.closedAtIso)) {
    const d = new Date(clean(raw.closedAtIso));
    if (Number.isNaN(d.getTime())) errors.closedLocal = "The closing time is not a valid date and time.";
    else closedAt = d;
  } else if (clean(raw.closedLocal)) {
    const r = zonedLocalToUtc(clean(raw.closedLocal), timezone);
    if ("error" in r) {
      errors.closedLocal = r.error === "nonexistent"
        ? "That local time does not exist in this timezone because clocks moved forward. Choose another time."
        : "Enter a valid date and time for the close.";
    } else {
      closedAt = r.utc;
      ambiguousTime = r.ambiguous;
    }
  } else {
    errors.closedLocal = "Enter when the trade closed.";
  }

  let openedAt: Date | null = null;
  if (clean(raw.openedLocal)) {
    const r = zonedLocalToUtc(clean(raw.openedLocal), timezone);
    if ("error" in r) errors.openedLocal = "Enter a valid date and time for the open, or leave it empty.";
    else openedAt = r.utc;
  }
  if (openedAt && closedAt && openedAt.getTime() > closedAt.getTime()) {
    errors.openedLocal = "The open must be before the close.";
  }

  const netPnl = money(clean(raw.netPnl), "netPnl", errors, { signed: true, label: "Net profit or loss" });
  const grossPnl = money(clean(raw.grossPnl), "grossPnl", errors, { signed: true, label: "Gross profit or loss" });
  const commission = money(clean(raw.commission), "commission", errors, { signed: false, label: "Commission" });
  const swap = money(clean(raw.swap), "swap", errors, { signed: true, label: "Swap" });
  const fees = money(clean(raw.otherCosts), "otherCosts", errors, { signed: false, label: "Other costs" });
  const plannedRisk = money(clean(raw.plannedRisk), "plannedRisk", errors, { signed: false, label: "Planned risk" });
  if (plannedRisk !== null && new Decimal(plannedRisk).lte(0)) errors.plannedRisk = "Planned risk must be greater than zero, or left empty.";

  const quantity = (() => {
    const t = clean(raw.quantity);
    if (t === "") return null;
    if (!PRICE.test(t) || new Decimal(t).lte(0)) {
      errors.quantity = "Position size must be a positive number.";
      return null;
    }
    return new Decimal(t).toFixed(8);
  })();

  const entryPrice = price(clean(raw.entryPrice), "entryPrice", errors, "Entry price");
  const exitPrice = price(clean(raw.exitPrice), "exitPrice", errors, "Exit price");
  const stopPrice = price(clean(raw.stopPrice), "stopPrice", errors, "Stop-loss price");
  const takePrice = price(clean(raw.takePrice), "takePrice", errors, "Take-profit price");

  const planRaw = clean(raw.planFollowed);
  if (planRaw !== "" && planRaw !== "yes" && planRaw !== "no") errors.planFollowed = "Choose yes, no, or leave it blank.";

  const session = clean(raw.session);
  if (session !== "" && !(SESSIONS as readonly string[]).includes(session)) errors.session = "Choose a session from the list.";

  const emotion = clean(raw.emotionalState);
  if (emotion !== "" && !(EMOTIONAL_STATES as readonly string[]).includes(emotion)) errors.emotionalState = "Choose an emotional state from the list.";

  const strategyId = clean(raw.strategyId);
  if (strategyId !== "" && !UUID.test(strategyId)) errors.strategyId = "Choose a strategy from the list.";

  const timeframe = text(raw.timeframe, "timeframe", errors, "Timeframe", 20);
  const mistakes = text(raw.mistakes, "mistakes", errors, "Mistakes");
  const lessons = text(raw.lessons, "lessons", errors, "Lessons");
  const notes = text(raw.notes, "notes", errors, "Notes");

  const tagResult = parseTags(raw.tags);
  if (tagResult.error) errors.tags = tagResult.error;

  const flags = Object.fromEntries(BEHAVIOUR_FLAGS.map((f) => [f.key, parseFlag(raw.flags?.[f.key])])) as Record<FlagKey, boolean | null>;

  const requestId = clean(raw.clientRequestId);
  if (requestId !== "" && !/^[A-Za-z0-9-]{8,64}$/.test(requestId)) errors.clientRequestId = "The form key is invalid. Reload the page and try again.";

  const net = resolveNet({ net: netPnl, gross: grossPnl, commission, swap, fees });
  if (!net.ok && !errors.netPnl) errors.netPnl = net.message;

  if (Object.keys(errors).length > 0 || !direction || !closedAt || !net.ok) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      accountId,
      instrument,
      direction,
      closedAt,
      openedAt,
      netPnl: net.net,
      netSource: net.source,
      grossPnl,
      commission,
      swap,
      fees,
      entryPrice,
      exitPrice,
      quantity,
      stopPrice,
      takePrice,
      initialRisk: plannedRisk,
      session: session || null,
      strategyId: strategyId || null,
      timeframe,
      emotionalState: emotion || null,
      planFollowed: planRaw === "" ? null : planRaw === "yes",
      flags,
      mistakes,
      lessons,
      notes,
      tags: tagResult.tags,
      clientRequestId: requestId || null,
      ambiguousTime,
    },
  };
}
