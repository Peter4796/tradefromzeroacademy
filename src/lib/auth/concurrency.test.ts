import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "@/db/test-db";
import * as s from "@/db/schema";
import { registerUser } from "./service";
import { resetEmailSenderForTests } from "./email";

type Ctx = Awaited<ReturnType<typeof createTestDb>>;
let ctx: Ctx;

beforeAll(async () => {
  ctx = await createTestDb();
});
afterAll(async () => {
  await ctx.close();
});

describe("concurrent registration", () => {
  it("eight simultaneous registrations each create exactly one complete account", async () => {
    resetEmailSenderForTests();
    const emails = Array.from({ length: 8 }, (_, i) => `race-${i}-${Date.now()}@example.com`);
    const outcomes = await Promise.allSettled(
      emails.map((email) => registerUser(ctx.db, { email, password: "a long test passphrase" })),
    );
    const failures = outcomes
      .map((o, i) => (o.status === "rejected" ? `${emails[i]}: ${String(o.reason).slice(0, 160)}` : null))
      .filter(Boolean);
    expect(failures).toEqual([]);
    for (const email of emails) {
      const users = await ctx.db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email));
      expect(users).toHaveLength(1);
      const profiles = await ctx.db.select({ id: s.profiles.userId }).from(s.profiles).where(eq(s.profiles.userId, users[0].id));
      expect(profiles).toHaveLength(1);
    }
  });
});
