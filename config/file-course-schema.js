import {
  pgTable,
  integer,
  text,
  uuid,
  boolean,
  jsonb,
  timestamp,
  index,
  primaryKey,
  foreignKey,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { usersTable } from "./schema";
const date = (name) =>
  timestamp(name, { withTimezone: true }).notNull().defaultNow();
const key = () => ({
  userId: integer("user_id").notNull(),
  courseId: text("course_id").notNull(),
});
const page = () => ({ ...key(), lessonId: text("lesson_id").notNull() });
const unit = () => ({
  ...page(),
  kind: text("kind").notNull(),
  itemId: text("item_id").notNull(),
});
const version = () => text("content_version").notNull();
const pair = (t) => [t.userId, t.courseId];
const item = (t) => [...pair(t), t.lessonId, t.kind, t.itemId];
export const fileEnrollments = pgTable(
  "file_enrollments",
  {
    ...key(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    contentVersion: version(),
    lastLesson: text("last_lesson"),
    enrolledAt: date("enrolled_at"),
    activeAt: date("active_at"),
  },
  (t) => [primaryKey({ columns: pair(t) })],
);
const enrollment = (t) =>
  foreignKey({
    columns: pair(t),
    foreignColumns: pair(fileEnrollments),
  }).onDelete("cascade");
export const fileProgress = pgTable(
  "file_progress",
  { ...unit(), contentVersion: version(), completedAt: date("completed_at") },
  (t) => [
    primaryKey({ columns: item(t) }),
    enrollment(t),
    check(
      "file_progress_kind_check",
      sql`${t.kind} in ('lesson','exercise','quiz','assessment','project','milestone')`,
    ),
  ],
);
export const fileDrafts = pgTable(
  "file_drafts",
  {
    ...page(),
    taskId: text("task_id").notNull(),
    contentVersion: version(),
    code: text().notNull(),
    updatedAt: date("updated_at"),
  },
  (t) => [
    primaryKey({ columns: [...pair(t), t.lessonId, t.taskId] }),
    enrollment(t),
  ],
);
export const fileAttempts = pgTable(
  "file_attempts",
  {
    ...unit(),
    requestId: uuid("request_id").notNull(),
    contentVersion: version(),
    submittedAt: date("submitted_at"),
    code: text(),
    answers: jsonb(),
    result: jsonb().notNull(),
    score: integer().notNull(),
    passed: boolean().notNull(),
  },
  (t) => [
    primaryKey({ columns: [...pair(t), t.requestId] }),
    enrollment(t),
    check(
      "file_attempts_kind_check",
      sql`${t.kind} in ('exercise','quiz','assessment')`,
    ),
    check("file_attempts_score_check", sql`${t.score} between 0 and 100`),
    index("file_attempts_lookup").on(
      ...pair(t),
      t.lessonId,
      t.itemId,
      t.submittedAt.desc(),
    ),
  ],
);
export const fileXp = pgTable(
  "file_xp",
  { ...unit(), points: integer().notNull(), awardedAt: date("awarded_at") },
  (t) => [
    primaryKey({ columns: item(t) }),
    foreignKey({
      columns: item(t),
      foreignColumns: item(fileProgress),
    }).onDelete("cascade"),
    check("file_xp_points_check", sql`${t.points}>0`),
  ],
);
export const fileEvents = pgTable(
  "file_events",
  {
    ...unit(),
    requestId: uuid("request_id").notNull(),
    contentVersion: version(),
    correct: boolean(),
    errorCategory: text("error_category"),
    activeSeconds: integer("active_seconds"),
    occurredAt: date("occurred_at"),
  },
  (t) => [
    primaryKey({ columns: [...pair(t), t.requestId, t.kind, t.itemId] }),
    enrollment(t),
    check(
      "file_events_kind_check",
      sql`${t.kind} in ('attempt','hint','active','complete')`,
    ),
    check(
      "file_events_active_seconds_check",
      sql`${t.activeSeconds} between 1 and 60`,
    ),
    index("file_events_expiry").on(t.occurredAt),
  ],
);
