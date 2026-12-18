"use client";

/**
 * Educational calculator forms. Each form is a thin presentation layer over a tested function in
 * src/lib/calculators, so the number on screen is the one the unit tests check. Inputs are held only in
 * the page; nothing is stored or sent. Every result states its formula and limits.
 */
import { useId, useState, type ReactNode } from "react";
import {
  calculatePositionSize,
  type PositionSizeInput,
  type PositionSizeResult,
} from "@/lib/calculators/position-size";
import {
  expectancy,
  gainNeededFromDrawdown,
  losingStreakProbability,
  recoveryFromBalances,
  riskReward,
  streakLossPercent,
  type Direction,
} from "@/lib/calculators/trade-math";

function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string, describedBy: string | undefined) => ReactNode }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="block">
      <label htmlFor={id} className="block text-sm font-medium text-navy-950">{label}</label>
      {children(id, hintId)}
      {hint && <p id={hintId} className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

const inputClass = "mt-1 block w-full rounded-md border border-ivory-300 bg-white px-3 py-2 text-base num focus:border-navy-900";

function NumberInput({ id, describedBy, value, onChange, placeholder }: { id: string; describedBy?: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      id={id}
      aria-describedby={describedBy}
      inputMode="decimal"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
    />
  );
}

function Result({ children }: { children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="mt-6 rounded-lg border border-ivory-300 bg-white p-5 text-sm text-navy-950">
      {children}
    </div>
  );
}

function Explain({ formula, limits }: { formula: string; limits: string[] }) {
  return (
    <details className="mt-6 rounded-md border border-ivory-300 bg-ivory-50 p-4 text-sm text-slate-700">
      <summary className="cursor-pointer font-medium text-navy-950">How it is calculated, and its limits</summary>
      <p className="mt-3">{formula}</p>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        {limits.map((l) => <li key={l}>{l}</li>)}
      </ul>
    </details>
  );
}

const SPEC_NOTE = "Example value only. Contract size, minimum size and increment differ by broker and instrument. Replace this with your broker's published specification. No broker's or market's specification is built into this tool.";

/* ---------- Position size (example preset and general) ---------- */

export function PositionSizeForm({ preset }: { preset: "gold" | "general" }) {
  const gold = preset === "gold";
  const [balance, setBalance] = useState("10000");
  const [riskMode, setRiskMode] = useState<"percent" | "amount">("percent");
  const [risk, setRisk] = useState("1");
  const [entry, setEntry] = useState(gold ? "2000" : "50");
  const [stop, setStop] = useState(gold ? "1990" : "48");
  const [contract, setContract] = useState(gold ? "100" : "1");
  const [minLot, setMinLot] = useState(gold ? "0.01" : "1");
  const [step, setStep] = useState(gold ? "0.01" : "1");
  const [cost, setCost] = useState("");
  const [slip, setSlip] = useState("");

  const input: PositionSizeInput = {
    accountBalance: balance,
    riskPercent: riskMode === "percent" ? risk : null,
    riskAmount: riskMode === "amount" ? risk : null,
    entryPrice: entry,
    stopPrice: stop,
    contractSize: contract,
    minLot,
    lotStep: step,
    costPerLot: cost,
    slippagePerUnit: slip,
  };
  const r: PositionSizeResult = calculatePositionSize(input);
  const unit = gold ? "lots" : "units";

  return (
    <div>
      {gold ? (
        <p className="mb-6 rounded-md border border-gold-700/40 bg-gold-100/40 p-4 text-sm text-navy-950" role="note">
          <strong className="font-semibold">Example preset, not a specification.</strong> The starting values below are illustrations
          with a 100-unit contract. They are not any broker&apos;s values. Edit every field to match your broker before you rely on a result.
        </p>
      ) : null}
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="sr-only">Position inputs</legend>
        <Field label="Account balance (currency)">{(id, d) => <NumberInput id={id} describedBy={d} value={balance} onChange={setBalance} />}</Field>
        <Field label={riskMode === "percent" ? "Intended risk (% of balance)" : "Intended risk (currency)"}>
          {(id, d) => <NumberInput id={id} describedBy={d} value={risk} onChange={setRisk} />}
        </Field>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-medium text-navy-950">Risk entered as</legend>
          <div className="mt-2 flex gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="radio" name={`mode-${preset}`} checked={riskMode === "percent"} onChange={() => setRiskMode("percent")} /> Percent of balance</label>
            <label className="flex items-center gap-2"><input type="radio" name={`mode-${preset}`} checked={riskMode === "amount"} onChange={() => setRiskMode("amount")} /> Currency amount</label>
          </div>
        </fieldset>
        <Field label="Entry price">{(id, d) => <NumberInput id={id} describedBy={d} value={entry} onChange={setEntry} />}</Field>
        <Field label="Stop-loss price">{(id, d) => <NumberInput id={id} describedBy={d} value={stop} onChange={setStop} />}</Field>
        <Field label={`Units per lot (contract size)`} hint={gold ? SPEC_NOTE : "For a general instrument, units per lot is usually 1."}>
          {(id, d) => <NumberInput id={id} describedBy={d} value={contract} onChange={setContract} />}
        </Field>
        <Field label="Minimum size" hint={gold ? SPEC_NOTE : undefined}>{(id, d) => <NumberInput id={id} describedBy={d} value={minLot} onChange={setMinLot} />}</Field>
        <Field label="Size increment" hint="Position size is rounded down to a multiple of this.">{(id, d) => <NumberInput id={id} describedBy={d} value={step} onChange={setStep} />}</Field>
        <Field label="Costs per unit or lot (optional)" hint="Commission and expected spread, in currency. Empty means none.">{(id, d) => <NumberInput id={id} describedBy={d} value={cost} onChange={setCost} />}</Field>
        <Field label="Slippage allowance per unit (optional)" hint="Used only for a stress estimate. Not a prediction.">{(id, d) => <NumberInput id={id} describedBy={d} value={slip} onChange={setSlip} />}</Field>
      </fieldset>

      <Result>
        {r.ok ? (
          <div className="space-y-2">
            <p className="text-lg font-semibold">Size: {r.lots.toString()} {unit}</p>
            <p>Loss at stop per {gold ? "lot" : "unit"}, including costs: {r.lossAtStopPerLot.toFixed(2)}</p>
            <p>Planned risk: {r.plannedRisk.toFixed(2)}. Risk at stop with this size: {r.riskAtStop.toFixed(2)}. Unused: {r.unusedRisk.toFixed(2)}.</p>
            {r.stressLossAtStop && <p>Stress estimate with the slippage allowance: {r.stressLossAtStop.toFixed(2)}. This is an estimate, not a worst case.</p>}
            <p className="text-xs text-slate-500">Size is rounded down, never up, so risk at stop never exceeds the plan.</p>
          </div>
        ) : r.reason === "below_minimum" ? (
          <div role="alert" className="space-y-2 text-negative">
            <p className="font-semibold">Trade not allowed under this plan.</p>
            <p>{r.message}</p>
          </div>
        ) : (
          <p className="text-negative">{r.message}</p>
        )}
      </Result>
      <p className="mt-4 text-sm text-negative">
        Actual losses can exceed the planned risk because of slippage, gaps and execution conditions. A stop order is not a guaranteed exit price.
      </p>
      <Explain
        formula="Risk amount ÷ loss per unit, where loss per unit = stop distance × units per lot + costs. The result is rounded down to the increment. If the smallest permitted size would risk more than the plan, the trade is refused."
        limits={[
          "Contract size, minimum size and increment must come from your broker. No broker's values are built in.",
          "Currency conversion is not included. If the account currency differs from the quote currency, convert the loss first.",
          "Stop distance is the difference between entry and stop prices. It does not measure how far a gap could move the price.",
          "Stress estimates are illustrations. They are not worst cases.",
        ]}
      />
    </div>
  );
}

/* ---------- Risk-to-reward ---------- */

export function RiskRewardForm() {
  const [dir, setDir] = useState<Direction>("long");
  const [entry, setEntry] = useState("100");
  const [stop, setStop] = useState("95");
  const [target, setTarget] = useState("115");
  const r = riskReward(entry, stop, target, dir);
  return (
    <div>
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="sr-only">Trade plan</legend>
        <div className="sm:col-span-2">
          <p className="text-sm font-medium text-navy-950">Direction</p>
          <div className="mt-2 flex gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="radio" name="rr-dir" checked={dir === "long"} onChange={() => setDir("long")} /> Long</label>
            <label className="flex items-center gap-2"><input type="radio" name="rr-dir" checked={dir === "short"} onChange={() => setDir("short")} /> Short</label>
          </div>
        </div>
        <Field label="Entry price">{(id, d) => <NumberInput id={id} describedBy={d} value={entry} onChange={setEntry} />}</Field>
        <Field label="Stop-loss price">{(id, d) => <NumberInput id={id} describedBy={d} value={stop} onChange={setStop} />}</Field>
        <Field label="Target price">{(id, d) => <NumberInput id={id} describedBy={d} value={target} onChange={setTarget} />}</Field>
      </fieldset>
      <Result>
        {r.ok ? (
          <div className="space-y-2">
            <p className="text-lg font-semibold">Reward to risk: 1 : {r.ratio.toFixed(2)}</p>
            <p>Risk per unit: {r.risk.toFixed(4)}. Reward per unit: {r.reward.toFixed(4)}.</p>
            <p>Breakeven win rate before costs: {r.breakevenWinRate.mul(100).toFixed(1)}%. Below this rate, the plan loses money on average, before costs.</p>
          </div>
        ) : (
          <p role="alert" className="text-negative">{r.message}</p>
        )}
      </Result>
      <Explain
        formula="Risk = |entry − stop|. Reward = |target − entry|. Ratio = reward ÷ risk. Breakeven win rate = 1 ÷ (1 + ratio), which assumes every win is exactly the ratio times every loss, and ignores costs."
        limits={[
          "A high ratio does not mean a trade is likely to succeed. The win rate matters as much.",
          "Costs, spreads, slippage and financing are not included, so the breakeven rate is a lower bound.",
          "Targets and stops are assumptions. Reaching a target is not guaranteed.",
        ]}
      />
    </div>
  );
}

/* ---------- Expectancy ---------- */

export function ExpectancyForm() {
  const [wr, setWr] = useState("40");
  const [win, setWin] = useState("300");
  const [loss, setLoss] = useState("100");
  const [risk, setRisk] = useState("100");
  const r = expectancy(wr, win, loss, risk);
  return (
    <div>
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="sr-only">Trade statistics</legend>
        <Field label="Win rate (%)" hint="The share of trades that were winners.">{(id, d) => <NumberInput id={id} describedBy={d} value={wr} onChange={setWr} />}</Field>
        <Field label="Average win (currency)">{(id, d) => <NumberInput id={id} describedBy={d} value={win} onChange={setWin} />}</Field>
        <Field label="Average loss (currency, positive)">{(id, d) => <NumberInput id={id} describedBy={d} value={loss} onChange={setLoss} />}</Field>
        <Field label="Average initial risk (optional)" hint="Used to express expectancy in R. Empty leaves R unknown.">{(id, d) => <NumberInput id={id} describedBy={d} value={risk} onChange={setRisk} />}</Field>
      </fieldset>
      <Result>
        {r.ok ? (
          <div className="space-y-2">
            <p className="text-lg font-semibold">Expectancy per trade: {r.expectancy.toFixed(2)}</p>
            <p>{r.expectancyR ? `In R: ${r.expectancyR.toFixed(3)} R per trade.` : "In R: unknown, because no average risk was entered."}</p>
            <p>Loss rate: {r.lossRate.toFixed(1)}%.</p>
          </div>
        ) : (
          <p role="alert" className="text-negative">{r.message}</p>
        )}
      </Result>
      <Explain
        formula="Expectancy = win rate × average win − (1 − win rate) × average loss. In R, divide by average initial risk."
        limits={[
          "This describes the sample you enter, not future results. A small sample gives an unreliable figure.",
          "Enter results after costs, or the expectancy will be overstated.",
          "Averages can hide large variation. A few large losses can dominate a positive average.",
        ]}
      />
    </div>
  );
}

/* ---------- Drawdown recovery ---------- */

export function DrawdownForm() {
  const [mode, setMode] = useState<"percent" | "balances">("percent");
  const [dd, setDd] = useState("50");
  const [peak, setPeak] = useState("10000");
  const [current, setCurrent] = useState("8000");
  const byPercent = gainNeededFromDrawdown(dd);
  const byBalance = recoveryFromBalances(peak, current);
  return (
    <div>
      <fieldset className="mb-5">
        <legend className="text-sm font-medium text-navy-950">Enter the drawdown as</legend>
        <div className="mt-2 flex gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="radio" name="dd-mode" checked={mode === "percent"} onChange={() => setMode("percent")} /> Percent</label>
          <label className="flex items-center gap-2"><input type="radio" name="dd-mode" checked={mode === "balances"} onChange={() => setMode("balances")} /> Peak and current balance</label>
        </div>
      </fieldset>
      {mode === "percent" ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Drawdown (%)" hint="From 0 up to, but not including, 100.">{(id, d) => <NumberInput id={id} describedBy={d} value={dd} onChange={setDd} />}</Field>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Peak balance">{(id, d) => <NumberInput id={id} describedBy={d} value={peak} onChange={setPeak} />}</Field>
          <Field label="Current balance">{(id, d) => <NumberInput id={id} describedBy={d} value={current} onChange={setCurrent} />}</Field>
        </div>
      )}
      <Result>
        {mode === "percent" ? (
          byPercent.ok ? (
            <p className="text-lg font-semibold">Gain needed to recover: {byPercent.percent.toFixed(2)}%</p>
          ) : (
            <p role="alert" className="text-negative">{byPercent.message}</p>
          )
        ) : byBalance.ok ? (
          <div className="space-y-2">
            <p className="text-lg font-semibold">Gain needed to recover: {byBalance.gainNeededPercent.toFixed(2)}%</p>
            <p>Drawdown from peak: {byBalance.drawdownPercent.toFixed(2)}%.</p>
          </div>
        ) : (
          <p role="alert" className="text-negative">{byBalance.message}</p>
        )}
      </Result>
      <Explain
        formula="Gain needed = d ÷ (1 − d), where d is the drawdown as a fraction. From balances: drawdown = (peak − current) ÷ peak, and gain = peak ÷ current − 1."
        limits={[
          "This is arithmetic only. It says nothing about how likely a recovery is.",
          "Recovering may take many trades, and ongoing losses make it harder.",
          "A 100% loss cannot be recovered without new capital, so the tool does not calculate it.",
        ]}
      />
    </div>
  );
}

