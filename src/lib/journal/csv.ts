/**
 * CSV reading and writing for the journal. Pure. RFC 4180 quoting; comma or semicolon delimiter, detected from the
 * header. Export blocks spreadsheet formula injection by prefixing text cells that begin with = + - @ or a tab.
 */

export function detectDelimiter(firstLine: string): "," | ";" {
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semis = (firstLine.match(/;/g) ?? []).length;
  return semis > commas ? ";" : ",";
}

/** Parses CSV text into rows of cells. Handles quoted cells, embedded delimiters, quotes and line breaks. */
export function parseCsv(text: string): { delimiter: "," | ";"; rows: string[][] } {
  const body = text.replace(/^﻿/, "");
  const firstLine = body.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = detectDelimiter(firstLine);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quoted) {
      if (ch === '"') {
        if (body[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") {
      quoted = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && body[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  // Drop fully blank lines.
  return { delimiter, rows: rows.filter((r) => r.some((c) => c.trim() !== "")) };
}

/** Blocks spreadsheet formula injection. Numbers are never changed. */
export function safeCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) return `'${s}`;
  return s;
}

export function toCsv(header: string[], rows: (string | number | null | undefined)[][]): string {
  const esc = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [header.map(esc).join(",")];
  for (const r of rows) lines.push(r.map((c) => esc(safeCell(c))).join(","));
  return `${lines.join("\r\n")}\r\n`;
}

/** Header names the importer recognises for each journal field, lower-cased and trimmed. */
export const IMPORT_FIELDS = [
  { key: "instrument", label: "Instrument", required: true, synonyms: ["instrument", "symbol", "pair", "market", "ticker"] },
  { key: "side", label: "Buy or sell", required: true, synonyms: ["side", "direction", "type", "buy sell", "action"] },
  { key: "closedAt", label: "Closed date and time", required: true, synonyms: ["closed_at_utc", "closed_at", "closed", "close time", "exit time", "closed at", "close date"] },
  { key: "netPnl", label: "Net profit or loss", required: true, synonyms: ["net_pnl", "net pnl", "net", "net profit", "profit", "pnl", "net result"] },
  { key: "grossPnl", label: "Gross profit or loss", required: false, synonyms: ["gross_pnl", "gross pnl", "gross", "gross profit"] },
  { key: "entryPrice", label: "Entry price", required: false, synonyms: ["entry_price", "entry", "entry price", "open price"] },
  { key: "exitPrice", label: "Exit price", required: false, synonyms: ["exit_price", "exit", "exit price", "close price"] },
  { key: "quantity", label: "Position size", required: false, synonyms: ["quantity", "size", "lots", "volume", "position size"] },
  { key: "stopPrice", label: "Stop-loss price", required: false, synonyms: ["stop_price", "stop", "stop loss", "sl"] },
  { key: "takePrice", label: "Take-profit price", required: false, synonyms: ["take_price", "take profit", "target", "tp"] },
  { key: "plannedRisk", label: "Planned risk", required: false, synonyms: ["planned_risk", "risk", "initial risk", "planned risk"] },
  { key: "commission", label: "Commission", required: false, synonyms: ["commission", "commissions", "fee commission"] },
  { key: "swap", label: "Swap", required: false, synonyms: ["swap", "rollover"] },
  { key: "otherCosts", label: "Other costs", required: false, synonyms: ["other_costs", "fees", "fee", "other costs", "spread"] },
  { key: "timeframe", label: "Timeframe", required: false, synonyms: ["timeframe", "time frame", "interval"] },
  { key: "session", label: "Session", required: false, synonyms: ["session"] },
  { key: "notes", label: "Notes", required: false, synonyms: ["notes", "note", "comment", "comments"] },
] as const;
export type ImportFieldKey = (typeof IMPORT_FIELDS)[number]["key"];

/** Suggests a column for each field from the header names. A column is used for at most one field. */
export function suggestMapping(headers: string[]): Partial<Record<ImportFieldKey, number>> {
  const norm = headers.map((h) => h.trim().toLowerCase());
  const used = new Set<number>();
  const out: Partial<Record<ImportFieldKey, number>> = {};
  for (const f of IMPORT_FIELDS) {
    // Exact synonym first, then the first header that contains a synonym word.
    let idx = norm.findIndex((h, i) => !used.has(i) && (f.synonyms as readonly string[]).includes(h));
    if (idx < 0) idx = norm.findIndex((h, i) => !used.has(i) && f.synonyms.some((s) => h === s.replace(/_/g, " ")));
    if (idx >= 0) {
      out[f.key] = idx;
      used.add(idx);
    }
  }
  return out;
}

export const EXPORT_HEADER = [
  "trade_id",
  "account",
  "instrument",
  "side",
  "opened_at_utc",
  "closed_at_utc",
  "quantity",
  "entry_price",
  "exit_price",
  "stop_price",
  "take_price",
  "planned_risk",
  "gross_pnl",
  "commission",
  "swap",
  "other_costs",
  "net_pnl",
  "net_source",
  "timeframe",
  "session",
  "strategy",
  "emotional_state",
  "plan_followed",
  "tags",
  "mistakes",
  "lessons",
  "notes",
] as const;
