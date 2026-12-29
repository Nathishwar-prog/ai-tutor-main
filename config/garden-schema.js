import {
  pgTable,
  bigint,
  bigserial,
  integer,
  text,
  uuid,
  boolean,
  timestamp,
  index,
  primaryKey,
  foreignKey,
  unique,
  uniqueIndex,
  check,
  jsonb,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { usersTable } from "./schema";
const user = () =>
  integer("owner")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" });
const entity = () => ({
  owner: integer().notNull(),
  id: uuid().notNull().defaultRandom(),
});
const pair = (t) => [t.owner, t.id];
const pk = (t) => primaryKey({ columns: pair(t) });
const ref = (columns, foreignColumns) =>
  foreignKey({ columns, foreignColumns }).onDelete("cascade");
const instant = () => timestamp({ withTimezone: true }).notNull().defaultNow();
export const gardenPreferences = pgTable(
  "garden_preferences",
  {
    owner: user().primaryKey(),
    email_reminders: boolean().notNull().default(false),
    paused: boolean().default(false).notNull(),
    study_days: jsonb().notNull().default([1, 2, 3, 4, 5, 6, 0]),
    focus: jsonb().notNull().default([]),
    zone: text().notNull().default("UTC"),
    minutes: integer().notNull().default(10),
    reminders: boolean().notNull().default(false),
    study_time: text().notNull().default("18:00"),
    weekly_goal: integer().notNull().default(5),
  },
  (t) => [
    check(
      "garden_preferences_minutes_check",
      sql`${t.minutes} between 2 and 120`,
    ),
    check(
      "garden_preferences_weekly_goal_check",
      sql`${t.weekly_goal} between 1 and 100`,
    ),
  ],
);
export const gardenSubjects = pgTable(
  "garden_subjects",
  {
    ...entity(),
    owner: user(),
    name: text().notNull(),
    archived: boolean().notNull().default(false),
  },
  (t) => [pk(t), unique().on(t.owner, t.name)],
);
export const gardenSources = pgTable(
  "garden_sources",
  {
    ...entity(),
    subject: uuid().notNull(),
    version: integer().notNull().default(1),
    archived: boolean().notNull().default(false),
    updated: instant(),
    course_id: text(),
    lesson_id: text(),
  },
  (t) => [
    pk(t),
    ref([t.owner, t.subject], pair(gardenSubjects)),
    index("garden_recent").on(t.owner, t.archived, t.updated.desc()),
    uniqueIndex("garden_lesson").on(t.owner, t.course_id, t.lesson_id),
  ],
);
const source = () => ({
  owner: integer().notNull(),
  source: uuid().notNull(),
  version: integer().notNull(),
});
const versionKey = (t) => [t.owner, t.source, t.version];
export const gardenVersions = pgTable(
  "garden_versions",
  {
    ...source(),
    title: text().notNull(),
    body: text().notNull(),
    created: instant(),
    content_version: text(),
  },
  (t) => [
    primaryKey({ columns: versionKey(t) }),
    ref([t.owner, t.source], pair(gardenSources)),
  ],
);
export const gardenConcepts = pgTable(
  "garden_concepts",
  {
    ...entity(),
    owner: user(),
    name: text().notNull(),
    confirmed: boolean().notNull().default(false),
  },
  (t) => [pk(t), unique().on(t.owner, t.name)],
);
export const gardenLinks = pgTable(
  "garden_links",
  { ...source(), concept: uuid().notNull(), excerpt: text().notNull() },
  (t) => [
    primaryKey({ columns: [t.owner, t.concept, t.source, t.version] }),
    ref([t.owner, t.concept], pair(gardenConcepts)),
    ref(versionKey(t), versionKey(gardenVersions)),
    index("garden_link_sources").on(...versionKey(t)),
  ],
);

export const gardenSessions = pgTable(
  "garden_sessions",
  {
    owner: user(),
    id: uuid().notNull(),
    started: instant(),
    finished: timestamp({ withTimezone: true }),
    mode: text().notNull(),
  },
  (t) => [
    pk(t),
    index("garden_resume").on(t.owner, t.finished, t.started.desc()),
    check(
      "garden_sessions_mode_check",
      sql`${t.mode} in ('practice','review')`,
    ),
  ],
);
const sessionPair = (t) => [t.owner, t.session];
const questionKey = (t) => [...sessionPair(t), t.question];
const attempt = () => ({
  owner: integer().notNull(),
  session: uuid().notNull(),
  question: uuid().notNull(),
});
export const gardenQuestions = pgTable(
  "garden_questions",
  {
    ...source(),
    session: uuid().notNull(),
    id: uuid().notNull().defaultRandom(),
    position: integer().notNull(),
    subject: uuid().notNull(),
    concept: uuid().notNull(),
    snapshot: jsonb().notNull(),
  },
  (t) => [
    primaryKey({ columns: [...sessionPair(t), t.id] }),
    unique().on(...sessionPair(t), t.position),
    ref(sessionPair(t), pair(gardenSessions)),
    ref(
      [t.owner, t.concept, t.source, t.version],
      [
        gardenLinks.owner,
        gardenLinks.concept,
        gardenLinks.source,
        gardenLinks.version,
      ],
    ),
  ],
);
export const gardenAnswers = pgTable(
  "garden_answers",
  {
    ...attempt(),
    choice: integer().notNull(),
    confidence: integer().notNull(),
    correct: boolean().notNull(),
    answered: instant(),
  },
  (t) => [
    primaryKey({ columns: questionKey(t) }),
    ref(questionKey(t), [...sessionPair(gardenQuestions), gardenQuestions.id]),
    index("garden_history").on(t.owner, t.answered.desc()),
    check(
      "garden_answers_confidence_check",
      sql`${t.confidence} between 1 and 5`,
    ),
  ],
);
export const gardenEvents = pgTable(
  "garden_events",
  {
    ...attempt(),
    concept: uuid().notNull(),
    seq: bigserial({ mode: "number" }).notNull(),
    input: jsonb().notNull(),
    state: jsonb().notNull(),
  },
  (t) => [
    primaryKey({ columns: questionKey(t) }),
    ref(questionKey(t), questionKey(gardenAnswers)),
    index("garden_latest").on(t.owner, t.concept, t.seq.desc()),
  ],
);

export const gardenJobs = pgTable(
  "garden_jobs",
  {
    ...source(),
    id: uuid().notNull().defaultRandom(),
    concept: uuid(),
    created: instant(),
    kind: text().notNull(),
    status: text().notNull().default("working"),
    result: jsonb(),
  },
  (t) => [
    pk(t),
    ref(versionKey(t), versionKey(gardenVersions)),
    ref([t.owner, t.concept], pair(gardenConcepts)),
    index("garden_usage").on(t.owner, t.created.desc()),
  ],
);
export const gardenReports = pgTable(
  "garden_reports",
  { ...attempt(), reason: text().notNull() },
  (t) => [
    primaryKey({ columns: questionKey(t) }),
    ref(questionKey(t), questionKey(gardenAnswers)),
  ],
);

export const gardenReminders = pgTable(
  "garden_reminders",
  {
    owner: user(),
    day: text().notNull(),
    channel: text().notNull(),
    created: instant(),
    dismissed: boolean().notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.owner, t.day, t.channel] })],
);
export const gardenDeferrals = pgTable(
  "garden_deferrals",
  {
    owner: integer().notNull(),
    concept: uuid().notNull(),
    seq: bigint({ mode: "number" }).notNull(),
    until_day: text().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.owner, t.concept] }),
    ref([t.owner, t.concept], pair(gardenConcepts)),
  ],
);

