/**
 * Position size calculator. Pure, decimal-safe, framework-free.
 *
 * Contract specifications (units per lot, minimum lot, lot increment, costs) differ
 * between brokers and instruments. Nothing here is a universal specification: every
 * value is an input. Presets in the UI are examples and must be replaced with the
 * user's broker's published specification.
 *
 * Losses on a real trade can exceed the planned risk because of slippage, gaps and
 * execution conditions. `stressLossAtStop` shows the loss if price moves an extra
 * allowance beyond the stop. It is an estimate, not a worst case.
 */
import Decimal from "decimal.js";
import { parseMoney, type MoneyInput } from "@/lib/finance/trade-metrics";

export interface PositionSizeInput {
  accountBalance: MoneyInput;
  /** Give exactly one of riskAmount or riskPercent. */
  riskAmount?: MoneyInput | null;
  riskPercent?: MoneyInput | null;
  entryPrice: MoneyInput;
  stopPrice: MoneyInput;
  /** Units per lot (for gold, troy ounces per lot in your broker's specification). */
  contractSize: MoneyInput;
  minLot: MoneyInput;
  lotStep: MoneyInput;
  /** Commission and expected spread per lot, in account currency. Optional; empty means 0. */
  costPerLot?: MoneyInput | null;
  /** Extra adverse price movement beyond the stop, for a stress estimate. Optional. */
  slippagePerUnit?: MoneyInput | null;
}

export type PositionSizeResult =
  | {
      ok: true;
      lots: Decimal;
      lossAtStopPerLot: Decimal;
      plannedRisk: Decimal;
      riskAtStop: Decimal;
      unusedRisk: Decimal;
      stressLossAtStop: Decimal | null;
      rawLots: Decimal;
    }
  | {
      ok: false;
      reason: "invalid_input" | "zero_stop_distance" | "below_minimum";
      message: string;
      /** For below_minimum: the risk the smallest permitted position would actually carry. */
      minimumLotRisk?: Decimal;
      plannedRisk?: Decimal;
    };

const isEmpty = (v: unknown) => v === null || v === undefined || v === "";

function invalid(message: string): PositionSizeResult {
  return { ok: false, reason: "invalid_input", message };
}

export function calculatePositionSize(input: PositionSizeInput): PositionSizeResult {
  const balance = parseMoney(input.accountBalance);
  const entry = parseMoney(input.entryPrice);
  const stop = parseMoney(input.stopPrice);
  const contract = parseMoney(input.contractSize);
  const minLot = parseMoney(input.minLot);
  const step = parseMoney(input.lotStep);
  const cost = isEmpty(input.costPerLot) ? new Decimal(0) : parseMoney(input.costPerLot as MoneyInput);
  const slippage = isEmpty(input.slippagePerUnit) ? null : parseMoney(input.slippagePerUnit as MoneyInput);

  if (balance === null || balance.lte(0)) return invalid("Enter an account balance greater than zero.");
  if (entry === null || entry.lte(0)) return invalid("Enter an entry price greater than zero.");
  if (stop === null || stop.lte(0)) return invalid("Enter a stop-loss price greater than zero.");
  if (contract === null || contract.lte(0)) return invalid("Enter the contract size (units per lot) from your broker's specification.");
  if (minLot === null || minLot.lte(0)) return invalid("Enter the minimum lot size from your broker's specification.");
  if (step === null || step.lte(0)) return invalid("Enter the lot increment from your broker's specification.");
  if (cost === null || cost.lt(0)) return invalid("Costs cannot be negative. Leave the field empty if there are none.");
  if (slippage !== null && slippage.lt(0)) return invalid("Slippage allowance cannot be negative.");

  const hasAmount = !isEmpty(input.riskAmount);
  const hasPercent = !isEmpty(input.riskPercent);
  if (hasAmount === hasPercent) return invalid("Enter either a risk amount or a risk percentage, not both and not neither.");

  let planned: Decimal;
  if (hasAmount) {
    const amt = parseMoney(input.riskAmount as MoneyInput);
    if (amt === null || amt.lte(0)) return invalid("Intended risk must be greater than zero.");
    planned = amt;
  } else {
    const pct = parseMoney(input.riskPercent as MoneyInput);
    if (pct === null || pct.lte(0) || pct.gt(100)) return invalid("Intended risk percentage must be above 0 and at most 100.");
    planned = balance.mul(pct).div(100);
  }

  const distance = entry.minus(stop).abs();
  if (distance.isZero()) {
    return { ok: false, reason: "zero_stop_distance", message: "The stop-loss must be at a different price from the entry." };
  }

  const lossPerLot = distance.mul(contract).plus(cost);
  const rawLots = planned.div(lossPerLot);
  // Round down to the permitted increment. Never round up: that would exceed the intended risk.
  const lots = rawLots.div(step).floor().mul(step);

  if (lots.lt(minLot)) {
    const minimumLotRisk = minLot.mul(lossPerLot);
    return {
      ok: false,
      reason: "below_minimum",
      message: `The smallest permitted position (${minLot.toString()} lot) would risk ${minimumLotRisk.toFixed(2)}, which is more than the intended ${planned.toFixed(2)}. Reduce the stop distance or costs, or accept a larger risk.`,
      minimumLotRisk,
      plannedRisk: planned,
    };
  }

  const riskAtStop = lots.mul(lossPerLot);
  return {
    ok: true,
    lots,
    lossAtStopPerLot: lossPerLot,
    plannedRisk: planned,
    riskAtStop,
    unusedRisk: planned.minus(riskAtStop),
    stressLossAtStop: slippage === null ? null : lots.mul(distance.plus(slippage).mul(contract).plus(cost)),
    rawLots,
  };
}
