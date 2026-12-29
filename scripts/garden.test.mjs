import { randomUUID } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { garden } from "../lib/garden/service.mjs";
async function fixture(t, options = {}) {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    "CREATE TABLE users(id integer PRIMARY KEY); INSERT INTO users VALUES(1),(2)",
  );
  const sql =
    (await readFile(
      new URL("../drizzle/0008_garden.sql", import.meta.url),
      "utf8",
    )) +
    "\n" +
    (await readFile(
      new URL("../drizzle/0009_study.sql", import.meta.url),
      "utf8",
    )) +
    (await readFile("drizzle/0010_tools.sql", "utf8"));
  await db.exec(sql);
  await db.exec(sql);
  return {
    db,
    call: (action, fields = {}, id = 1) =>
      garden(
        db,
        id ? { id: String(id) } : null,
        { action, ...fields },
        options,
      ),
  };
}
test("garden rejects anonymous and forged identity, persists preferences independently", async (t) => {
  const { call } = await fixture(t);
  await assert.rejects(call("home", {}, null), { status: 401 });
  const { prefs } = await call("home");
  await assert.rejects(call("preferences", { ...prefs, owner: 2 }), {
    status: 400,
  });
  await assert.rejects(call("preferences", { ...prefs, zone: "Mars/Earth" }), {
    status: 400,
  });
  const changed = { ...prefs, zone: "Asia/Kolkata", minutes: 24 };
  await call("preferences", changed);
  assert.deepEqual((await call("home")).prefs, changed);
  assert.deepEqual((await call("home", {}, 2)).prefs, prefs);
});

test("notes remain private and edits preserve archived evidence", async (t) => {
  const { call } = await fixture(t);
  const { id: subject } = await call("subject", { name: "Math" });
  const note = { subject, title: "Area", body: "Multiply length by width." };
  for (const body of [" ", "a".repeat(20001)])
    await assert.rejects(call("save", { ...note, body }), { status: 400 });
  const first = await call("save", note);
  const next = await call("save", {
    ...note,
    ...first,
    body: "Rectangle area.",
  });
  assert.equal((await call("read", first)).body, note.body);
  assert.equal((await call("read", { id: first.id })).version, 2);
  assert.equal((await call("library", { search: "RECTANGLE" })).length, 1);
  assert.deepEqual(await call("library", {}, 2), []);
  for (const [action, payload] of [
    ["subject", { id: subject, name: "Other" }],
    ["save", note],
    ["save", { ...note, ...next }],
    ["archive", { id: first.id, archived: true }],
    ["read", first],
  ])
    await assert.rejects(call(action, payload, 2), { status: 404 });
  await call("archive", { id: first.id, archived: true });
  assert.deepEqual((await call("home")).recent, []);
  assert.equal(
    (await call("library", { archived: true }))[0].title,
    note.title,
  );
  await call("archive", { id: first.id, archived: false });
  assert.equal((await call("home")).recent[0].id, first.id);
});

test("concepts require owned, current evidence and links survive archival without duplication", async (t) => {
  const { call } = await fixture(t);
  const subject = (await call("subject", { name: "Physics" })).id;
  const note = await call("save", {
    subject,
    title: "Force",
    body: "Force equals mass times acceleration.",
  });
  const { id } = await call("concept", { name: "Newton", confirmed: false });
  const link = {
    id,
    source: note.id,
    version: 1,
    excerpt: "mass times acceleration",
  };
  await assert.rejects(call("link", { ...link, excerpt: "speed" }), {
    status: 400,
  });
  await assert.rejects(call("detail", { id }, 2), { status: 404 });
  await assert.rejects(
    call("concept", { id, name: "Wrong", confirmed: true }, 2),
    { status: 404 },
  );
  const other = await call("concept", { name: "Mass", confirmed: false }, 2);
  await assert.rejects(call("link", { ...link, id: other.id }, 2), {
    status: 404,
  });
  await call("link", link);
  assert.equal((await call("link", link)).links.length, 1);
  await call("concept", { id, name: "Newton's second law", confirmed: true });
  assert.equal((await call("detail", { id })).confirmed, true);
  await call("archive", { id: note.id, archived: true });
  assert.equal((await call("detail", { id })).links[0].archived, true);
  await assert.rejects(call("link", link), { status: 404 });
});

async function seed(call) {
  const subject = (await call("subject", { name: "Astronomy" })).id;
  const n = await call("save", {
    subject,
    title: "Mars",
    body: "Mars has two moons.",
  });
  const ids = [];
  for (const name of ["Mars", "Moons"]) {
    const { id } = await call("concept", { name, confirmed: true });
    ids.push(id);
    await call("link", {
      id,
      source: n.id,
      version: 1,
      excerpt: "Mars has two moons.",
    });
  }
  return { ids, subject, n };
}
const manual = (link) =>
  link.name === "Mars"
    ? {
        prompt: "How many moons does Mars have?",
        options: ["One", "Two"],
        key: 1,
        explanation: "Two, Phobos and Deimos.",
      }
    : {
        prompt: "Which planet has Phobos?",
        options: ["Mars", "Venus"],
        key: 0,
        explanation: "Phobos orbits Mars.",
      };
