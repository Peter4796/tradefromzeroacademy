import { mkdtemp, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LocalAttachmentStore, assertPrivateRoot, isValidStorageKey } from "./attachment-store";

const KEY = "11111111-2222-4333-8444-555555555555/66666666-7777-4888-8999-aaaaaaaaaaaa/bbbbbbbb-cccc-4ddd-8eee-ffffffffffff.png";
let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "tfz-att-"));
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("storage keys", () => {
  it("accepts the server's key shape and refuses traversal and other shapes", () => {
    expect(isValidStorageKey(KEY)).toBe(true);
    expect(isValidStorageKey(KEY.replace(/^[0-9a-f-]{36}/i, "../.."))).toBe(false);
    expect(isValidStorageKey("../../etc/passwd")).toBe(false);
    expect(isValidStorageKey(KEY.replace(".png", ".html"))).toBe(false);
    expect(isValidStorageKey(KEY + "/../x")).toBe(false);
  });
});

describe("local store", () => {
  it("writes, reads and deletes a file under its private root", async () => {
    const store = new LocalAttachmentStore(dir);
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    await store.put(KEY, bytes);
    expect(await store.get(KEY)).toEqual(bytes);
    await store.delete(KEY);
    expect(await store.get(KEY)).toBeNull();
  });

  it("never overwrites an existing key", async () => {
    const store = new LocalAttachmentStore(dir);
    await store.put(KEY, new Uint8Array([1]));
    await expect(store.put(KEY, new Uint8Array([2]))).rejects.toThrow();
    await store.delete(KEY);
  });

  it("refuses a traversal key before touching the disk", async () => {
    const store = new LocalAttachmentStore(dir);
    await expect(store.put("../escape.png", new Uint8Array([1]))).rejects.toThrow("Invalid storage key");
    await expect(store.get("../escape.png")).rejects.toThrow("Invalid storage key");
  });

  it("deleting a missing file is not an error", async () => {
    await expect(new LocalAttachmentStore(dir).delete(KEY)).resolves.toBeUndefined();
  });

  it("the file lands inside the root directory", async () => {
    const store = new LocalAttachmentStore(dir);
    await store.put(KEY, new Uint8Array([7]));
    const info = await stat(path.join(dir, KEY));
    expect(info.isFile()).toBe(true);
    await store.delete(KEY);
  });
});

describe("root location", () => {
  it("refuses a root inside public/ or .next/, where files would be reachable by URL", () => {
    expect(() => assertPrivateRoot(path.join(process.cwd(), "public", "attachments"))).toThrow(/must not be inside/);
    expect(() => assertPrivateRoot(path.join(process.cwd(), ".next", "x"))).toThrow(/must not be inside/);
    expect(() => assertPrivateRoot(path.join(process.cwd(), ".local", "attachments"))).not.toThrow();
  });
});
