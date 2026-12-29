import { find, findSchema } from "./search.mjs";
import { steps, projectOps, project } from "./projects.mjs";
import { documentOps, documents } from "./documents.mjs";
import { edgeOps, edge } from "./edges.mjs";
import { targetOps, targets, studyDays } from "./targets.mjs";
import { recallOps, recall } from "./recall.mjs";
import { dailyOps, daily, perform } from "./daily.mjs";
import { growth, metrics, weekly } from "./progress.mjs";
import { aiOps, prepare } from "./ai.mjs";
import { local, planner, deliver, shift } from "./schedule.mjs";
import { practiceOps, practice } from "./practice.mjs";
import { z } from "zod";
export class Problem extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
const id = z.string().uuid(),
  name = z.string().trim().min(1).max(140),
  version = z.number().int().positive();
export const operations = {
  weekly: z
    .object({ weeksAgo: z.number().int().min(0).max(12).default(0) })
    .strict(),
  projects: z.object({ concept: id }).strict(),
  ...projectOps,
  find: findSchema,
  choose: z
    .object({
      concept: id,
      feedback: z.enum(["restore", "irrelevant", "easy", "hard"]),
    })
    .strict(),
  ...documentOps,
  ...edgeOps,
  ...targetOps,
  ...recallOps,
  ...dailyOps,
  ...aiOps,
  ...practiceOps,
  concept: z
    .object({ id: id.optional(), name, confirmed: z.boolean() })
    .strict(),
  detail: z.object({ id }).strict(),
  confirm: z
    .object({
      name,
      source: id,
      version,
      excerpt: z.string().trim().min(1).max(1500),
    })
    .strict(),
  link: z
    .object({
      id,
      source: id,
      version,
      excerpt: z.string().trim().min(1).max(1500),
    })
    .strict(),
  lesson: z.object({ lesson: z.string().regex(/^py-lesson-\d+$/) }).strict(),
  subject: z
    .object({ id: id.optional(), name, archived: z.boolean().default(false) })
    .strict(),
  save: z
    .object({
      id: id.optional(),
      version: version.optional(),
      subject: id,
      title: name,
      body: z.string().trim().min(1).max(20000),
    })
    .strict(),
  archive: z.object({ id, archived: z.boolean() }).strict(),
  read: z.object({ id, version: version.optional() }).strict(),
  library: z
    .object({
      search: z.string().max(120).default(""),
      archived: z.boolean().default(false),
      offset: z.number().int().min(0).max(100000).default(0),
    })
    .strict(),
  history: z
    .object({
      subject: id.optional(),
      concept: id.optional(),
      all: z.boolean().default(false),
      offset: z.number().int().nonnegative().default(0),
    })
    .strict(),
  dismiss: z.object({}).strict(),
  recover: z.object({}).strict(),
  home: z
    .object({
      offset: z.number().int().min(0).max(100000).default(0),
      days: z.union([z.literal(7), z.literal(28)]).default(7),
    })
    .strict(),
  preferences: z
    .object({
      paused: z.boolean().optional(),
      study_days: studyDays.optional(),
      focus: z.array(id).max(100).optional(),
      zone: z
        .string()
        .min(1)
        .max(80)
        .refine((value) => {
          try {
            new Intl.DateTimeFormat("en", { timeZone: value });
            return true;
          } catch {
            return false;
          }
        }, "Choose a valid time zone"),
      minutes: z.number().int().min(2).max(120),
      email_reminders: z.boolean().default(false),
      reminders: z.boolean(),
      study_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      weekly_goal: z.number().int().min(1).max(100),
    })
    .strict(),
};
export async function garden(db, user, input, options = {}) {
  const owner = Number(user?.id);
  if (!Number.isSafeInteger(owner) || owner < 1)
    throw new Problem("Sign in to continue", 401);
  const { action, ...fields } = input || {};
  if (typeof action !== "string" || !Object.hasOwn(operations, action))
    throw new Problem("Unknown operation");
  const parse = operations[action].safeParse(fields);
  if (!parse.success) {
    const issue = parse.error.issues[0];
    throw new Problem(
      (issue.path.join(".") || "Request") + " — " + issue.message,
    );
  }
  const a = parse.data;
  const transaction = (work) =>
    db.transaction(async (tx) => {
      const query = async (sql, ...args) =>
        (await tx.query(sql, [owner, ...args])).rows;
      const one = async (...args) => {
        const [row] = await query(...args);
        if (!row) throw new Problem("Item not found", 404);
        return row;
      };
      await query(
        "INSERT INTO garden_preferences(owner) VALUES($1) ON CONFLICT DO NOTHING",
      );
      const prefs = await one(
        "SELECT zone,minutes,reminders,study_time,weekly_goal,email_reminders,study_days,focus,paused FROM garden_preferences WHERE owner=$1 FOR UPDATE",
      );
      return work({ query, one, prefs });
    });
  const result = await transaction(async ({ query, one, prefs }) => {
    if (Object.hasOwn(aiOps, action))
      return prepare({ one, query, a, options, Problem, action });
    const now = options.now?.() ?? new Date(),
      clock = {
        ...local(now, prefs.zone),
        zone: prefs.zone,
        at: now.toISOString(),
      };
    const ctx = { action, a, query, one, clock, prefs, options, Problem };
    if (action === "projects")
      return query(
        "SELECT step,draft,hints,history FROM garden_work WHERE owner=$1 AND concept=$2",
        a.concept,
      );
    if (Object.hasOwn(projectOps, action)) return project(ctx);
    if (action === "choose") {
      await one(
        "SELECT id FROM garden_concepts WHERE owner=$1 AND id=$2",
        a.concept,
      );
      if (a.feedback === "restore")
        await query(
          "DELETE FROM garden_choices WHERE owner=$1 AND concept=$2",
          a.concept,
        );
      else
        await query(
          "INSERT INTO garden_choices(owner,concept,feedback,until_day) VALUES($1,$2,$3,$4) ON CONFLICT(owner,concept) DO UPDATE SET feedback=excluded.feedback,until_day=excluded.until_day",
          a.concept,
          a.feedback,
          shift(clock.day, 7),
        );
      return { saved: true };
    }
    if (action === "find") return find(ctx);
    if (Object.hasOwn(documentOps, action)) return documents(ctx);
    if (Object.hasOwn(edgeOps, action)) return edge(ctx);
    if (action === "weekly") return weekly(ctx);
    if (Object.hasOwn(targetOps, action)) return targets(ctx);
    if (Object.hasOwn(recallOps, action)) return recall(ctx);
    if (action === "today") return daily(ctx);
    if (Object.hasOwn(dailyOps, action)) return perform(ctx);
    if (action === "preferences" && a.focus?.length) {
      const ids = await query(
        "SELECT id FROM garden_subjects WHERE owner=$1 AND id=ANY($2::uuid[]) AND NOT archived",
        a.focus,
      );
      if (ids.length !== a.focus.length)
        throw new Problem("Select your active subjects only.");
    }
    if (action === "dismiss")
      return query(
        "UPDATE garden_reminders SET dismissed=true WHERE owner=$1 AND day=$2 AND channel='app'",
        clock.day,
      );
    if (action === "recover") {
      const plan = await planner(query, prefs, clock.day);
      if (plan.pending)
        throw new Problem("Finish the current review before rescheduling.");
      for (const [i, x] of plan.due.slice(plan.size).entries()) {
        await query(
          "INSERT INTO garden_deferrals(owner,concept,seq,until_day) VALUES($1,$2,$3,$4) ON CONFLICT(owner,concept) DO UPDATE SET seq=excluded.seq,until_day=excluded.until_day",
          x.concept,
          x.seq,
          shift(clock.day, 1 + Math.floor(i / plan.size)),
        );
      }
      return {};
    }
    if (action === "review") {
      const plan = await planner(query, prefs, clock.day);
      if (plan.pending) a.session = plan.pending;
      a.concepts = plan.due
        .slice(0, a.short ? 1 : plan.size)
        .map((x) => x.concept);
    }
    if (Object.hasOwn(practiceOps, action)) return practice(ctx);
    if (action === "preferences")
      return one(
        "UPDATE garden_preferences SET zone=$2,minutes=$3,reminders=$4,study_time=$5,weekly_goal=$6,email_reminders=$7,study_days=$8,focus=$9,paused=$10 WHERE owner=$1 RETURNING zone,minutes,reminders,study_time,weekly_goal,email_reminders,study_days,focus,paused",
        a.zone,
        a.minutes,
        a.reminders,
        a.study_time,
        a.weekly_goal,
        a.email_reminders,
        JSON.stringify(a.study_days ?? prefs.study_days),
        JSON.stringify(a.focus ?? prefs.focus),
        a.paused ?? prefs.paused,
      );
    if (action === "lesson") {
      const index = await options.course();
      const lesson = index.pages.get(a.lesson);
      if (lesson?.head.kind !== "lesson")
        throw new Problem("Lesson not found", 404);
      await one(
        "SELECT 1 FROM file_enrollments WHERE user_id=$1 AND course_id=$2",
        index.c.id,
      );
      const { id: subject } = await one(
        "INSERT INTO garden_subjects(owner,name) VALUES($1,'Python') ON CONFLICT(owner,name) DO UPDATE SET archived=false RETURNING id",
      );
      const row = await one(
        "INSERT INTO garden_sources(owner,subject,course_id,lesson_id) VALUES($1,$2,$3,$4) ON CONFLICT(owner,course_id,lesson_id) DO UPDATE SET archived=false RETURNING id,version",
        subject,
        index.c.id,
        a.lesson,
      );
      const [old] = await query(
        "SELECT content_version FROM garden_versions WHERE owner=$1 AND source=$2 AND version=$3",
        row.id,
        row.version,
      );
      if (old?.content_version !== index.version) {
        if (old) {
          row.version++;
          await query(
            "UPDATE garden_sources SET version=$3,updated=now() WHERE owner=$1 AND id=$2",
            row.id,
            row.version,
          );
        }
        await query(
          "INSERT INTO garden_versions(owner,source,version,title,body,content_version) VALUES($1,$2,$3,$4,$5,$6)",
          row.id,
          row.version,
          lesson.head.title,
          lesson.data.definition.slice(0, 1500),
          index.version,
        );
      }
      return one(
        "SELECT s.id,s.subject,s.lesson_id,v.title,v.body,v.version FROM garden_sources s JOIN garden_versions v ON v.owner=s.owner AND v.source=s.id AND s.version=v.version WHERE s.owner=$1 AND s.id=$2",
        row.id,
      );
    }
    if (action === "concept") {
      if (a.id)
        return one(
          "UPDATE garden_concepts SET name=$3,confirmed=$4 WHERE owner=$1 AND id=$2 RETURNING id,name,confirmed",
          a.id,
          a.name,
          a.confirmed,
        );
      return one(
        "INSERT INTO garden_concepts(owner,name,confirmed) VALUES($1,$2,$3) ON CONFLICT(owner,name) DO UPDATE SET confirmed=garden_concepts.confirmed OR excluded.confirmed RETURNING id,name,confirmed",
        a.name,
        a.confirmed,
      );
    }
    if (action === "confirm") {
      const row = await one(
        "INSERT INTO garden_concepts(owner,name,confirmed) VALUES($1,$2,true) ON CONFLICT(owner,name) DO UPDATE SET confirmed=true RETURNING id",
        a.name,
      );
      a.id = row.id;
    }
    if (action === "link" || action === "confirm") {
      await one(
        "SELECT id FROM garden_concepts WHERE owner=$1 AND id=$2",
        a.id,
      );
      const v = await one(
        "SELECT v.body FROM garden_sources s JOIN garden_versions v ON v.owner=s.owner AND v.source=s.id WHERE s.owner=$1 AND s.id=$2 AND v.version=$3 AND NOT s.archived AND s.version=v.version",
        a.source,
        a.version,
      );
      if (!v.body.includes(a.excerpt))
        throw new Problem("Select an exact passage from the saved source.");
      await query(
        "INSERT INTO garden_links(owner,concept,source,version,excerpt) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",
        a.id,
        a.source,
        a.version,
        a.excerpt,
      );
    }
    if (action === "detail" || action === "link" || action === "confirm") {
      const concept = await one(
        "SELECT id,name,confirmed FROM garden_concepts WHERE owner=$1 AND id=$2",
        a.id,
      );
      const links = await query(
        "SELECT l.source,l.version,l.excerpt,v.title,s.archived,s.version<>v.version AS previous,s.lesson_id FROM garden_links l JOIN garden_versions v USING(owner,source,version) JOIN garden_sources s ON s.owner=l.owner AND s.id=l.source WHERE l.owner=$1 AND l.concept=$2 ORDER BY v.created DESC",
        a.id,
      );
      return { ...concept, links };
    }
    if (action === "subject") {
      if (a.id)
        return one(
          "UPDATE garden_subjects SET name=$3,archived=$4 WHERE owner=$1 AND id=$2 RETURNING id",
          a.id,
          a.name,
          a.archived,
        );
      return one(
        "INSERT INTO garden_subjects(owner,name) VALUES($1,$2) ON CONFLICT(owner,name) DO UPDATE SET archived=false RETURNING id",
        a.name,
      );
    }
    if (action === "save") {
      await one(
        "SELECT id FROM garden_subjects WHERE owner=$1 AND id=$2 AND NOT archived",
        a.subject,
      );
      const row = a.id
        ? await one(
            "UPDATE garden_sources SET subject=$3,version=version+1,updated=now() WHERE owner=$1 AND id=$2 AND version=$4 AND lesson_id IS NULL AND NOT archived RETURNING id,version",
            a.id,
            a.subject,
            a.version ?? 0,
          )
        : await one(
            "INSERT INTO garden_sources(owner,subject) VALUES($1,$2) RETURNING id,version",
            a.subject,
          );
      await query(
        "INSERT INTO garden_versions(owner,source,version,title,body) VALUES($1,$2,$3,$4,$5)",
        row.id,
        row.version,
        a.title,
        a.body,
      );
      return row;
    }
    if (action === "archive")
      return one(
        "UPDATE garden_sources SET archived=$3 WHERE owner=$1 AND id=$2 RETURNING id",
        a.id,
        a.archived,
      );
    if (action === "read") {
      const note = await one(
        "SELECT s.id,s.subject,s.lesson_id,s.archived,v.title,v.body,v.version FROM garden_sources s JOIN garden_versions v ON v.owner=s.owner AND v.source=s.id AND v.version=coalesce($3::integer,s.version) WHERE s.owner=$1 AND s.id=$2",
        a.id,
        a.version ?? null,
      );
      return {
        ...note,
        related: await query(
          "SELECT c.id,c.name,c.confirmed FROM garden_links l JOIN garden_concepts c ON c.owner=l.owner AND c.id=l.concept WHERE l.owner=$1 AND l.source=$2 AND l.version=$3 ORDER BY c.name",
          note.id,
          note.version,
        ),
      };
    }
    if (action === "history")
      return (
        await query(
          "SELECT q.*,a.choice,a.correct,a.confidence,a.answered FROM garden_answers a JOIN garden_questions q ON q.owner=a.owner AND q.session=a.session AND q.id=a.question WHERE a.owner=$1 AND ($2 OR NOT a.correct) AND ($3::uuid IS NULL OR q.subject=$3) AND ($4::uuid IS NULL OR q.concept=$4) ORDER BY answered DESC,q.id LIMIT 11 OFFSET $5",
          a.all,
          a.subject ?? null,
          a.concept ?? null,
          a.offset,
        )
      ).map(({ snapshot, ...row }) => ({ ...row, ...snapshot }));
    const list = (search, archived, offset, limit) =>
      query(
        "SELECT s.id,s.subject,s.archived,s.version,v.title,left(v.body,140) AS excerpt FROM garden_sources s JOIN garden_versions v ON v.owner=s.owner AND v.source=s.id AND v.version=s.version WHERE s.owner=$1 AND s.archived=$2 AND strpos(lower(v.title||' '||v.body),lower($3))>0 ORDER BY s.updated DESC,s.id LIMIT $4 OFFSET $5",
        archived,
        search,
        limit,
        offset,
      );
    if (action === "library") return list(a.search, a.archived, a.offset, 21);
    const subjects = await query(
      "SELECT id,name,archived FROM garden_subjects WHERE owner=$1 ORDER BY name",
    );
    const concepts = await query(
      "SELECT id,name,confirmed,EXISTS(SELECT 1 FROM garden_links l JOIN garden_sources s ON s.owner=l.owner AND l.source=s.id AND l.version=s.version WHERE l.owner=c.owner AND l.concept=c.id AND NOT s.archived) AS linked,(SELECT CASE WHEN d.until_day>e.state->>'due' THEN e.state||jsonb_build_object('due',d.until_day,'reason','Moved to a lighter study day.') ELSE e.state END FROM garden_events e LEFT JOIN garden_deferrals d USING(owner,concept,seq) WHERE e.owner=c.owner AND e.concept=c.id ORDER BY seq DESC LIMIT 1) AS state FROM garden_concepts c WHERE owner=$1 ORDER BY name",
    );
    const sessions = await query(
      "SELECT id,mode,started,finished FROM garden_sessions WHERE owner=$1 ORDER BY finished DESC NULLS FIRST,started DESC,id LIMIT 21 OFFSET $2",
      a.offset,
    );
    for (const c of concepts) c.growth = growth(c.state);
    const plan = await planner(query, prefs, clock.day);
    return {
      choices: await query(
        "SELECT concept,feedback,until_day FROM garden_choices WHERE owner=$1 AND until_day>$2",
        clock.day,
      ),
      steps,
      work: await query(
        "SELECT concept,step,jsonb_array_length(history) AS submissions FROM garden_work WHERE owner=$1",
      ),
      documents: await query(
        "SELECT id,filename FROM garden_documents WHERE owner=$1 AND original IS NOT NULL ORDER BY created DESC",
      ),
      edges: await query(
        "SELECT id,foundation,topic,kind,suggested FROM garden_edges WHERE owner=$1 ORDER BY id",
      ),
      demo: [
        "learner@knowgrow.example.invalid",
        "starter@knowgrow.example.invalid",
        ...["consistent", "returning", "exam", "limited"].map(
          (x) => x + "@knowgrow.example.invalid",
        ),
      ].includes(user.email),
      reminder: await deliver(query, prefs, clock, plan),
      stats: await metrics(query, clock, a.days),
      attention: concepts
        .filter((c) => c.growth === "Needs attention")
        .map((c) => c.name),
      ai: !!options.model,
      jobs: options.model
        ? await query(
            "SELECT j.id,j.concept,c.name,j.kind,CASE WHEN j.status='working' AND j.created < now()-interval '1 minute' THEN 'expired' ELSE j.status END AS status FROM garden_jobs j JOIN garden_sources s ON s.id=j.source AND s.owner=j.owner AND s.version=j.version LEFT JOIN garden_concepts c ON c.owner=j.owner AND c.id=j.concept WHERE j.owner=$1 AND NOT s.archived AND j.kind='question' AND c.confirmed ORDER BY j.created DESC LIMIT 5",
          )
        : [],
      plan,
      prefs,
      subjects,
      concepts,
      recalls: await query(
        "SELECT id,kind,submitted,hints,snapshot->>'name' AS name FROM garden_recall WHERE owner=$1 ORDER BY created DESC LIMIT 12",
      ),
      sessions,
      offset: a.offset,
      recent: await list("", false, 0, 5),
    };
  });
  return typeof result === "function" ? result(transaction) : result;
}