test("quiz confidence, immutable snapshots, ownership, concurrent submissions and resume", async (t) => {
  const { call, db } = await fixture(t, { manual });
  const { ids, n, subject } = await seed(call);
  const session = randomUUID();
  const start = await call("start", { session, concepts: ids });
  assert.deepEqual(Object.keys(start.current).sort(), [
    "id",
    "options",
    "prompt",
  ]);
  assert.equal(start.results.length, 0);
  await assert.rejects(call("resume", { session }, 2), { status: 404 });
  await call("save", { ...n, subject, title: "Edited", body: "Updated note." });
  const a = { session, question: start.current.id, choice: 1, confidence: 5 };
  for (const confidence of [0, 6, 2.4, null])
    await assert.rejects(call("answer", { ...a, confidence }), { status: 400 });
  await assert.rejects(call("answer", { ...a, question: randomUUID() }), {
    status: 404,
  });
  await assert.rejects(call("answer", a, 2), { status: 404 });
  const [r, r2] = await Promise.all([call("answer", a), call("answer", a)]);
  assert.deepEqual(r, r2);
  assert.equal(r.score, 1);
  assert.equal(r.results[0].title, "Mars");
  assert.deepEqual(await call("resume", { session }), r);
  const end = await call("answer", { ...a, question: r.current.id });
  assert.equal(end.current, null);
  assert.equal(end.score, 1);
  await assert.rejects(call("answer", { ...a, choice: 0 }), { status: 409 });
  assert.equal((await db.query("SELECT * FROM garden_answers")).rows.length, 2);
});

test("notebook filters and retries retain original mistakes", async (t) => {
  const { call } = await fixture(t, { manual });
  const { ids, subject } = await seed(call);
  const session = randomUUID(),
    q = await call("start", { session, concepts: ids.slice(0, 1) });
  await call("answer", {
    session,
    question: q.current.id,
    choice: 0,
    confidence: 5,
  });
  await call("start", { session: randomUUID(), concepts: ids });
  const [m] = await call("history", { subject, concept: ids[0] });
  assert.equal(m.excerpt, "Mars has two moons.");
  assert.equal(m.confidence, 5);
  assert.deepEqual(await call("history", { concept: ids[1] }), []);
  assert.deepEqual(await call("history", { subject }, 2), []);
});

import { transition, local, deliver } from "../lib/garden/schedule.mjs";
test("review matrix, retries, calendar and repeated success", () => {
  const day = "2026-03-08";
  assert.equal(
    local(new Date("2026-03-08T04:59Z"), "America/New_York").day,
    "2026-03-07",
  );
  assert.equal(
    local(new Date("2026-03-08T07:00Z"), "America/New_York").time,
    "03:00",
  );
  for (const correct of [true, false])
    for (let confidence = 1; confidence <= 5; confidence++) {
      const input = { correct, confidence, mode: "review", day };
      const p = { due: day, stage: 2, count: 6 };
      const r = transition(p, input);
      assert.deepEqual(r, transition(p, input));
      assert.equal(r.stage, !correct ? 0 : confidence < 3 ? 2 : 3);
      assert.equal(r.mismatch, !correct && confidence > 3);
      assert.equal(
        r.due,
        correct && confidence >= 3 ? "2026-03-15" : "2026-03-09",
      );
      assert.equal(
        transition(p, { ...input, mode: "practice" }).stage,
        correct ? 2 : 0,
      );
    }
});
test("failed event rolls back score and completion", async (t) => {
  const { db, call } = await fixture(t, { manual });
  const { ids } = await seed(call);
  const session = randomUUID(),
    q = await call("start", { session, concepts: [ids[0]] });
  await db.exec("ALTER TABLE garden_events ADD CHECK(false)");
  await assert.rejects(
    call("answer", {
      session,
      question: q.current.id,
      choice: 1,
      confidence: 3,
    }),
  );
  assert.deepEqual(await call("resume", { session }), q);
});

test("due queue priority, overdue, stable resume and updated dates", async (t) => {
  let date = "2026-02-01";
  const { call, db } = await fixture(t, {
    manual,
    now: () => new Date(date + "T12:00Z"),
  });
  const { ids } = await seed(call);
  const session = randomUUID();
  let r = await call("start", { session, concepts: ids });
  for (const confidence of [2, 5])
    r = await call("answer", {
      session,
      question: r.current.id,
      choice: confidence === 2 ? 0 : 1,
      confidence,
    });
  assert.equal((await call("home")).plan.size, 0);
  date = "2026-02-07";
  const plan = (await call("home")).plan;
  assert.deepEqual(
    plan.due.map((x) => x.concept),
    ids.slice().reverse(),
  );
  const x = await call("review", { session: randomUUID(), short: true });
  assert.equal(x.total, 1);
  assert.deepEqual(await call("review", { session: randomUUID() }), x);
  const answer = {
    session: x.id,
    question: x.current.id,
    choice: 0,
    confidence: 4,
  };
  await call("answer", answer);
  await call("answer", answer);
  const home = await call("home");
  assert.equal(home.plan.size, 1);
  assert.equal(
    home.concepts.find((c) => c.id === ids[1]).state.due,
    "2026-02-08",
  );
  assert.equal((await db.query("SELECT * FROM garden_events")).rows.length, 3);
});

test("lesson reference requires enrollment and preserves prior excerpt", async (t) => {
  const lesson = "py-lesson-1";
  let version = "one";
  const { db, call } = await fixture(t, {
    course: async () => ({
      c: { id: "python" },
      version,
      pages: new Map([
        [
          lesson,
          {
            head: { kind: "lesson", title: "Python" },
            data: { definition: "Lesson " + version },
          },
        ],
      ]),
    }),
  });
  await db.exec(
    "CREATE TABLE file_enrollments(user_id int,course_id text);INSERT INTO file_enrollments VALUES(1,'python')",
  );
  await assert.rejects(call("lesson", { lesson }, 2), { status: 404 });
  const a = await call("lesson", { lesson });
  assert.deepEqual(await call("lesson", { lesson }), a);
  version = "two";
  const b = await call("lesson", { lesson });
  assert.equal(b.version, 2);
  assert.equal(
    (await call("read", { id: a.id, version: 1 })).body,
    "Lesson one",
  );
});

