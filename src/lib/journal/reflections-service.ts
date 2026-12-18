/**
 * Optional written reflections: daily, weekly and monthly. Nothing here is required, and an empty body removes the
 * reflection rather than saving a blank one. Owner-only, like every journal resource.
 */
import { and, desc, eq } from "drizzle-orm";
import type { AppDatabase } from "@/db/types";
import * as s from "@/db/schema";
import { isCalendarDate } from "@/lib/finance/dates";

export const MAX_REFLECTION = 4000;
export type ReflectionProblem = { ok: false; reason: "invalid_input"; field: string; message: string };

function body(raw: string): { value: string | null } | ReflectionProblem {
  const t = raw.trim();
  if (t.length > MAX_REFLECTION) return { ok: false, reason: "invalid_input", field: "body", message: `Reflections must be ${MAX_REFLECTION} characters or fewer.` };
  return { value: t === "" ? null : t };
}

/** The Monday of the week containing a calendar date (YYYY-MM-DD). */
export function mondayOf(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  const offset = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}

export async function saveDailyReflection(db: AppDatabase, userId: string, day: string, raw: string) {
  if (!isCalendarDate(day)) return { ok: false as const, reason: "invalid_input" as const, field: "day", message: "Choose a real date." };
  const b = body(raw);
  if ("ok" in b) return b;
  if (b.value === null) {
    await db.delete(s.dailyReflections).where(and(eq(s.dailyReflections.userId, userId), eq(s.dailyReflections.day, day)));
    return { ok: true as const, saved: false };
  }
  await db
    .insert(s.dailyReflections)
    .values({ userId, day, body: b.value })
    .onConflictDoUpdate({ target: [s.dailyReflections.userId, s.dailyReflections.day], set: { body: b.value, updatedAt: new Date() } });
  return { ok: true as const, saved: true };
}

export async function getDailyReflection(db: AppDatabase, userId: string, day: string): Promise<string | null> {
  if (!isCalendarDate(day)) return null;
  const [row] = await db.select({ body: s.dailyReflections.body }).from(s.dailyReflections).where(and(eq(s.dailyReflections.userId, userId), eq(s.dailyReflections.day, day))).limit(1);
  return row?.body ?? null;
}

export async function saveWeeklyReview(db: AppDatabase, userId: string, weekStart: string, raw: string) {
  if (!isCalendarDate(weekStart) || mondayOf(weekStart) !== weekStart) {
    return { ok: false as const, reason: "invalid_input" as const, field: "weekStart", message: "A weekly review starts on a Monday." };
  }
  const b = body(raw);
  if ("ok" in b) return b;
  if (b.value === null) {
    await db.delete(s.weeklyReviews).where(and(eq(s.weeklyReviews.userId, userId), eq(s.weeklyReviews.weekStart, weekStart)));
    return { ok: true as const, saved: false };
  }
  await db
    .insert(s.weeklyReviews)
    .values({ userId, weekStart, body: b.value })
    .onConflictDoUpdate({ target: [s.weeklyReviews.userId, s.weeklyReviews.weekStart], set: { body: b.value, updatedAt: new Date() } });
  return { ok: true as const, saved: true };
}

export async function saveMonthlyReview(db: AppDatabase, userId: string, monthStart: string, raw: string) {
  if (!isCalendarDate(monthStart) || !monthStart.endsWith("-01")) {
    return { ok: false as const, reason: "invalid_input" as const, field: "monthStart", message: "A monthly review starts on the first of the month." };
  }
  const b = body(raw);
  if ("ok" in b) return b;
  if (b.value === null) {
    await db.delete(s.monthlyReviews).where(and(eq(s.monthlyReviews.userId, userId), eq(s.monthlyReviews.monthStart, monthStart)));
    return { ok: true as const, saved: false };
  }
  await db
    .insert(s.monthlyReviews)
    .values({ userId, monthStart, body: b.value })
    .onConflictDoUpdate({ target: [s.monthlyReviews.userId, s.monthlyReviews.monthStart], set: { body: b.value, updatedAt: new Date() } });
  return { ok: true as const, saved: true };
}

export async function getWeeklyReview(db: AppDatabase, userId: string, weekStart: string): Promise<string | null> {
  const [row] = await db.select({ body: s.weeklyReviews.body }).from(s.weeklyReviews).where(and(eq(s.weeklyReviews.userId, userId), eq(s.weeklyReviews.weekStart, weekStart))).limit(1);
  return row?.body ?? null;
}

export async function getMonthlyReview(db: AppDatabase, userId: string, monthStart: string): Promise<string | null> {
  const [row] = await db.select({ body: s.monthlyReviews.body }).from(s.monthlyReviews).where(and(eq(s.monthlyReviews.userId, userId), eq(s.monthlyReviews.monthStart, monthStart))).limit(1);
  return row?.body ?? null;
}

export async function recentReflections(db: AppDatabase, userId: string, limit = 10) {
  const daily = await db.select({ day: s.dailyReflections.day, body: s.dailyReflections.body }).from(s.dailyReflections).where(eq(s.dailyReflections.userId, userId)).orderBy(desc(s.dailyReflections.day)).limit(limit);
  const weekly = await db.select({ day: s.weeklyReviews.weekStart, body: s.weeklyReviews.body }).from(s.weeklyReviews).where(eq(s.weeklyReviews.userId, userId)).orderBy(desc(s.weeklyReviews.weekStart)).limit(limit);
  return { daily, weekly };
}
