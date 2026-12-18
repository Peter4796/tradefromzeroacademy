/**
 * Screenshots attached to a trade. Ownership is checked on every call. Files go through an AttachmentStore, and a
 * database row records each file. If the row cannot be saved, the stored file is removed, so no orphan is left.
 */
import { and, count, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import type { AppDatabase } from "@/db/types";
import * as s from "@/db/schema";
import type { AttachmentStore } from "@/lib/storage/attachment-store";
import { checkAttachment, displayNameFor, type AttachmentKind, ATTACHMENT_KINDS } from "./attachments-policy";
import { isUuid } from "@/lib/accounts/service";

export type AttachmentProblem = { ok: false; reason: "invalid_input" | "not_found"; message: string };

export async function addAttachment(
  db: AppDatabase,
  store: AttachmentStore,
  userId: string,
  tradeId: string,
  input: { kind: string; displayName: string | null; bytes: Uint8Array },
) {
  if (!isUuid(tradeId)) return { ok: false as const, reason: "not_found" as const, message: "Trade not found." } satisfies AttachmentProblem;
  const [trade] = await db.select({ id: s.trades.id }).from(s.trades).where(and(eq(s.trades.id, tradeId), eq(s.trades.userId, userId))).limit(1);
  if (!trade) return { ok: false as const, reason: "not_found" as const, message: "Trade not found." } satisfies AttachmentProblem;

  const kind = (ATTACHMENT_KINDS as readonly string[]).includes(input.kind) ? (input.kind as AttachmentKind) : "other";
  const [{ n }] = await db.select({ n: count() }).from(s.tradeAttachments).where(eq(s.tradeAttachments.tradeId, tradeId));
  const check = checkAttachment(input.bytes, Number(n));
  if (!check.ok) return { ok: false as const, reason: "invalid_input" as const, message: check.message } satisfies AttachmentProblem;

  const key = `${userId}/${tradeId}/${randomUUID()}.${check.type.ext}`;
  await store.put(key, input.bytes);
  try {
    const [row] = await db
      .insert(s.tradeAttachments)
      .values({
        tradeId,
        userId,
        storageKey: key,
        kind,
        displayName: displayNameFor(input.displayName),
        mimeType: check.type.mime,
        byteSize: input.bytes.length,
      })
      .returning();
    return { ok: true as const, attachment: row };
  } catch (err) {
    await store.delete(key);
    throw err;
  }
}

export async function listAttachments(db: AppDatabase, userId: string, tradeId: string) {
  if (!isUuid(tradeId)) return [];
  return db
    .select({ id: s.tradeAttachments.id, kind: s.tradeAttachments.kind, displayName: s.tradeAttachments.displayName, byteSize: s.tradeAttachments.byteSize, mimeType: s.tradeAttachments.mimeType })
    .from(s.tradeAttachments)
    .where(and(eq(s.tradeAttachments.tradeId, tradeId), eq(s.tradeAttachments.userId, userId)))
    .orderBy(s.tradeAttachments.createdAt, s.tradeAttachments.id);
}

/** Returns the file only to its owner. Any other caller gets null, the same as a missing attachment. */
export async function readAttachment(db: AppDatabase, store: AttachmentStore, userId: string, attachmentId: string) {
  if (!isUuid(attachmentId)) return null;
  const [row] = await db
    .select()
    .from(s.tradeAttachments)
    .where(and(eq(s.tradeAttachments.id, attachmentId), eq(s.tradeAttachments.userId, userId)))
    .limit(1);
  if (!row) return null;
  const bytes = await store.get(row.storageKey);
  if (!bytes) return null;
  return { bytes, mimeType: row.mimeType, displayName: row.displayName ?? "screenshot" };
}

export async function deleteAttachment(db: AppDatabase, store: AttachmentStore, userId: string, attachmentId: string) {
  if (!isUuid(attachmentId)) return { ok: false as const, reason: "not_found" as const, message: "Screenshot not found." } satisfies AttachmentProblem;
  const [row] = await db
    .delete(s.tradeAttachments)
    .where(and(eq(s.tradeAttachments.id, attachmentId), eq(s.tradeAttachments.userId, userId)))
    .returning({ key: s.tradeAttachments.storageKey });
  if (!row) return { ok: false as const, reason: "not_found" as const, message: "Screenshot not found." } satisfies AttachmentProblem;
  await store.delete(row.key);
  return { ok: true as const };
}

/**
 * Removes every stored image file a user owns. Called before the account is deleted, because deleting the account
 * removes the metadata rows but not the files. Throws if a file cannot be removed, so the caller can stop the deletion
 * and no file is left orphaned.
 */
export async function purgeUserAttachments(db: AppDatabase, store: AttachmentStore, userId: string): Promise<number> {
  const rows = await db.select({ key: s.tradeAttachments.storageKey }).from(s.tradeAttachments).where(eq(s.tradeAttachments.userId, userId));
  for (const r of rows) await store.delete(r.key);
  return rows.length;
}