const suggestion = { name: "Orbits", excerpt: "Mars has two moons." };
test("generation requires consent and exact owned evidence, hides keys and supports reports", async (t) => {
  let response = suggestion;
  const { call, db } = await fixture(t, { model: async () => response });
  const { n } = await seed(call);
  const fields = { source: n.id, version: 1, consent: true };
  await assert.rejects(call("generate", { ...fields, consent: false }));
  await assert.rejects(call("generate", fields, 2), { status: 404 });
  const idea = await call("generate", fields);
  const c = await call("confirm", idea);
  const input = { ...fields, concept: c.id };
  const valid = { ...manual({ name: "Mars" }), excerpt: "two moons" };
  for (response of [
    {},
    { ...valid, key: 5 },
    { ...valid, excerpt: "Venus" },
    { ...valid, options: ["one", "One"] },
  ])
    await assert.rejects(call("generate", input), { status: 502 });
  response = valid;
  const job = await call("generate", input);
  assert.equal(job.key, undefined);
  await assert.rejects(call("generate", input), { status: 409 });
  const session = randomUUID();
  const q = await call("start", { session, concepts: [c.id], job: job.id });
  assert.equal(q.current.prompt, valid.prompt);
  assert.equal(q.current.key, undefined);
  const report = { session, question: q.current.id, reason: "Ambiguous" };
  await assert.rejects(call("report", report));
  await call("answer", {
    session,
    question: q.current.id,
    choice: 0,
    confidence: 2,
  });
  await call("report", report);
  await call("report", report);
  assert.equal((await db.query("SELECT * FROM garden_reports")).rows.length, 1);
  await db.exec(
    "INSERT INTO garden_jobs(owner,source,version,kind) SELECT owner,source,version,kind FROM garden_jobs CROSS JOIN generate_series(1,4)",
  );
  await assert.rejects(call("generate", fields), { status: 429 });
});

test("isolated grounded tutor keeps conversations separate from evidence", async (t) => {
  let seen,
    fail = false;
  const { call } = await fixture(t, {
    manual,
    model: async (_, data) => {
      seen = data;
      if (fail) throw Error();
      return { reply: "What orbits Mars?" };
    },
  });
  const { ids, n } = await seed(call);
  const session = randomUUID();
  const q = await call("start", { session, concepts: [ids[0]] });
  await call("answer", {
    session,
    question: q.current.id,
    choice: 0,
    confidence: 5,
  });
  const before = (await call("home")).concepts;
  const thread = { source: n.id, version: 1, concept: ids[0] };
  const input = {
    ...thread,
    mode: "mistake",
    question: q.current.id,
    consent: true,
  };
  await assert.rejects(call("tutor", input, 2), { status: 404 });
  await assert.rejects(call("tutor", { ...input, concept: ids[1] }), {
    status: 404,
  });
  await call("tutor", input);
  assert.equal(seen.mistake.chosen, "One");
  assert.equal(seen.passage, "Mars has two moons.");
  await call("tutor", { ...input, mode: "viva", message: "Tell me more" });
  assert.equal(seen.conversation.length, 1);
  fail = true;
  await assert.rejects(call("tutor", input), { status: 502 });
  assert.equal((await call("thread", thread)).length, 2);
  assert.deepEqual(await call("thread", thread, 2), []);
  assert.deepEqual((await call("home")).concepts, before);
});

test("progress filters dates and separates recent error from urgency", async (t) => {
  let date = "2026-03-01";
  const { call } = await fixture(t, {
    manual,
    now: () => new Date(date + "T14:00Z"),
  });
  const { ids } = await seed(call);
  const initial = await call("home");
  assert.equal(initial.stats.total, 0);
  assert.equal(initial.concepts[0].growth, "Seed");
  const session = randomUUID();
  const q = await call("start", { session, concepts: [ids[0]] });
  await call("answer", {
    session,
    question: q.current.id,
    choice: 0,
    confidence: 4,
  });
  const home = await call("home");
  assert.equal(home.stats.mismatches, 1);
  assert.equal(home.stats.right_count, 0);
  assert.deepEqual(home.attention, ["Mars"]);
  assert.equal(home.plan.size, 0);
  date = "2026-03-09";
  assert.equal((await call("home")).stats.total, 0);
  assert.equal((await call("home", { days: 28 })).stats.total, 1);
});

test("reminder time, dismissal, opt out, retry and recovery preserve evidence", async (t) => {
  let date = "2026-05-01T09:00Z";
  const { call, db } = await fixture(t, { manual, now: () => new Date(date) });
  const { ids } = await seed(call);
  const session = randomUUID();
  let q = await call("start", { session, concepts: ids });
  for (let i = 0; i < 2; i++)
    q = await call("answer", {
      session,
      choice: 0,
      confidence: 5,
      question: q.current.id,
    });
  const prefs = {
    ...(await call("home")).prefs,
    zone: "Asia/Kolkata",
    minutes: 2,
    reminders: true,
    email_reminders: true,
    study_time: "15:00",
  };
  await call("preferences", prefs);
  date = "2026-05-05T09:29Z";
  assert.equal((await call("home")).reminder, false);
  date = "2026-05-05T09:30Z";
  const h = await call("home");
  assert.equal(h.reminder, true);
  await call("home");
  assert.equal(
    (await db.query("SELECT * FROM garden_reminders")).rows.length,
    1,
  );
  await call("dismiss");
  assert.equal((await call("home")).reminder, false);
  const send = (fn) =>
    db.transaction((tx) =>
      deliver(
        async (sql, ...args) => (await tx.query(sql, [1, ...args])).rows,
        prefs,
        local(new Date(date), prefs.zone),
        h.plan,
        "email",
        fn,
      ),
    );
  await assert.rejects(
    send(async () => {
      throw Error();
    }),
  );
  assert.equal(await send(async () => {}), true);
  assert.equal(await send(async () => assert.fail()), false);
  await call("recover");
  const next = await call("home");
  assert.equal(next.plan.due.length, 1);
  assert.equal(next.stats.total, 2);
  await call("preferences", { ...prefs, reminders: false });
  date = "2026-05-06T10:00Z";
  const later = await call("home");
  assert.equal(later.plan.due.length, 2);
  assert.equal(later.reminder, false);
});

