import { steps } from "./projects.mjs";
import { targets } from "./targets.mjs";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { planner, shift } from "./schedule.mjs";
import { practice } from "./practice.mjs";
const id = z.string().uuid();

export const dailyOps = {
  today: z
    .object({
      adjust: z.boolean().default(false),
      restart: z.boolean().optional(),
    })
    .strict(),
  begin: z.object({ id }).strict(),
  move: z.object({ id }).strict(),
  reflection: z
    .object({ id, text: z.string().trim().min(12).max(3000) })
    .strict(),
};
export function nextStudyDay(day, days) {
  for (let i = 1; i <= 7; i++) {
    const candidate = shift(day, i);
    if (days.includes(new Date(candidate).getUTCDay())) return candidate;
  }
}
export function fit(candidates, budget) {
  const chosen = [],
    seen = new Set();
  const sorted = candidates
    .slice()
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        Number(b.focus) - Number(a.focus) ||
        (a.due || "").localeCompare(b.due || "") ||
        a.key.localeCompare(b.key),
    );
  for (const c of sorted) {
    if (seen.has(c.key) || c.minutes > budget) continue;
    chosen.push(c);
    budget -= c.minutes;
    seen.add(c.key);
  }
  return chosen;
}
export async function candidates({ query, prefs, clock, options, goals = [] }) {
  const { day } = clock;
  const { due } = await planner(query, prefs, day);
  const queue = new Map(due.map((d) => [d.concept, d.state]));
  const links =
    await query(`SELECT DISTINCT ON(c.id) c.id,c.name,s.subject,l.source,l.version,v.title,
 (SELECT state FROM garden_events e WHERE e.owner=c.owner AND e.concept=c.id ORDER BY seq DESC LIMIT 1) AS state
 FROM garden_concepts c JOIN garden_links l ON c.owner=l.owner AND c.id=l.concept
 JOIN garden_sources s ON s.owner=l.owner AND s.id=l.source AND s.version=l.version
 JOIN garden_versions v ON v.owner=s.owner AND v.source=s.id AND v.version=s.version
 WHERE c.owner=$1 AND c.confirmed AND NOT s.archived ORDER BY c.id,v.created DESC,s.id`);
  const pool = [];
  for (const c of links) {
    const focus = prefs.focus.includes(c.subject);
    const state = queue.get(c.id),
      errors = c.state?.recent.filter((x) => !x).length || 0;
    const base = {
      key: "concept:" + c.id,
      concept: c.id,
      title: c.name,
      source: c.source,
      version: c.version,
      subject: c.subject,
      focus,
    };
    if (state)
      pool.push({
        ...base,
        kind: "review",
        minutes: 2,
        rank: state.due < day ? 0 : errors >= 2 ? 1 : 3,
        due: state.due,
        reason:
          (state.due < day
            ? "Overdue since " + state.due + ". "
            : "Due today. ") + state.reason,
      });
    else if (errors && c.state.due > day)
      pool.push({
        ...base,
        kind: "mistake",
        rank: errors >= 2 ? 1 : 4,
        minutes: 2,
        reason:
          errors +
          " incorrect in your last " +
          c.state.recent.length +
          " attempts. Practice before your next check.",
      });
    else if (!c.state)
      pool.push({
        ...base,
        kind: "new",
        rank: 5,
        minutes: 3,
        reason: "Try your first question on this linked concept.",
      });
  }

  for (const goal of goals) {
    for (const w of goal.work.filter((x) => x.date === day)) {
      const c = links.find((l) => l.id === w.id);
      if (!c) continue;
      let entry = pool.find((x) => x.concept === w.id);
      if (!entry && c.state?.due > day) {
        entry = {
          key: "concept:" + c.id,
          concept: c.id,
          title: c.name,
          source: c.source,
          version: c.version,
          subject: c.subject,
          kind: "target",
          minutes: 2,
          rank: 5,
          reason: "Practice a topic before your target date.",
        };
        pool.push(entry);
      }
      if (entry) {
        entry.rank = Math.min(entry.rank, 3 + goal.priority / 10);
        entry.reason += " Goal · " + goal.title + " by " + goal.deadline + ".";
      }
    }
  }
  if (options.course) {
    const index = await options.course();
    const enrolled = await query(
      "SELECT 1 FROM file_enrollments WHERE user_id=$1 AND course_id=$2",
      index.c.id,
    );
    if (enrolled.length) {
      const done = await query(
        "SELECT lesson_id FROM file_progress WHERE user_id=$1 AND course_id=$2 AND kind IN ('lesson','project')",
        index.c.id,
      );
      const next = [...index.pages].find(
        ([id, p]) =>
          p.head.kind === "lesson" &&
          (p.head.requires || []).every((r) =>
            done.some((x) => x.lesson_id === r),
          ) &&
          !done.some((x) => x.lesson_id === id),
      );
      if (next)
        pool.push({
          kind: "lesson",
          key: "lesson:" + next[0],
          lesson: next[0],
          course: index.c.id,
          title: next[1].head.title,
          rank: 5,
          focus: true,
          minutes: next[1].head.minutes || 5,
          reason:
            "Next unfinished Python lesson. Complete the lesson in the course.",
        });
    }
  }
  const notes = await query(
    `SELECT s.id,s.subject,s.version,v.title FROM garden_sources s JOIN garden_versions v ON s.owner=v.owner AND s.id=v.source AND s.version=v.version WHERE s.owner=$1 AND NOT s.archived AND NOT EXISTS (SELECT 1 FROM garden_tasks t WHERE t.owner=$1 AND t.finished IS NOT NULL AND t.activity='note:'||s.id||':'||s.version) ORDER BY s.updated DESC,s.id LIMIT 30`,
  );
  for (const n of notes)
    pool.push({
      kind: "note",
      key: "note:" + n.id + ":" + n.version,
      source: n.id,
      version: n.version,
      title: n.title,
      subject: n.subject,
      focus: prefs.focus.includes(n.subject),
      rank: 6,
      minutes: 3,
      reason: "Read this saved passage and write a takeaway in your own words.",
    });
  const work = await query(
    "SELECT concept,step,jsonb_array_length(history) AS n FROM garden_work WHERE owner=$1",
  );
  for (const c of links) {
    const rows = work.filter((x) => x.concept === c.id);
    if (!rows.length) continue;
    const step = steps.findIndex(
      (_, i) => !rows.some((r) => r.step === i && r.n),
    );
    if (step >= 0)
      pool.push({
        kind: "project",
        project: c.id,
        step,
        key: "work:" + c.id + ":" + step,
        title: c.name + " · " + steps[step][1],
        rank: 4,
        minutes: 5,
        reason: "Continue your project with the next unsubmitted challenge.",
      });
  }
  if (!pool.length)
    pool.push({
      kind: "capture",
      key: "capture",
      title: "Record one new idea",
      rank: 8,
      minutes: 2,
      reason:
        "Build a study library by saving a short note about something you learned.",
    });
  const foundations = await query(
    "SELECT DISTINCT foundation FROM garden_edges WHERE owner=$1 AND kind='requires' AND NOT suggested",
  );
  for (const entry of pool) {
    if (
      entry.concept &&
      foundations.some((x) => x.foundation === entry.concept) &&
      links.find((c) => c.id === entry.concept)?.state?.recent.at(-1) === false
    ) {
      entry.rank = Math.min(1, entry.rank);
      entry.reason = "Foundation check missed on this topic. " + entry.reason;
    }
  }
  return pool;
}
export async function perform(ctx) {
  const { one, query, a, action, clock, prefs, Problem } = ctx;
  const { day, at } = clock;
  const task = await one(
    "SELECT * FROM garden_tasks WHERE owner=$1 AND id=$2",
    a.id,
  );
  if (task.finished) return task;
  if (task.day !== day)
    throw new Problem("This activity moved. Refresh your plan.", 409);
  if (action === "move") {
    const tomorrow = nextStudyDay(day, prefs.study_days);
    return one(
      "UPDATE garden_tasks SET day=$3 WHERE owner=$1 AND id=$2 RETURNING *",
      a.id,
      tomorrow,
    );
  }
  const { item } = task;
  if (action === "reflection") {
    if (!task.started || !["capture", "note"].includes(item.kind))
      throw new Problem("Start the reading task first.");
    let evidence = { type: "written", text: a.text };
    if (item.kind === "capture") {
      const { id: subject } = await one(
        "INSERT INTO garden_subjects(owner,name) VALUES($1,'Daily learning') ON CONFLICT(owner,name) DO UPDATE SET archived=false RETURNING id",
      );
      const source = await one(
        "INSERT INTO garden_sources(owner,subject) VALUES($1,$2) RETURNING id",
        subject,
      );
      await query(
        "INSERT INTO garden_versions(owner,source,version,title,body) VALUES($1,$2,1,$3,$4)",
        source.id,
        "Study note · " + day,
        a.text,
      );
      evidence.source = source.id;
    } else
      await one(
        "SELECT 1 FROM garden_sources WHERE owner=$1 AND id=$2 AND version=$3 AND NOT archived",
        item.source,
        item.version,
      );
    return one(
      "UPDATE garden_tasks SET finished=$3,evidence=$4 WHERE owner=$1 AND id=$2 RETURNING *",
      task.id,
      at,
      JSON.stringify(evidence),
    );
  }
  let session = task.session;
  if (item.concept && !session) {
    if (item.kind === "review") {
      const { pending, due } = await planner(query, prefs, day);
      if (pending)
        throw new Problem(
          "Finish your open session in Revision before starting another review.",
          409,
        );
      if (!due.some((d) => d.concept === item.concept))
        throw new Problem("This check has moved. Adjust today's plan.", 409);
    }
    session = randomUUID();
    await practice({
      ...ctx,
      action: item.kind === "review" ? "review" : "start",
      a: { session, concepts: [item.concept] },
    });
  }
  return one(
    "UPDATE garden_tasks SET started=coalesce(started,$3),session=$4 WHERE owner=$1 AND id=$2 RETURNING *",
    task.id,
    at,
    session,
  );
}
export async function daily(ctx) {
  const { query, prefs, clock, options, a } = ctx;
  const { day } = clock;
  if (options.course)
    await query(`UPDATE garden_tasks t SET finished=f.completed_at,evidence=jsonb_build_object('type','lesson','lesson',f.lesson_id)
 FROM file_progress f WHERE t.owner=$1 AND f.user_id=t.owner AND t.item->>'course'=f.course_id AND t.item->>'lesson'=f.lesson_id AND f.kind='lesson' AND t.finished IS NULL AND f.completed_at>=t.started`);
  const [previous] = await query(
    "SELECT * FROM garden_days WHERE owner=$1 AND day=$2",
    day,
  );
  const rest = !prefs.study_days.includes(new Date(day).getUTCDay());
  const restart = a.restart ?? previous?.policy.restart ?? false;
  const policy = {
    version: 3,
    choices: await query(
      "SELECT concept,feedback,until_day FROM garden_choices WHERE owner=$1 AND until_day>$2 ORDER BY concept",
      day,
    ),
    zone: prefs.zone,
    minutes: restart ? Math.min(5, prefs.minutes) : prefs.minutes,
    days: prefs.study_days,
    focus: prefs.focus,
    rest,
    paused: prefs.paused,
    restart,
  };
  const rows = await query(
    "SELECT * FROM garden_tasks WHERE owner=$1 AND (finished IS NULL OR day=$2) ORDER BY day,id",
    day,
  );
  const fixed = rows.filter((t) => t.day === day && (t.finished || t.started));
  const reserved = new Set(
    [...fixed, ...rows.filter((t) => t.day > day)].map((t) => t.activity),
  );
  const goals = await targets(ctx);
  policy.goals = goals.map((g) => [g.id, g.revision]);
  const available = (await candidates({ ...ctx, goals })).filter((item) => {
    const choice = policy.choices.find(
      (c) => c.concept === (item.concept || item.project),
    );
    if (!choice) return true;
    if (choice.feedback === "irrelevant") return false;
    if (choice.feedback === "hard") {
      item.rank = Math.min(2, item.rank);
      item.reason += " You requested extra practice.";
    } else {
      item.rank += 4;
      item.reason += " Lower priority because you marked this easy.";
    }
    return true;
  });
  const prior = await query(
    "SELECT day,policy,planned FROM garden_days WHERE owner=$1 AND day BETWEEN $2 AND $3 ORDER BY day",
    shift(day, -27),
    day,
  );
  const missed = prior.filter(
    (p) =>
      p.day < day &&
      !p.policy.paused &&
      !p.policy.rest &&
      p.planned.some((id) => rows.some((t) => t.id === id && !t.finished)),
  ).length;
  const budget =
    rest || prefs.paused
      ? 0
      : policy.minutes - fixed.reduce((s, t) => s + t.item.minutes, 0);
  const pool = available.filter((x) => !reserved.has(x.key));
  for (const task of rows.filter(
    (t) =>
      !t.finished &&
      !reserved.has(t.activity) &&
      (t.day < day || t.item.carried),
  )) {
    const entry = pool.find((x) => x.key === task.activity);
    if (entry) {
      entry.carried = true;
      entry.rank = Math.min(entry.rank, entry.concept ? 2 : 4);
      entry.reason =
        "Carried forward. " + entry.reason.replace(/^Carried forward. /, "");
    } else if (task.started && task.session)
      pool.push({ ...task.item, rank: 0 });
  }
  if (
    budget >= 2 &&
    !pool.some((x) => x.minutes <= budget) &&
    !fixed.length &&
    !reserved.has("capture")
  )
    pool.push({
      kind: "capture",
      key: "capture",
      title: "Record one new idea",
      rank: 8,
      minutes: 2,
      reason: "A short note fits the time you have.",
    });

  const stable =
    previous &&
    !a.adjust &&
    a.restart === undefined &&
    Object.keys(policy).every(
      (k) => JSON.stringify(policy[k]) === JSON.stringify(previous.policy[k]),
    );
  const pinned = new Set(
    rows.filter((t) => previous?.planned.includes(t.id)).map((t) => t.activity),
  );
  const chosen = fit(
    stable ? pool.filter((x) => pinned.has(x.key)) : pool,
    budget,
  );
  const tasks = [...fixed];
  for (const item of chosen) {
    const [task] = await query(
      "INSERT INTO garden_tasks(owner,day,activity,item) VALUES($1,$2,$3,$4) ON CONFLICT(owner,activity) WHERE finished IS NULL DO UPDATE SET day=excluded.day,item=CASE WHEN garden_tasks.started IS NULL THEN excluded.item ELSE garden_tasks.item END RETURNING *",
      day,
      item.key,
      JSON.stringify(item),
    );
    tasks.push(task);
  }
  const planned = tasks.map((t) => t.id);
  policy.original = previous?.policy.original?.length
    ? previous.policy.original
    : planned;
  policy.missed = missed;
  const history = await query(
    "SELECT day,count(*)::int AS count FROM garden_tasks WHERE owner=$1 AND finished IS NOT NULL AND day BETWEEN $2 AND $3 GROUP BY day",
    shift(day, -27),
    day,
  );
  const calendar = Array.from({ length: 28 }, (_, i) => {
    const date = shift(day, i - 27),
      p =
        date === day ? { policy, planned } : prior.find((x) => x.day === date);
    return {
      day: date,
      count: history.find((x) => x.day === date)?.count || 0,
      planned: p?.planned.length || 0,
      rest: p?.policy.rest,
      paused: p?.policy.paused,
    };
  });
  await query(
    "INSERT INTO garden_days(owner,day,policy,planned) VALUES($1,$2,$3,$4) ON CONFLICT(owner,day) DO UPDATE SET policy=excluded.policy,planned=excluded.planned",
    day,
    JSON.stringify(policy),
    JSON.stringify(planned),
  );
  return {
    day,
    policy,
    tasks,
    calendar,
    longLesson: available.find(
      (x) => x.lesson && x.minutes > policy.minutes && !reserved.has(x.key),
    ),
    completed: tasks.filter((x) => x.finished).length,
  };
}
