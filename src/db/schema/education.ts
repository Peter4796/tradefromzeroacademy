import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, timestamp, uniqueIndex, uuid, jsonb } from "drizzle-orm/pg-core";
import { users } from "./identity";

/**
 * Educational content stays in MDX (articles, lesson text). The database holds only structure, identifiers,
 * progress and attempts. Lesson text is not duplicated here.
 */
export const courses = pgTable("courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  status: text("status").notNull().default("planned"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("courses_slug_unique").on(t.slug),
  check("courses_status_valid", sql`${t.status} in ('planned','draft','published')`),
]);

export const courseModules = pgTable("course_modules", {
  id: uuid("id").primaryKey().defaultRandom(),
  courseId: uuid("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
}, (t) => [
  uniqueIndex("modules_course_position_unique").on(t.courseId, t.position),
  uniqueIndex("modules_course_slug_unique").on(t.courseId, t.slug),
]);

export const lessons = pgTable("lessons", {
  id: uuid("id").primaryKey().defaultRandom(),
  moduleId: uuid("module_id").notNull().references(() => courseModules.id, { onDelete: "cascade" }),
  /** Stable code from src/content/curriculum.ts, for example M03-L02. */
  code: text("code").notNull(),
  position: integer("position").notNull(),
  title: text("title").notNull(),
}, (t) => [
  uniqueIndex("lessons_code_unique").on(t.code),
  uniqueIndex("lessons_module_position_unique").on(t.moduleId, t.position),
]);

export const enrollments = pgTable("enrollments", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  courseId: uuid("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("enrollments_unique").on(t.userId, t.courseId)]);

export const lessonProgress = pgTable("lesson_progress", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  lessonId: uuid("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("lesson_progress_unique").on(t.userId, t.lessonId),
  check("lesson_progress_status_valid", sql`${t.status} in ('not_started','in_progress','completed')`),
  check("lesson_progress_completed_consistent", sql`(${t.status} = 'completed') = (${t.completedAt} is not null)`),
]);

export const quizAttempts = pgTable("quiz_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  /** Identifier of the quiz in the MDX source, for example "what-is-trading/knowledge-check". */
  quizId: text("quiz_id").notNull(),
  score: integer("score").notNull(),
  maxScore: integer("max_score").notNull(),
  answers: jsonb("answers").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("quiz_attempts_user_quiz_idx").on(t.userId, t.quizId),
  check("quiz_score_range", sql`${t.score} >= 0 and ${t.score} <= ${t.maxScore} and ${t.maxScore} > 0`),
]);