test("successive due days reach the cap, then unsuccessful reviews reset spacing", () => {
  let state = transition(null, {
    day: "2026-01-01",
    correct: true,
    confidence: 4,
    mode: "practice",
  });
  for (const expected of [
    "2026-01-04",
    "2026-01-08",
    "2026-01-15",
    "2026-01-29",
    "2026-02-12",
  ]) {
    state = transition(state, {
      day: state.due,
      correct: true,
      confidence: 3,
      mode: "review",
    });
    assert.equal(state.due, expected);
  }
  assert.equal(state.recent.length, 5);
  assert.equal(state.stage, 4);
  for (const day of ["2026-02-12", "2026-02-13"]) {
    state = transition(state, {
      day,
      correct: false,
      confidence: 5,
      mode: "review",
    });
    assert.equal(state.stage, 0);
  }
  assert.equal(state.due, "2026-02-14");
  assert.equal(state.count, 8);
});
test("old sessions remain available and ordering uses stable identifiers", async (t) => {
  const { call, db } = await fixture(t, {
    manual,
    now: () => new Date("2026-04-01T12:00Z"),
  });
  const { ids } = await seed(call);
  for (let i = 0; i < 21; i++)
    await call("start", { session: randomUUID(), concepts: ids });
  const first = await call("home");
  const next = await call("home", { offset: 20 });
  assert.equal(first.sessions[20].id, next.sessions[0].id);
  assert.equal(
    (await call("resume", { session: next.sessions[0].id })).total,
    2,
  );
  const session = first.sessions[0].id;
  for (let i = 0; i < 2; i++) {
    const q = await call("resume", { session });
    await call("answer", {
      session,
      question: q.current.id,
      choice: i,
      confidence: 4,
    });
  }
  await db.exec(
    "UPDATE garden_events SET state=jsonb_set(state,'{due}',to_jsonb('2026-03-31'::text))",
  );
  assert.deepEqual(
    (await call("home")).plan.due.map((x) => x.concept),
    ids.slice().sort(),
  );
});
test("AI unavailable, cancelled and stale-source jobs leave no question", async (t) => {
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const { call } = await fixture(t, options);
  const { ids, n, subject } = await seed(call);
  const input = { source: n.id, version: 1, consent: true, concept: ids[0] };
  await assert.rejects(call("generate", input), { status: 503 });
  const reply = { ...manual({ name: "Mars" }), excerpt: "two moons" };
  options.model = async () => {
    abort.abort();
    return reply;
  };
  await assert.rejects(call("generate", input), { status: 502 });
  assert.equal((await call("home")).jobs[0].status, "failed");
  delete options.signal;
  options.model = async () => {
    await call("save", {
      ...n,
      subject,
      title: "New",
      body: "Updated content",
    });
    return reply;
  };
  await assert.rejects(call("generate", input), { status: 404 });
  assert.equal((await call("home")).jobs.length, 0);
});

import { fit } from "../lib/garden/daily.mjs";
test("daily plan stays within budget, serializes duplicate generation and requires real evidence", async (t) => {
  const { call } = await fixture(t, {
    manual,
    now: () => new Date("2026-05-02T00:01Z"),
  });
  const prefs = (await call("home")).prefs;
  await call("preferences", { ...prefs, zone: "America/New_York", minutes: 3 });
  const [p, r] = await Promise.all([call("today"), call("today")]);
  assert.deepEqual(p, r);
  assert.equal(p.day, "2026-05-01");
  assert.equal(p.tasks.length, 1);
  const { id } = p.tasks[0];
  await assert.rejects(call("begin", { id }, 2));
  await assert.rejects(
    call("reflection", { id, text: "This should not be accepted." }),
  );
  await call("begin", { id });
  await call("reflection", { id, text: "The Moon orbits Earth." });
  const { ids, subject } = await seed(call);
  await call("preferences", {
    ...prefs,
    zone: "America/New_York",
    minutes: 8,
    focus: [subject],
  });
  const next = await call("today", { adjust: true });
  assert.equal(next.completed, 1);
  assert.equal(next.tasks[0].id, id);
  assert.equal(next.tasks.length, 3);
  const task = next.tasks.find((x) => ids.includes(x.item.concept));
  const { session } = await call("begin", { id: task.id });
  assert.equal((await call("begin", { id: task.id })).session, session);
  const q = await call("resume", { session });
  await call("answer", {
    session,
    question: q.current.id,
    choice: 0,
    confidence: 4,
  });
  assert.equal((await call("today")).completed, 2);
  await assert.rejects(call("preferences", { ...prefs, focus: [subject] }, 2));
});
test("large queues favor overdue work, respect time and avoid repeated tasks", () => {
  const tasks = Array.from({ length: 250 }, (_, i) => ({
    key: String(i),
    rank: i === 200 ? 0 : 4,
    minutes: 2,
  }));
  for (const time of [2, 5, 10, 120]) {
    const plan = fit([...tasks, ...tasks], time);
    assert.equal(plan.length, Math.floor(time / 2));
    assert.equal(plan[0].key, "200");
    assert.equal(new Set(plan.map((x) => x.key)).size, plan.length);
  }
});