export const gardenDays = pgTable(
  "garden_days",
  {
    owner: user(),
    day: text().notNull(),
    policy: jsonb().notNull(),
    planned: jsonb().notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.day] })],
);
export const gardenTasks = pgTable(
  "garden_tasks",
  {
    ...entity(),
    owner: user(),
    day: text().notNull(),
    activity: text().notNull(),
    item: jsonb().notNull(),
    session: uuid(),
    started: timestamp({ withTimezone: true }),
    finished: timestamp({ withTimezone: true }),
    evidence: jsonb(),
  },
  (t) => [
    pk(t),
    unique().on(t.owner, t.session),
    ref([t.owner, t.session], pair(gardenSessions)),
    uniqueIndex("garden_open_task")
      .on(t.owner, t.activity)
      .where(sql`${t.finished} is null`),
    index("garden_task_day").on(t.owner, t.day),
  ],
);

export const gardenRecall = pgTable(
  "garden_recall",
  {
    ...source(),
    id: uuid().notNull(),
    concept: uuid().notNull(),
    kind: text().notNull(),
    snapshot: jsonb().notNull(),
    hints: integer().notNull().default(0),
    created: instant(),
    submitted: timestamp({ withTimezone: true }),
    response: text(),
    feedback: jsonb(),
    reported: boolean().notNull().default(false),
  },
  (t) => [
    pk(t),
    ref(
      [t.owner, t.concept, t.source, t.version],
      [
        gardenLinks.owner,
        gardenLinks.concept,
        gardenLinks.source,
        gardenLinks.version,
      ],
    ),
    index("garden_recall_recent").on(t.owner, t.created.desc()),
  ],
);

export const gardenTargets = pgTable(
  "garden_targets",
  {
    owner: user(),
    id: uuid().notNull(),
    revision: integer().notNull(),
    spec: jsonb().notNull(),
    baseline: bigint({ mode: "number" }).notNull(),
    created: timestamp({ withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.id, t.revision] })],
);
export const gardenEdges = pgTable(
  "garden_edges",
  {
    owner: integer().notNull(),
    id: uuid().defaultRandom().notNull(),
    foundation: uuid().notNull(),
    topic: uuid().notNull(),
    kind: text().notNull(),
    suggested: boolean().notNull().default(false),
  },
  (t) => [
    pk(t),
    unique().on(t.owner, t.foundation, t.topic, t.kind),
    ref([t.owner, t.foundation], pair(gardenConcepts)),
    ref([t.owner, t.topic], pair(gardenConcepts)),
  ],
);
export const gardenDocuments = pgTable(
  "garden_documents",
  {
    owner: user(),
    id: uuid().defaultRandom().notNull(),
    digest: text().notNull(),
    filename: text().notNull(),
    original: text(),
    pages: jsonb().notNull(),
    saved: jsonb().notNull().default({}),
    created: instant(),
  },
  (t) => [pk(t), unique().on(t.owner, t.digest)],
);
export const gardenWork = pgTable(
  "garden_work",
  {
    owner: integer().notNull(),
    concept: uuid().notNull(),
    step: integer().notNull(),
    draft: text().notNull().default(""),
    hints: integer().notNull().default(0),
    history: jsonb().notNull().default([]),
  },
  (t) => [
    primaryKey({ columns: [t.owner, t.concept, t.step] }),
    ref([t.owner, t.concept], pair(gardenConcepts)),
  ],
);
export const gardenChoices = pgTable(
  "garden_choices",
  {
    owner: integer().notNull(),
    concept: uuid().notNull(),
    feedback: text().notNull(),
    until_day: text().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.owner, t.concept] }),
    ref([t.owner, t.concept], pair(gardenConcepts)),
  ],
);
