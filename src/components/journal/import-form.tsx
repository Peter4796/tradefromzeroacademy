"use client";

import { useMemo, useState } from "react";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import { IMPORT_FIELDS, parseCsv, suggestMapping, type ImportFieldKey } from "@/lib/journal/csv";

type Preview = {
  counts: { valid: number; duplicate: number; exact: number; suspected: number; error: number };
  ambiguousRows: number;
  rows: { line: number; status: "valid" | "duplicate" | "error"; kind?: "exact" | "suspected"; summary?: Record<string, string>; reason?: string; errors?: string[] }[];
};

export function ImportForm({ accounts }: { accounts: { id: string; name: string; currency: string }[] }) {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState<string>("");
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [mapping, setMapping] = useState<Partial<Record<ImportFieldKey, number>>>({});
  const [preview, setPreview] = useState<Preview | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  /** Duplicate rows the user has chosen to import anyway. Nothing is kept unless ticked. */
  const [keep, setKeep] = useState<Set<number>>(new Set());

  const headers = useMemo(() => (text ? parseCsv(text).rows[0] ?? [] : []), [text]);
  const missing = IMPORT_FIELDS.filter((f) => f.required && mapping[f.key] === undefined).map((f) => f.label);

  async function loadFile(f: File | null) {
    setPreview(null);
    setKeep(new Set());
    setMessage("");
    setFile(f);
    if (!f) {
      setText("");
      return;
    }
    if (f.size > 1024 * 1024) {
      setMessage("This file is larger than 1 MB. Split it into smaller files.");
      setText("");
      return;
    }
    const t = await f.text();
    setText(t);
    const headerRow = parseCsv(t).rows[0] ?? [];
    setMapping(suggestMapping(headerRow));
  }

  async function send(mode: "preview" | "commit") {
    if (!file) return setMessage("Choose a CSV file first.");
    if (missing.length) return setMessage(`Choose a column for: ${missing.join(", ")}.`);
    setBusy(true);
    setMessage(mode === "preview" ? "Checking the file. Nothing has been saved yet." : "Saving the selected rows.");
    const data = new FormData();
    data.set("file", file);
    data.set("accountId", accountId);
    data.set("mode", mode);
    data.set("mapping", JSON.stringify(mapping));
    if (mode === "commit") data.set("keep", JSON.stringify([...keep]));
    const res = await fetch("/api/journal/import", { method: "POST", body: data, credentials: "same-origin" });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    setBusy(false);
    if (!res.ok) return setMessage(String(body.error ?? "The file could not be imported."));
    if (mode === "preview") {
      setPreview(body as unknown as Preview);
      setKeep(new Set());
      setMessage("Review the rows below. New rows are saved. Duplicates are skipped unless you tick them.");
    } else {
      setPreview(null);
      setKeep(new Set());
      setMessage(`Imported ${body.inserted as number} trades. ${body.keptDuplicates as number} duplicates were kept on your choice, ${body.skippedDuplicates as number} duplicates and ${body.errors as number} invalid rows were skipped.`);
    }
  }

  return (
    <div className="space-y-8">
      <form aria-label="Import trades from CSV" className="space-y-6" onSubmit={(e) => { e.preventDefault(); void send("preview"); }}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="import-account" className={LABEL}>Account for these trades</label>
            <select id="import-account" value={accountId} onChange={(e) => setAccountId(e.target.value)} className={INPUT}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>)}
            </select>
            <p className={HINT}>Every row is recorded in this account&apos;s currency.</p>
          </div>
          <div>
            <label htmlFor="import-file" className={LABEL}>CSV file</label>
            <input id="import-file" type="file" accept=".csv,text/csv" onChange={(e) => void loadFile(e.target.files?.[0] ?? null)} className={`${INPUT} file:mr-3 file:rounded file:border-0 file:bg-navy-950 file:px-3 file:py-1.5 file:text-ivory-300`} aria-describedby="import-hint" />
            <p id="import-hint" className={HINT}>Up to 1,000 rows and 1 MB. Comma or semicolon separated, with a header row.</p>
          </div>
        </div>

        {headers.length > 0 ? (
          <fieldset className="grid gap-4 rounded-lg border border-ivory-300 bg-white p-5 sm:grid-cols-2">
            <legend className="font-serif text-lg text-navy-950">Match your columns</legend>
            <p className="text-sm text-slate-700 sm:col-span-2">Required: instrument, direction, closing time and net P&amp;L. Other fields are optional. Leave a column as &quot;Not in file&quot; if you do not have it.</p>
            {IMPORT_FIELDS.map((f) => (
              <div key={f.key}>
                <label htmlFor={`map-${f.key}`} className={LABEL}>{f.label}{f.required ? " (required)" : ""}</label>
                <select id={`map-${f.key}`} value={mapping[f.key] ?? ""} onChange={(e) => setMapping((m) => ({ ...m, [f.key]: e.target.value === "" ? undefined : Number(e.target.value) }))} className={INPUT}>
                  <option value="">Not in file</option>
                  {headers.map((h, i) => <option key={`${h}-${i}`} value={i}>{h || `Column ${i + 1}`}</option>)}
                </select>
              </div>
            ))}
          </fieldset>
        ) : null}

        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={busy || !file} className="min-h-11 inline-flex items-center rounded-md bg-navy-950 px-5 py-2.5 text-sm font-medium text-ivory-300 disabled:opacity-60">Preview import</button>
          {preview && preview.counts.valid + keep.size > 0 ? (
            <button type="button" disabled={busy} onClick={() => void send("commit")} className="rounded-md border border-navy-950 px-5 py-2.5 text-sm font-medium text-navy-950 disabled:opacity-60">
              Import {preview.counts.valid + keep.size} {preview.counts.valid + keep.size === 1 ? "trade" : "trades"}
            </button>
          ) : null}
        </div>
        <p role="status" aria-live="polite" className="text-sm text-slate-700">{message}</p>
      </form>

      {preview ? (
        <section aria-labelledby="preview-title" className="space-y-4">
          <h2 id="preview-title" className="font-serif text-xl text-navy-950">Preview</h2>
          <p className="text-sm text-slate-700">
            {preview.counts.valid} new · {preview.counts.exact} already in your journal · {preview.counts.suspected} repeated in the file · {preview.counts.error} with errors
            {preview.ambiguousRows > 0 ? ` · ${preview.ambiguousRows} with a time that occurred twice (the earlier time was used)` : ""}
          </p>
          <div className="overflow-x-auto rounded-lg border border-ivory-300 bg-white" tabIndex={0} role="region" aria-label="Import preview, scrollable">
            <table className="w-full min-w-[560px] text-left text-sm">
              <caption className="sr-only">Preview of each row in the file, with its status.</caption>
              <thead className="border-b border-ivory-300 text-xs uppercase tracking-wide text-slate-600">
                <tr><th scope="col" className="px-4 py-2">Line</th><th scope="col" className="px-4 py-2">Status</th><th scope="col" className="px-4 py-2">Details</th><th scope="col" className="px-4 py-2">Import anyway</th></tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={r.line} className="border-b border-ivory-300 last:border-0">
                    <td className="px-4 py-2">{r.line}</td>
                    <td className="px-4 py-2">{r.status === "valid" ? "New" : r.status === "duplicate" ? (r.kind === "exact" ? "Already in journal" : "Repeated in file") : "Error"}</td>
                    <td className="px-4 py-2">
                      {r.summary ? `${r.summary.instrument} ${r.summary.side} ${r.summary.closedAt} net ${r.summary.netPnl}` : null}
                      {r.reason ? ` (${r.reason})` : null}
                      {r.errors?.length ? r.errors.join("; ") : null}
                    </td>
                    <td className="px-4 py-2">
                      {r.status === "duplicate" ? (
                        <label className="inline-flex min-h-11 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={keep.has(r.line)}
                            onChange={(e) => setKeep((cur) => {
                              const next = new Set(cur);
                              if (e.target.checked) next.add(r.line);
                              else next.delete(r.line);
                              return next;
                            })}
                            className="h-5 w-5 accent-navy-950"
                          />
                          <span>Line {r.line}</span>
                        </label>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
