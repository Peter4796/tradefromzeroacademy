import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/db/schema";
import { registerUser } from "./service";
import { resetEmailSenderForTests } from "./email";

const dir = path.join(process.cwd(), ".local", `race-file-${process.pid}`);
let client: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;

beforeAll(async () => {
  fs.mkdirSync(dir, { recursive: true });
  client = new PGlite(dir);
  db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "src/db/migrations") });
});
afterAll(async () => {
  await client.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("concurrent registration on a file-backed database", () => {
  it("eight simultaneous registrations all complete", async () => {
    resetEmailSenderForTests();
    const emails = Array.from({ length: 8 }, (_, i) => `file-race-${i}-${Date.now()}@example.com`);
    const outcomes = await Promise.allSettled(
      emails.map((email) => registerUser(db as never, { email, password: "a long test passphrase" })),
    );
    const failures = outcomes
      .map((o, i) => (o.status === "rejected" ? `${i}: ${String(o.reason).slice(0, 200)}` : null))
      .filter(Boolean);
    expect(failures).toEqual([]);
  });
});
