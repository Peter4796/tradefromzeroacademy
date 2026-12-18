/**
 * Private storage for journal screenshots. Files are never publicly addressable: they are read only through the
 * authorised route. Keys are created by the server, and the store refuses any key that is not in the expected shape,
 * so a crafted key cannot reach another location (path traversal).
 *
 * Only the local implementation is active. A remote private bucket needs credentials and a paid service, which the
 * founder has not approved. Add it behind this same interface when approved.
 */
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export interface AttachmentStore {
  put(key: string, bytes: Uint8Array): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
}

/** <user uuid>/<trade uuid>/<file uuid>.<png|jpg|webp> */
export const STORAGE_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/i;

export function isValidStorageKey(key: string): boolean {
  return STORAGE_KEY.test(key);
}

/** Refuses a root inside the public or build folders, where files would become reachable by URL. */
export function assertPrivateRoot(root: string): void {
  const resolved = path.resolve(root);
  const forbidden = [`${path.sep}public${path.sep}`, `${path.sep}.next${path.sep}`];
  const padded = `${resolved}${path.sep}`;
  if (forbidden.some((f) => padded.includes(f))) {
    throw new Error("ATTACHMENT_DIR must not be inside public/ or .next/. Screenshots must stay private.");
  }
}

export class LocalAttachmentStore implements AttachmentStore {
  private readonly root: string;

  constructor(root: string) {
    assertPrivateRoot(root);
    this.root = path.resolve(root);
  }

  private pathFor(key: string): string {
    if (!isValidStorageKey(key)) throw new Error("Invalid storage key.");
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root + path.sep)) throw new Error("Invalid storage key.");
    return full;
  }

  async put(key: string, bytes: Uint8Array): Promise<void> {
    const file = this.pathFor(key);
    await mkdir(path.dirname(file), { recursive: true });
    // "wx" refuses to overwrite: a key is never reused.
    await writeFile(file, bytes, { flag: "wx" });
  }

  async get(key: string): Promise<Uint8Array | null> {
    try {
      return new Uint8Array(await readFile(this.pathFor(key)));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(this.pathFor(key));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    }
  }
}

/** In-memory store for tests. */
export class MemoryAttachmentStore implements AttachmentStore {
  readonly files = new Map<string, Uint8Array>();
  async put(key: string, bytes: Uint8Array) {
    if (!isValidStorageKey(key)) throw new Error("Invalid storage key.");
    if (this.files.has(key)) throw new Error("Key already exists.");
    this.files.set(key, bytes);
  }
  async get(key: string) {
    return this.files.get(key) ?? null;
  }
  async delete(key: string) {
    this.files.delete(key);
  }
}

let cached: AttachmentStore | null = null;

/** The store for this server process. Directory from ATTACHMENT_DIR, default .local/attachments (git-ignored). */
export function getAttachmentStore(): AttachmentStore {
  if (!cached) cached = new LocalAttachmentStore(process.env.ATTACHMENT_DIR || path.join(process.cwd(), ".local", "attachments"));
  return cached;
}
