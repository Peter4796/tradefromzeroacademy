/**
 * Keeps an unsaved quick-log entry on this device, so an accidental reload or closed tab does not lose it.
 * Stored in localStorage under one key. Drafts never leave the browser, and they are cleared after a successful save.
 * Browser-only: every function is safe to call on the server, where it does nothing.
 */
export const DRAFT_KEY = "tfz.journal.draft.v1";

export type Draft = Record<string, string>;

export function readDraftRaw(): string | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(DRAFT_KEY);
  } catch {
    return null;
  }
}

export function parseDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as unknown;
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    const out: Draft = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) if (typeof val === "string") out[k] = val;
    return out;
  } catch {
    return null;
  }
}

export function writeDraft(value: Draft): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(value));
  } catch {
    // Storage full or disabled: the entry simply is not kept. The form still works.
  }
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Profit or loss from the signed amount. A leading minus is a loss; anything else is a profit. */
export function isLoss(value: string): boolean {
  return value.trim().startsWith("-");
}

/** Sets the sign of a money entry without changing its digits. Blank stays blank except for a loss marker. */
export function withSign(value: string, loss: boolean): string {
  const digits = value.trim().replace(/^[+-]+/, "");
  if (!loss) return digits;
  return `-${digits}`;
}