test("restart, rest days, paused plans, rescheduling and preserved activity", async (t) => {
  let day = "2026-05-04";
  const { call } = await fixture(t, {
    manual,
    now: () => new Date(day + "T12:00Z"),
  });
  await seed(call);
  const prefs = (await call("home")).prefs;
  await call("preferences", {
    ...prefs,
    study_days: [1, 2, 3, 4, 5],
    minutes: 12,
  });
  const first = await call("today");
  const later = await call("move", { id: first.tasks[0].id });
  assert.equal(later.day, "2026-05-05");
  assert.ok(!(await call("today")).tasks.some((t) => t.id === later.id));
  day = "2026-05-05";
  const next = await call("today");
  assert.ok(next.policy.missed);
  day = "2026-05-09";
  const rest = await call("today");
  assert.equal(rest.tasks.length, 0);
  assert.equal(rest.policy.rest, true);
  day = "2026-05-11";
  await call("preferences", { ...prefs, paused: true });
  assert.equal((await call("today")).tasks.length, 0);
  await call("preferences", { ...prefs, paused: false });
  const restart = await call("today", { restart: true });
  assert.ok(restart.policy.missed >= 2);
  assert.ok(restart.tasks.reduce((a, t) => a + t.item.minutes, 0) <= 5);
  assert.deepEqual(
    restart.tasks.map((x) => x.id),
    (await call("today", { restart: true })).tasks.map((x) => x.id),
  );
  const task = restart.tasks[0];
  const { session } = await call("begin", { id: task.id });
  const q = await call("resume", { session });
  await call("answer", {
    session,
    question: q.current.id,
    choice: 0,
    confidence: 3,
  });
  assert.equal((await call("today")).completed, 1);
  day = "2026-05-12";
  const fresh = await call("today");
  assert.equal(fresh.calendar.at(-2).count, 1);
  assert.equal(fresh.policy.restart, false);
  assert.ok(fresh.calendar.some((x) => x.rest));
});

test("teach-back preserves hints and refuses unsupported feedback without changing evidence", async (t) => {
  let output;
  const seen = [];
  const { call } = await fixture(t, {
    model: async (_, data) => {
      seen.push(data);
      if (!output) throw Error();
      return output;
    },
  });
  const { ids } = await seed(call),
    id = randomUUID();
  const before = (await call("home")).concepts;
  const start = await call("recallStart", {
    id,
    concept: ids[0],
    kind: "teach",
  });
  assert.equal(start.excerpt, undefined);
  await assert.rejects(
    call("recallStart", { id, concept: ids[0], kind: "teach" }, 2),
  );
  await assert.rejects(call("recallHint", { id, level: 2 }));
  await call("recallHint", { id, level: 1 });
  await call("recallHint", { id, level: 1 });
  assert.equal((await call("recallRead", { id })).hints.length, 1);
  await assert.rejects(call("recallSubmit", { id, text: "  " }));
  const r = await call("recallSubmit", { id, text: "Mars has one moon." });
  assert.ok(r.comparison[0].absent.includes("two"));
  const ask = { id, consent: true };
  await assert.rejects(call("recallFeedback", ask, 2));
  await assert.rejects(call("recallFeedback", ask), { status: 502 });
  const valid = {
    covered: [],
    missing: [0],
    concerns: [{ claim: "one moon", quote: "Mars has two moons." }],
    uncertain: false,
  };
  for (output of [
    {},
    { ...valid, missing: [7] },
    { ...valid, concerns: [{ claim: "one moon", quote: "unsupported" }] },
  ])
    await assert.rejects(call("recallFeedback", ask), { status: 502 });
  output = valid;
  const result = await call("recallFeedback", ask);
  assert.deepEqual(result.feedback, valid);
  assert.equal(seen[0].excerpt, "Mars has two moons.");
  assert.ok((await call("recallReport", { id })).reported);
  for (const text of ["Mars", "Mars has two moons."]) {
    const next = randomUUID();
    await call("recallStart", { id: next, kind: "short", concept: ids[0] });
    const response = await call("recallSubmit", { id: next, text });
    assert.equal(response.comparison[0].absent.length === 0, text !== "Mars");
  }
  assert.deepEqual((await call("home")).concepts, before);
});

test("practice pools rotate, attribute concepts and limit repeated proof", async (t) => {
  let day = "2026-02-01";
  const { call, db } = await fixture(t, {
    now: () => new Date(day + "T09:00Z"),
  });
  const { ids } = await seed(call);
  const start = (mode = "mixed") =>
    call("start", { mode, concepts: [...ids, ids[0]], session: randomUUID() });
  const first = await start();
  assert.equal(first.total, 2);
  const next = await start();
  assert.notEqual(next.current.prompt, first.current.prompt);
  const answer = async (q, wrong = false) => {
    const { key } = (
      await db.query("SELECT snapshot FROM garden_questions WHERE id=$1", [
        q.current.id,
      ])
    ).rows[0].snapshot;
    return call("answer", {
      session: q.id,
      question: q.current.id,
      choice: wrong ? 1 - (key % 2) : key,
      confidence: 5,
    });
  };
  const r = await answer(first, true);
  assert.equal(r.results[0].concept, ids[0]);
  assert.equal((await start("weak")).total, 1);
  await assert.rejects(start("due"));
  day = "2026-02-02";
  assert.equal((await start("due")).total, 1);
  for (let i = 0; i < 6; i++) await start();
  assert.ok((await start()).exposure.times > 0);
  const { transition } = await import("../lib/garden/schedule.mjs");
  for (const flags of [{ repeated: true }, { immediate: true }])
    assert.equal(
      transition(
        { due: day, stage: 1 },
        { day, correct: true, confidence: 5, mode: "review", ...flags },
      ).stage,
      1,
    );
});