/* ---------- Losing streak ---------- */

export function StreakForm() {
  const [wr, setWr] = useState("50");
  const [n, setN] = useState("20");
  const [k, setK] = useState("5");
  const [risk, setRisk] = useState("1");
  const tradesN = Number(n);
  const streakN = Number(k);
  const prob = Number.isInteger(tradesN) && Number.isInteger(streakN) ? losingStreakProbability(wr, tradesN, streakN) : null;
  const loss = Number.isInteger(streakN) ? streakLossPercent(risk, streakN) : null;
  return (
    <div>
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="sr-only">Streak settings</legend>
        <Field label="Win rate (%)">{(id, d) => <NumberInput id={id} describedBy={d} value={wr} onChange={setWr} />}</Field>
        <Field label="Number of trades" hint="Whole number, 1 to 1000.">{(id, d) => <NumberInput id={id} describedBy={d} value={n} onChange={setN} />}</Field>
        <Field label="Losing streak length" hint="Consecutive losing trades to test for.">{(id, d) => <NumberInput id={id} describedBy={d} value={k} onChange={setK} />}</Field>
        <Field label="Risk per trade (% of balance)">{(id, d) => <NumberInput id={id} describedBy={d} value={risk} onChange={setRisk} />}</Field>
      </fieldset>
      <Result>
        <div className="space-y-2">
          {prob && prob.ok ? (
            <p className="text-lg font-semibold">
              Probability of at least one run of {streakN} losses in {tradesN} trades: {(prob.probabilityAtLeastOne * 100).toFixed(1)}%
            </p>
          ) : (
            <p role="alert" className="text-negative">{prob && !prob.ok ? prob.message : "Enter whole numbers for trades and streak length."}</p>
          )}
          {loss && loss.ok ? (
            <p>Balance lost by {streakN} consecutive losses at {risk}% risk each, compounding: {loss.percent.toFixed(2)}%.</p>
          ) : (
            loss && !loss.ok && <p className="text-negative">{loss.message}</p>
          )}
        </div>
      </Result>
      <Explain
        formula="The probability is computed exactly for independent trades with a fixed win rate, using a run-length recursion. The balance loss is 1 − (1 − risk)^streak."
        limits={[
          "This is a probability model, not a forecast. Real trades are rarely independent or constant in win rate.",
          "A streak that is unlikely in a short sample can still happen. The model says how common it is under its assumptions.",
          "Compounding assumes the same percentage risk on each trade, measured on the balance at that time.",
        ]}
      />
    </div>
  );
}
