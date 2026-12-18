/**
 * Screenshot rules. Pure. The file type is decided from its leading bytes (magic numbers), never from the file name
 * or the browser's declared type.
 */
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_TRADE = 6;
export const ATTACHMENT_KINDS = ["before", "after", "other"] as const;
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

export type ImageType = { mime: "image/png" | "image/jpeg" | "image/webp"; ext: "png" | "jpg" | "webp" };

export function detectImageType(bytes: Uint8Array): ImageType | null {
  const b = bytes;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) {
    return { mime: "image/png", ext: "png" };
  }
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (
    b.length >= 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

export type AttachmentProblem = { ok: false; message: string } | { ok: true; type: ImageType };

export function checkAttachment(bytes: Uint8Array, existingCount: number): AttachmentProblem {
  if (bytes.length === 0) return { ok: false, message: "The file is empty." };
  if (bytes.length > MAX_ATTACHMENT_BYTES) return { ok: false, message: "Screenshots must be 5 MB or smaller." };
  if (existingCount >= MAX_ATTACHMENTS_PER_TRADE) return { ok: false, message: `A trade can have up to ${MAX_ATTACHMENTS_PER_TRADE} screenshots.` };
  const type = detectImageType(bytes);
  if (!type) return { ok: false, message: "Upload a PNG, JPEG or WebP image." };
  return { ok: true, type };
}

/** The name shown to the user. Control characters and path separators are removed; the name is never used as a path. */
export function displayNameFor(raw: string | null | undefined): string {
  const cleaned = (raw ?? "").replace(/[\u0000-\u001f\u007f\\/]/g, "").trim().slice(0, 120);
  return cleaned || "screenshot";
}

/**
 * Whether screenshot uploads are offered. Production stays off until a durable, private store exists: the local disk
 * store is not persistent on a serverless host. Change this only together with a verified production store adapter.
 */
export function screenshotUploadsEnabled(appEnv: string | undefined = process.env.APP_ENV): boolean {
  return appEnv !== "production";
}

export const SCREENSHOTS_UNAVAILABLE_MESSAGE = "Screenshot uploads are not available on this site yet. Your trades are saved normally.";