test("targets share capacity, respect local rest days and preserve revisions", async (t) => {
  const { call } = await fixture(t, {
    now: () => new Date("2026-05-04T01:00Z"),
  });
  const { ids } = await seed(call);
  const g = {
    id: randomUUID(),
    revision: 0,
    title: "Exam",
    deadline: "2026-05-03",
    days: [0, 1],
    priority: 2,
    concepts: ids,
  };
  await assert.rejects(call("target", g));
  await call("preferences", {
    ...(await call("home")).prefs,
    zone: "America/New_York",
    study_days: [0],
    minutes: 3,
  });
  await call("target", g);
  await call("target", g);
  await assert.rejects(call("target", { ...g, deadline: "2026-05-05" }, 2));
  assert.equal((await call("targets"))[0].shortfall, 1);
  await call("target", {
    ...g,
    id: randomUUID(),
    priority: 1,
    concepts: ids.slice(1),
  });
  assert.equal((await call("targets"))[0].priority, 1);
  const p = await call("today");
  assert.equal(p.tasks.length, 1);
  assert.match(p.tasks[0].item.reason, /Exam/);
  assert.equal((await call("today")).tasks[0].id, p.tasks[0].id);
  await call("target", {
    ...g,
    revision: 1,
    deadline: "2026-05-10",
    concepts: ids.slice(0, 1),
  });
  assert.equal((await call("targets"))[1].work[0].date, "2026-05-10");
  await assert.rejects(call("target", { ...g, revision: 1 }), { status: 409 });
  assert.deepEqual(await call("targets", {}, 2), []);
});

test("weekly uses local Monday, retries and private denominators without AI", async (t) => {
  let now = "2026-05-04T01:00Z";
  const { call } = await fixture(t, {
    manual,
    now: () => new Date(now),
    model: () => {
      throw Error("offline");
    },
  });
  const { ids } = await seed(call);
  await call("preferences", {
    ...(await call("home")).prefs,
    zone: "America/New_York",
  });
  const attempt = async () => {
    const q = await call("start", {
      session: randomUUID(),
      concepts: [ids[0]],
    });
    const a = {
      session: q.id,
      question: q.current.id,
      choice: 0,
      confidence: 5,
    };
    await call("answer", a);
    await call("answer", a);
  };
  await attempt();
  now = "2026-05-04T05:00Z";
  assert.equal((await call("weekly")).total, 0);
  assert.equal((await call("weekly", { weeksAgo: 1 })).total, 1);
  await attempt();
  await attempt();
  const r = await call("weekly");
  assert.deepEqual(
    [
      r.start,
      r.total,
      r.correct,
      r.mismatches,
      r.retries,
      r.recurring.length,
      r.scheduled,
    ],
    ["2026-05-04", 2, 0, 2, 1, 1, 0],
  );
  assert.equal((await call("weekly", {}, 2)).total, 0);
});

test("lesson planning honors enrollment, duration, prerequisites and course evidence", async (t) => {
  const { call, db } = await fixture(t, {
    now: () => new Date("2026-05-04T10:00Z"),
    course: async () => ({
      c: { id: "python" },
      pages: new Map([
        [
          "locked",
          {
            head: {
              kind: "lesson",
              requires: ["intro"],
              minutes: 4,
              title: "Locked",
            },
          },
        ],
        [
          "intro",
          {
            head: { kind: "lesson", requires: [], minutes: 70, title: "Intro" },
          },
        ],
      ]),
    }),
  });
  await db.exec(await readFile("drizzle/0007_file_courses.sql", "utf8"));
  await db.exec(
    "INSERT INTO file_enrollments(user_id,course_id,content_version) VALUES(1,'python','1'),(2,'python','1')",
  );
  assert.equal((await call("today")).longLesson.lesson, "intro");
  await call("preferences", { ...(await call("home")).prefs, minutes: 75 });
  const p = await call("today");
  assert.equal(p.tasks.length, 1);
  assert.equal(p.tasks[0].item.title, "Intro");
  await call("begin", { id: p.tasks[0].id });
  const mark = (owner) =>
    db.query(
      "INSERT INTO file_progress(user_id,course_id,lesson_id,kind,item_id,content_version,completed_at) VALUES($1,'python','intro','lesson','intro','1','2026-05-04T10:30Z')",
      [owner],
    );
  await mark(2);
  assert.equal((await call("today")).completed, 0);
  await mark(1);
  assert.equal((await call("today")).completed, 1);
});
test("large passage pool avoids duplicate prompts even for a shared source", async (t) => {
  const { call } = await fixture(t);
  const { subject, ids } = await seed(call);
  const body =
    "Mercury Venus Earth Mars Jupiter Saturn Uranus Neptune Pluto Ceres Europa Callisto Ganymede Titan Triton Ariel Charon Deimos Phobos Miranda Eris Haumea Oberon Enceladus";
  const n = await call("save", { subject, title: "Examples", body });
  for (const id of ids)
    await call("link", { id, source: n.id, version: 1, excerpt: body });
  const seen = new Set();
  for (let i = 0; i < 20; i++) {
    const q = await call("start", { session: randomUUID(), concepts: ids });
    assert.ok(!seen.has(q.current.prompt));
    seen.add(q.current.prompt);
    const r = await call("answer", {
      session: q.id,
      question: q.current.id,
      choice: 0,
      confidence: 3,
    });
    assert.notEqual(q.current.prompt, r.current.prompt);
  }
});

