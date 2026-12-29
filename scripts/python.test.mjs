import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../lib/file-courses/python.ts";
import { indexCourse, learnerPage, grade } from "../lib/file-courses/index.mjs";
import { act } from "../lib/file-courses/actions.mjs";
import { prune, insights } from "../lib/file-courses/store.mjs";
import { exercise, project } from "../lib/file-courses/runner.mjs";
const read = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");
const raw = JSON.parse(read("content/courses/python.json"));
const course = schema.parse(raw).course,
  index = indexCourse(course, "test");
const first = index.pages.values().next().value;
test("Python source validates and every page excludes private fields", () => {
  assert.equal(index.pages.size, 87);
  assert.equal(
    index.overview.outline.filter((x) => x.kind === "lesson").length,
    52,
  );
  const privateKeys =
    /"(correctAnswers|referenceSolution|solutionExplanation|solutionSummary|referenceImplementation|validationRules|testCases|hidden|behaviorChecks|hint|hints)":/;
  assert.doesNotMatch(JSON.stringify(index.overview), privateKeys);
  assert.ok(!JSON.stringify(index.overview).includes(first.data.definition));
  for (const p of index.pages.values()) {
    const dto = learnerPage(p),
      data = JSON.stringify(dto);
    assert.doesNotMatch(data, privateKeys);
    for (const q of dto.assessment?.questions || [])
      assert.equal(q.explanation, undefined);
    for (const t of p.tasks)
      for (const test of t.testCases.filter((x) => x.visibility === "hidden"))
        assert.ok(!data.includes(test.id));
  }
  const modified = structuredClone(raw);
  modified.course.levels[0].chapters[0].lessons[0].examples[0].correctAnswers =
    ["A"];
  assert.ok(
    !(
      "correctAnswers" in
      schema.parse(modified).course.levels[0].chapters[0].lessons[0].examples[0]
    ),
  );
  assert.throws(() => schema.parse({ schemaVersion: 3, course: {} }));
});
const key = (q) =>
  Object.fromEntries(q.questions.map((x) => [x.id, x.correctAnswers]));
test("all quiz keys pass, partial sets and duplicate letters fail", () => {
  for (const p of index.pages.values())
    if (p.quiz) assert.equal(grade(p.quiz, key(p.quiz)).score, 100);
  const q = [...index.pages.values()].find((x) =>
    x.quiz?.questions.some((t) => t.type === "multiple"),
  ).quiz;
  const x = q.questions.find((t) => t.type === "multiple");
  assert.ok(grade(q, { ...key(q), [x.id]: [x.correctAnswers[0]] }).score < 100);
  assert.throws(() => grade(q, { ...key(q), [x.id]: ["A", "A"] }));
});
test("runner contract rejects whitespace changes, hides private outputs and enforces project checks", async () => {
  const t = [...index.pages.values()]
    .flatMap((x) => x.tasks)
    .find((t) => t.testCases.some((x) => x.visibility === "hidden"));
  const result = await exercise(course.runtime, t, "pass", async () =>
    t.testCases.map((x) => ({
      id: x.id,
      stdout: x.expectedStdout + " ",
      stderr: x.visibility === "hidden" ? "SECRET" : "",
      category: null,
      exitCode: 0,
    })),
  );
  assert.equal(result.score, 0);
  assert.ok(!JSON.stringify(result).includes("SECRET"));
  const p = course.finalProject;
  const files = Object.fromEntries(
    p.validationRules.requiredPaths.map((path) => [path, ""]),
  );
  const report = {
    tests: 18,
    failures: 0,
    errors: 0,
    checks: Object.fromEntries(p.acceptanceCriteria.map((x) => [x.id, true])),
    points: p.rubric.map((x) => x.points),
  };
  assert.equal((await project(course, files, async () => report)).passed, true);
  report.checks[p.acceptanceCriteria.find((x) => x.mandatory).id] = false;
  assert.equal(
    (await project(course, files, async () => report)).passed,
    false,
  );
});
test("Postgres learner isolation, solution gating, quiz persistence, idempotent awards and expiry", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    "CREATE TABLE users(id integer PRIMARY KEY); INSERT INTO users VALUES (1),(2);" +
      read("drizzle/0007_file_courses.sql"),
  );
  const page = first.head.id,
    item = first.tasks[0].id;
  const call = (action, params = {}, id = 1, runner) =>
    act(
      db,
      { id },
      index,
      { action, version: "test", requestId: randomUUID(), page, ...params },
      runner,
    );
  await assert.rejects(call("open"), /Enrollment/);
  await call("enroll");
  await call("enroll", {}, 2);
  await assert.rejects(call("solution", { item }), /Submit/);
  await assert.rejects(call("finish"), /required/);
  await assert.rejects(call("draft", { item, code: "test", user: 2 }));
  await call("draft", { item, code: "print(1)" });
  assert.equal((await call("open")).drafts[0].code, "print(1)");
  assert.equal((await call("open", {}, 2)).drafts.length, 0);
  await call("hint", { item, index: 0 });
  const chapter = course.levels[0].chapters[0].assessment;
  await call(
    "quiz",
    { page: chapter.id, item: chapter.id, answers: key(chapter) },
    2,
  );
  const concepts = await insights(db, { user: 2, course: course.id }, index);
  assert.equal(concepts[0].facts.lesson_id, page);
  assert.equal(concepts[0].estimate.mastery, 100);
  await assert.rejects(
    call("submit", { item, code: "pass" }, 1, async () => {
      throw Error("offline");
    }),
  );
  await assert.rejects(call("solution", { item }), /Submit/);
  for (const task of first.tasks) {
    const payload = {
      item: task.id,
      code: "print(1)",
      requestId: randomUUID(),
    };
    const fixture = async () =>
      task.testCases.map((x) => ({
        id: x.id,
        exitCode: 0,
        category: null,
        stdout: x.expectedStdout.replaceAll("\n", "\r\n"),
        stderr: "",
      }));
    await call("submit", payload, 1, fixture);
    await call("submit", payload, 1, fixture);
  }
  assert.ok((await call("solution", { item })).solution.code);
  await assert.rejects(call("solution", { item }, 2), /Submit/);
  const answers = key(first.quiz);
  await call("quiz", { answers, item: first.quiz.id });
  await call("quiz", { answers, item: first.quiz.id });
  await call("finish");
  await call("finish");
  const opened = await call("open");
  assert.equal(opened.state.xp, 125);
  assert.equal(opened.state.last_lesson, page);
  assert.deepEqual(
    opened.results.find((x) => x.item_id === first.quiz.id).answers,
    answers,
  );
  assert.equal((await call("open", {}, 2)).state.xp, chapter.experiencePoints);
  assert.equal(
    (await insights(db, { user: 1, course: course.id }, index))[0].facts.hints,
    1,
  );
  await db.exec(
    "UPDATE file_drafts SET updated_at=now()-interval '31 days'; UPDATE file_events SET occurred_at=now()-interval '91 days'; UPDATE file_attempts SET submitted_at=now()-interval '31 days'",
  );
  await prune(db);
  assert.equal((await call("open")).drafts.length, 0);
  assert.equal(
    (
      await db.query(
        "SELECT * FROM file_attempts WHERE code IS NOT NULL OR result ? 'visible'",
      )
    ).rows.length,
    0,
  );
  assert.equal((await db.query("SELECT * FROM file_events")).rows.length, 0);
});

