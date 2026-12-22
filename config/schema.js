import { sql } from "drizzle-orm";
import { bigint, primaryKey, check, index, text, boolean, integer, json, jsonb, pgTable, varchar, timestamp, uuid, serial } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  age: integer().notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  subscriptionId: varchar({ length: 64 }),
  isOnboarded: boolean().default(false)
});


export const coursesTable = pgTable("courses", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  cid: varchar({ length: 255 }).notNull().unique(),
  name: varchar({ length: 255 }),
  description: varchar({ length: 1000 }),
  noOfChapters: integer().notNull(),
  includeVideo: boolean().default(false),
  level: varchar({ length: 50 }).notNull(),
  category: varchar({ length: 255 }),
  courseJson: json(),
  bannerImageUrl: varchar({ length: 1024 }).default(""),
  courseContent: json().default({}),
  userEmail: varchar({ length: 255 }).references(() => usersTable.email).notNull()
});

export const enrollCourseTable = pgTable('enrollCourse',{
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  cid: varchar({ length: 255 }).references(() => coursesTable.cid),
  userEmail: varchar({ length: 255 }).references(() => usersTable.email).notNull(),
  completedChapters: json(),
  enrolledAt: timestamp().defaultNow(),
  lastActivityAt: timestamp().defaultNow()
})

export const userActivityTable = pgTable('user_activity', {
  id: serial().primaryKey(),
  userEmail: varchar({ length: 255 }).notNull(),
  actionType: varchar({ length: 100 }).notNull(),
  title: varchar({ length: 500 }).notNull(),
  entityId: varchar({ length: 255 }),
  entityType: varchar({ length: 50 }),
  metadata: json(),
  createdAt: timestamp().notNull().defaultNow()
},t => [index("activity_inbox").on(t.userEmail,t.id)])

export const quizzesTable = pgTable('quizzes', {
  id: uuid().primaryKey().defaultRandom(),
  quizId: varchar({ length: 255 }).notNull().unique(),
  title: varchar({ length: 500 }).notNull(),
  description: varchar({ length: 1000 }),
  topic: varchar({ length: 255 }).notNull(),
  difficulty: varchar({ length: 50 }).notNull(),
  questionCount: integer().notNull(),
  schemaVersion: integer().notNull().default(2),
  quizData: jsonb().notNull(),
  userEmail: varchar({ length: 255 }).references(() => usersTable.email).notNull(),
  createdBy: varchar({ length: 255 }),
  createdAt: timestamp().notNull().defaultNow()
})

// Add achievements table for gamification
export const achievementsTable = pgTable('achievements', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: integer().references(() => usersTable.id).notNull(),
  achievementType: varchar({ length: 100 }).notNull(),
  achievementName: varchar({ length: 255 }).notNull(),
  description: varchar({ length: 500 }),
  earnedAt: timestamp().notNull().defaultNow(),
  points: integer().default(0)
},t => [index("achievement_inbox").on(t.userId,t.id)])

// Kept separate so application queries selecting users never expose credentials.
const instant = name => timestamp(name, { withTimezone: true });
export const authAccounts = pgTable("auth_accounts", {
  userId: integer("user_id").primaryKey().references(() => usersTable.id, { onDelete: "cascade" }),
  email: text().unique().notNull(),
  passwordHash: text("password_hash").notNull(),
  avatar: text(),
  mfaSecret: text("mfa_secret"),
  pendingSecret: text("pending_secret"),
  recoveryHashes: text("recovery_hashes").array().notNull().default(sql`'{}'`),
  lastOtp: bigint("last_otp", { mode: "number" }),
  verifiedAt: instant("verified_at").notNull().defaultNow(),
}, t => [check("auth_accounts_email_check", sql`${t.email} = lower(${t.email})`)]);

export const authSessions = pgTable("auth_sessions", {
  id: uuid().primaryKey(),
  userId: integer("user_id").notNull().references(() => authAccounts.userId, { onDelete: "cascade" }),
  tokenHash: text("token_hash").unique().notNull(),
  device: text().notNull(),
  createdAt: instant("created_at").notNull().defaultNow(),
  expiresAt: instant("expires_at").notNull(),
}, t => [index("auth_sessions_owner").on(t.userId), index("auth_sessions_expiry").on(t.expiresAt)]);

export const authChallenges = pgTable("auth_challenges", {
  email: text().notNull(),
  purpose: text().notNull(),
  ownerId: integer("owner_id").references(() => usersTable.id, { onDelete: "cascade" }),
  digest: text().notNull(),
  expiresAt: instant("expires_at").notNull(),
}, t => [primaryKey({ columns: [t.email, t.purpose], name: "auth_challenges_pkey" })]);

export const authAttempts = pgTable("auth_attempts", {
  bucket: text().primaryKey(),
  hits: integer().notNull(),
  expiresAt: instant("expires_at").notNull(),
});

export const learningReads = pgTable("learning_reads", {
  userId: integer("user_id").primaryKey().references(() => usersTable.id, {onDelete:"cascade"}),
  activityUntil: bigint("activity_until",{mode:"number"}).notNull().default(0),
  awardUntil: bigint("award_until",{mode:"number"}).notNull().default(0),
  seen: text().array().notNull().default(sql`'{}'`),
  revision: bigint("revision",{mode:"number"}).notNull().default(0),
});

export const htmlAttempts = pgTable("html_attempts",{
  userId: integer("user_id").notNull().references(()=>usersTable.id,{onDelete:"cascade"}),
  cid: varchar({length:255}).notNull().references(()=>coursesTable.cid,{onDelete:"cascade"}),
  chapter: integer().notNull(),
  code: text().notNull(),
  passedAt: instant("passed_at"),
  updatedAt: instant("updated_at").defaultNow().notNull()
},t=>[primaryKey({columns:[t.userId,t.cid,t.chapter]}),check("html_attempts_chapter_check",sql`${t.chapter} >= 0`),check("html_attempts_code_check",sql`length(${t.code}) <= 12000`)]);

export const courseDocuments=pgTable("course_documents",{
 cid:varchar({length:255}).primaryKey().references(()=>coursesTable.cid,{onDelete:"cascade"}),
 slug:varchar({length:255}).notNull().unique(),document:jsonb().notNull()
});
export const courseProgressV3=pgTable("course_progress_v3",{
 enrollmentId:integer("enrollment_id").primaryKey().references(()=>enrollCourseTable.id,{onDelete:"cascade"}),
 state:jsonb().notNull().default({})
});