test("checked examples require the supporting rule and change the inputs", async () => {
  const { examples } = await import("../lib/garden/practice.mjs");
  assert.equal(examples("A list").length, 0);
  const qs = examples("Assignment does not copy a Python list.");
  assert.deepEqual(
    qs.map((q) => q.options[q.key]),
    ["[3, 0]", "[6, 0]", "[9, 0]"],
  );
});

test("connections enforce ownership, cycles, suggestions and direct evidence", async (t) => {
  const { call } = await fixture(t, {
    manual,
    model: async () => ({ kind: "related" }),
  });
  const {
    ids: [a, b],
  } = await seed(call);
  const { id: c } = await call("concept", { name: "Space", confirmed: true });
  const add = (foundation, topic, kind = "requires") =>
    call("edge", { foundation, topic, kind });
  await assert.rejects(add(a, a));
  const { id } = await add(a, b);
  await assert.rejects(add(a, b));
  await add(b, c);
  await assert.rejects(add(c, a));
  await assert.rejects(
    call("edge", { foundation: a, topic: b, kind: "requires" }, 2),
  );
  await add(c, a, "related");
  await assert.rejects(add(a, c, "related"));
  const suggestion = await call("suggestEdge", {
    foundation: a,
    topic: b,
    consent: true,
  });
  assert.ok(
    (await call("home")).edges.find((x) => x.id === suggestion.id).suggested,
  );
  await call("edge", {
    ...suggestion,
    foundation: a,
    topic: b,
    kind: "related",
  });
  assert.ok(
    !(await call("today")).tasks.some((t) =>
      t.item.reason.includes("Foundation check"),
    ),
  );
  const q = await call("start", { concepts: [a], session: randomUUID() });
  await call("answer", {
    question: q.current.id,
    session: q.id,
    choice: 0,
    confidence: 5,
  });
  assert.match(
    (await call("today", { adjust: true })).tasks[0].item.reason,
    /Foundation check/,
  );
  await assert.rejects(call("unlink", { id }, 2));
  await call("unlink", { id });
  assert.ok(!(await call("home")).edges.some((e) => e.id === id));
});
test("private PDF extraction, limits, preview, cleanup and page attribution", async (t) => {
  const { samplePDF } = await import("./garden-pdf.mjs");
  const { call, db } = await fixture(t);
  const upload = (b, name = "Functions.pdf") =>
    call("pdf", { name, content: b.toString("base64") });
  for (const b of [
    Buffer.alloc(0),
    Buffer.from("%PDF-1.4 garbage %%EOF"),
    Buffer.alloc(1048577),
    samplePDF([""]),
    samplePDF(Array(26).fill("abc")),
  ])
    await assert.rejects(upload(b));
  await assert.rejects(upload(samplePDF(), "x.txt"));
  await assert.rejects(
    upload(
      Buffer.from(
        samplePDF().toString().replace("/Root 1", "/Encrypt 7 0 R /Root 1"),
      ),
    ),
    /encryption/,
  );
  const partial = await upload(samplePDF(["readable", ""]));
  assert.deepEqual(partial.pages, ["readable", ""]);
  await assert.rejects(
    call("pdfSave", {
      id: partial.id,
      page: 2,
      subject: randomUUID(),
      text: "invalid",
    }),
  );
  const d = await upload(samplePDF());
  assert.match(d.pages[1], /closure/);
  assert.equal((await upload(samplePDF())).id, d.id);
  const id = d.id;
  await assert.rejects(call("pdfDownload", { id }, 2));
  assert.equal(
    (await call("pdfDownload", { id })).original,
    samplePDF().toString("base64"),
  );
  const subject = (await call("subject", { name: "JavaScript" })).id;
  const f = { id, subject, page: 2, text: d.pages[1] };
  const note = await call("pdfSave", f);
  assert.deepEqual(await call("pdfSave", f), note);
  await call("pdfRemove", { id });
  await assert.rejects(call("pdfDownload", { id }));
  assert.match((await call("read", note)).title, /page 2/);
  const old = await upload(samplePDF(["Never saved"]));
  await db.exec("UPDATE garden_documents SET created=now()-interval '2 days'");
  await upload(samplePDF(["New file"]));
  await assert.rejects(call("pdfRead", { id: old.id }));
});
test("project drafts, private revisions and feedback do not grade", async (t) => {
  let fail = true;
  const { call } = await fixture(t, {
    model: async () => (fail ? {} : { feedback: "Explain the output." }),
  });
  const {
    ids: [concept],
  } = await seed(call);
  const base = { concept, step: 0 },
    text = "<script>alert(1)</script>";
  await call("work", { ...base, text });
  const list = () => call("projects", { concept });
  assert.equal((await list())[0].draft, text);
  const a = { ...base, text, submit: randomUUID(), checks: [true, false] };
  await assert.rejects(call("work", a, 2));
  await call("work", a);
  await call("work", a);
  assert.equal((await list())[0].history.length, 1);
  const ask = { ...base, submit: a.submit, consent: true };
  await assert.rejects(call("critique", ask));
  fail = false;
  await call("critique", ask);
  await call("work", {
    ...a,
    submit: randomUUID(),
    text: "A revised explanation.",
  });
  assert.equal((await list())[0].history[0].ai, "Explain the output.");
  await call("work", { ...a, step: 1, submit: randomUUID() });
  const home = await call("home");
  assert.equal(home.stats.total, 0);
  assert.equal(home.work.filter((w) => w.submissions).length, 2);
  assert.ok(
    (await call("today")).tasks.some((x) => x.item.project === concept),
  );
});
test("learning search respects edits, filters, archives, pagination and owners", async (t) => {
  const { call } = await fixture(t, { manual });
  const { n, ids, subject } = await seed(call);
  await assert.rejects(call("find", { term: " " }));
  const f = { term: "MAR", subject };
  assert.deepEqual(await call("find", f, 2), []);
  const q = await call("start", { concepts: ids, session: randomUUID() });
  await call("answer", {
    session: q.id,
    question: q.current.id,
    choice: 0,
    confidence: 4,
  });
  assert.equal((await call("find", { ...f, type: "mistake" })).length, 1);
  assert.equal((await call("find", { ...f, type: "challenge" })).length, 4);
  await call("save", {
    ...n,
    subject,
    title: "New title",
    body: "Edited content",
  });
  assert.deepEqual(await call("find", { ...f, type: "note" }), []);
  await call("archive", { id: n.id, archived: true });
  assert.deepEqual(await call("find", { term: "Edited" }), []);
  assert.equal(
    (await call("find", { term: "Edited", archived: true })).length,
    1,
  );
  for (let i = 0; i < 12; i++)
    await call("save", { title: "Page " + i, subject, body: "shared keyword" });
  const first = await call("find", { term: "keyword" });
  assert.equal(
    first[10].path,
    (await call("find", { term: "keyword", offset: 10 }))[0].path,
  );
});
test("personal choices expire and restore without changing scores", async (t) => {
  let now = new Date("2026-02-01T12:00Z");
  const { call } = await fixture(t, { now: () => now, manual });
  const {
    ids: [concept],
  } = await seed(call);
  const q = await call("start", { concepts: [concept], session: randomUUID() });
  await call("answer", {
    session: q.id,
    question: q.current.id,
    confidence: 5,
    choice: 0,
  });
  const before = await call("home");
  const find = async () =>
    (await call("today")).tasks.filter((x) => x.item.concept === concept);
  const choice = { concept, feedback: "irrelevant" };
  await assert.rejects(call("choose", choice, 2));
  const initial = await find();
  await call("choose", choice);
  assert.equal((await find()).length, 0);
  await call("choose", { concept, feedback: "restore" });
  assert.equal((await find())[0].id, initial[0].id);
  assert.deepEqual((await call("home")).concepts, before.concepts);
  await call("choose", choice);
  now = new Date("2026-02-08T12:00Z");
  assert.equal((await find()).length, 1);
});
test("portable records exclude foreign notes and private keys, CSV escapes formulas", async (t) => {
  const { records } = await import("../lib/garden/export.mjs");
  const { call, db } = await fixture(t, { manual });
  const read = async (owner, csv) => {
    let text = "";
    for await (const s of records(db, owner, csv)) text += s;
    return text;
  };
  assert.deepEqual(JSON.parse(await read(2)).notes, []);
  const { ids, subject } = await seed(call);
  await call("save", { subject, title: "=1+2", body: 'line "one"\n🌱' });
  const q = await call("start", { session: randomUUID(), concepts: ids });
  await call("answer", {
    session: q.id,
    question: q.current.id,
    confidence: 5,
    choice: 0,
  });
  const text = await read(1),
    out = JSON.parse(text);
  assert.equal(out.answers[0].question, out.mistakes[0].question);
  assert.doesNotMatch(text, /"(owner|key|password|options|snapshot)"\s*:/);
  assert.doesNotMatch(await read(2), /Mars/);
  const csv = await read(1, true);
  assert.ok(csv.includes("'=1+2") && csv.includes('line ""one""\n🌱'));
});