test("all 87 pages can complete in order using isolated service contract fixtures", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    "CREATE TABLE users(id integer PRIMARY KEY); INSERT INTO users VALUES(1);" +
      read("drizzle/0007_file_courses.sql"),
  );
  let expected = 0,
    state;
  for (const p of index.pages.values()) {
    const page = p.head.id;
    const call = (action, data = {}, fixture) =>
      act(
        db,
        { id: 1 },
        index,
        { version: "test", action, page, requestId: randomUUID(), ...data },
        fixture,
      );
    if (p === first) await call("enroll");
    for (const task of p.tasks) {
      await call("submit", { item: task.id, code: "fixture" }, async () =>
        task.testCases.map((x) => ({
          id: x.id,
          category: null,
          exitCode: x.expectedExitCode,
          stdout: x.expectedStdout,
          stderr: x.expectedStderr,
        })),
      );
      expected += task.experiencePoints;
    }
    if (p.quiz) {
      await call("quiz", { item: p.quiz.id, answers: key(p.quiz) });
      expected += p.quiz.experiencePoints;
    }
    for (const m of p.milestones) await call("milestone", { item: m.id });
    if (p.head.kind === "project") {
      const f = course.finalProject;
      await call(
        "submit",
        {
          item: page,
          code: JSON.stringify(
            Object.fromEntries(
              f.folderStructure.map((x) => [x.path, "fixture"]),
            ),
          ),
        },
        async () => ({
          tests: 18,
          failures: 0,
          errors: 0,
          checks: Object.fromEntries(
            f.acceptanceCriteria.map((c) => [c.id, true]),
          ),
          points: f.rubric.map((r) => r.points),
        }),
      );
    }
    if (["project", "mini"].includes(p.head.kind))
      expected += p.data.experiencePoints;
    state = (await call("finish")).state;
    assert.equal(state.xp, expected, page);
  }
  assert.equal(
    state.done.filter((x) => ["lesson", "project"].includes(x.kind)).length,
    87,
  );
});

import { pythonCourseInfo, courseProgress } from "../lib/learning/progress.mjs";
test("shared chapter renderer preserves the 19 chapters and every ordered Python section", () => {
  const { courses } = pythonCourseInfo(index.overview, null);
  const chapters = courses.courseContent;
  assert.deepEqual(
    chapters.map((ch) => ch.chapterId),
    course.levels.flatMap((l) => l.chapters.map((ch) => ch.id)),
  );
  assert.deepEqual(
    chapters.flatMap((ch) => ch.courseData.topics.map((t) => t.id)),
    [...index.pages.keys()],
  );
  const done = chapters[0].courseData.topics.map((t) => ({
    kind: "lesson",
    lesson_id: t.id,
  }));
  const { enrollCourse } = pythonCourseInfo(index.overview, { done, xp: 80 });
  assert.deepEqual(enrollCourse.completedChapters, [0]);
  assert.equal(courseProgress(courses, enrollCourse).next, 1);
  assert.equal(enrollCourse.xp, 80);
});
