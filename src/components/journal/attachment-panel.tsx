"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";

export interface AttachmentItem { id: string; kind: string; displayName: string | null }

const KIND_LABEL: Record<string, string> = { before: "Before", after: "After", other: "Other" };

/**
 * Uploads, shows and removes screenshots for one trade. The server checks ownership, size, and the image's real type;
 * this component only gives clear messages and never trusts the file name.
 */
export function AttachmentPanel({ tradeId, attachments, limit, uploadsEnabled = true }: { tradeId: string; attachments: AttachmentItem[]; limit: number; uploadsEnabled?: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const remaining = Math.max(0, limit - attachments.length);

  async function upload(form: HTMLFormElement) {
    const data = new FormData(form);
    const file = data.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setMessage("Choose an image file first.");
      return;
    }
    setBusy(true);
    setMessage("Uploading");
    const res = await fetch(`/api/journal/trades/${tradeId}/attachments`, { method: "POST", body: data, credentials: "same-origin" });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      setMessage(body.error ?? "The screenshot could not be saved.");
      return;
    }
    form.reset();
    setMessage("Screenshot added.");
    router.refresh();
  }

  async function remove(id: string) {
    setBusy(true);
    const res = await fetch(`/api/journal/attachments/${id}`, { method: "DELETE", credentials: "same-origin" });
    setBusy(false);
    if (!res.ok) {
      setMessage("That screenshot could not be removed.");
      return;
    }
    setMessage("Screenshot removed.");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {attachments.length === 0 ? (
        <p className="text-sm text-slate-700">No screenshots yet. Add a before and an after chart to review the setup later.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {attachments.map((a) => (
            <li key={a.id} className="rounded-md border border-ivory-300 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- served by the authorised route, not a static asset */}
              <img src={`/api/journal/attachments/${a.id}`} alt={`${KIND_LABEL[a.kind] ?? "Other"} chart: ${a.displayName ?? "screenshot"}`} className="h-auto w-full rounded" loading="lazy" />
              <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-700">{KIND_LABEL[a.kind] ?? "Other"}: {a.displayName ?? "screenshot"}</span>
                <button type="button" disabled={busy} onClick={() => remove(a.id)} className="font-medium text-negative underline underline-offset-4 disabled:opacity-60">
                  Remove<span className="sr-only"> screenshot {a.displayName ?? ""}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!uploadsEnabled ? (
        <p className="text-sm text-slate-700">Screenshot uploads are not available on this site yet. Your trade and its notes are saved normally.</p>
      ) : remaining > 0 ? (
        <form
          aria-label="Add a screenshot"
          className="grid gap-4 rounded-md border border-dashed border-ivory-300 p-4 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            void upload(e.currentTarget);
          }}
        >
          <div className="sm:col-span-2">
            <label htmlFor="shot-file" className={LABEL}>Image</label>
            <input id="shot-file" name="file" type="file" accept="image/png,image/jpeg,image/webp" required className={`${INPUT} file:mr-3 file:rounded file:border-0 file:bg-navy-950 file:px-3 file:py-1.5 file:text-ivory-300`} aria-describedby="shot-hint" />
            <p id="shot-hint" className={HINT}>PNG, JPEG or WebP, up to 5 MB. {remaining} of {limit} left for this trade.</p>
          </div>
          <div>
            <label htmlFor="shot-kind" className={LABEL}>Type</label>
            <select id="shot-kind" name="kind" defaultValue="before" className={INPUT}>
              <option value="before">Before</option>
              <option value="after">After</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <button type="submit" disabled={busy} className="min-h-11 inline-flex items-center rounded-md bg-navy-950 px-4 py-2 text-sm font-medium text-ivory-300 disabled:opacity-60">Add screenshot</button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-slate-700">This trade has the maximum of {limit} screenshots. Remove one to add another.</p>
      )}
      <p role="status" aria-live="polite" className="text-sm text-slate-700">{message}</p>
    </div>
  );
}