test("retitled PDF pages keep attribution after original removal and partial extraction can be retried", async (t) => {
  const { samplePDF } = await import("./garden-pdf.mjs");
  const { call } = await fixture(t);
  const upload = { name: "Topic.pdf", content: samplePDF().toString("base64") };
  const d = await call("pdf", upload);
  const subject = (await call("subject", { name: "Web" })).id;
  const n = await call("pdfSave", {
    id: d.id,
    subject,
    page: 2,
    text: d.pages[1],
  });
  await call("pdfRemove", { id: d.id });
  await call("save", {
    id: n.id,
    version: 1,
    subject,
    title: "Renamed",
    body: d.pages[1],
  });
  const c = await call("confirm", {
    name: "Closure",
    source: n.id,
    version: 2,
    excerpt: d.pages[1],
  });
  const q = await call("start", { session: randomUUID(), concepts: [c.id] });
  const result = await call("answer", {
    session: q.id,
    question: q.current.id,
    choice: 0,
    confidence: 3,
  });
  assert.match(result.results[0].title, /Topic.pdf · page 2/);
  assert.equal((await call("pdf", upload)).saved[2], n.id);
});
test("project activities count once without mastery and lesson retrieval requires enrollment", async (t) => {
  const { call, db } = await fixture(t, {
    course: async () => ({
      c: { id: "python" },
      pages: new Map([
        [
          "intro",
          {
            head: {
              title: "String methods",
              kind: "lesson",
              requires: [],
              minutes: 50,
              group: "Python basics",
            },
          },
        ],
      ]),
    }),
  });
  await db.exec(await readFile("drizzle/0007_file_courses.sql", "utf8"));
  await db.exec(
    "INSERT INTO file_enrollments(user_id,course_id,content_version) VALUES(1,'python','1')",
  );
  const query = { term: "methods", type: "lesson" };
  assert.deepEqual(await call("find", query, 2), []);
  assert.equal((await call("find", query))[0].path, "/course/python/intro");
  const {
    ids: [concept],
  } = await seed(call);
  const draft = { concept, step: 0, text: "Compare two satellite orbits." };
  await call("work", draft);
  const task = (await call("today")).tasks.find(
    (t) => t.item.project === concept,
  );
  await call("begin", { id: task.id });
  const submit = { ...draft, checks: [true, true], submit: randomUUID() };
  await call("work", submit);
  await call("work", submit);
  assert.equal((await call("today")).completed, 1);
  assert.equal((await call("home")).stats.total, 0);
});
