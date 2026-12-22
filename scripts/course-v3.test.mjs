import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validate, pages, advance } from "../lib/learning/v3.mjs";
const example = () =>
  JSON.parse(
    readFileSync(
      new URL("../public/course-v3-example.json", import.meta.url),
      "utf8",
    ).trim(),
  );
test("V3 import preserves the source and generates an ordered outline", () => {
  const doc = example();
  doc.course.levels[0].chapters[0].lessons.reverse();
  const copy = structuredClone(doc);
  assert.equal(validate(doc)[0].courseData.topics[0].topic, "Name your page");
  assert.deepEqual(doc, copy);
  assert.equal(pages(doc.course).length, 7);
});
test("V3 rejects invalid versions, duplicate IDs, broken dependencies, diagrams and answers", () => {
  for (const mutate of [
    (d) => (d.schemaVersion = 2),
    (_, l) => (l[1].id = l[0].id),
    (_, l) => (l[1].dependsOn = ["missing"]),
    (_, l) => (l[0].visualizations[0].edges[0].from = "missing"),
    (_, l) => (l[1].quiz.questions[0].correctAnswers = ["Z"]),
    (_, l) => (l[0].practicalTasks[0].solution.code = "<p>Wrong</p>"),
    (d) => delete d.course.finalProject,
  ]) {
    const doc = example();
    mutate(doc, doc.course.levels[0].chapters[0].lessons);
    assert.throws(() => validate(doc));
  }
});
test("V3 grades attempts and holds completion until all required assessments and project are done", () => {
  const c = example().course,
    s = {};
  for (const p of pages(c)) {
    const act = (action, data = {}) =>
      advance(c, s, { page: p.id, action, ...data });
    for (const t of p.practicalTasks || []) {
      act("task", { task: t.id, code: "<div>Incomplete</div>", confirm: true });
      assert.equal(s.tasks[t.id].passed, false);
      assert.throws(() => act("finish"));
      act("task", { task: t.id, code: t.solution.code });
      assert.equal(s.tasks[t.id].attempts, 2);
    }
    if (p.quiz) {
      act("quiz", { answers: { q1: ["B"] }, score: 100 });
      assert.throws(() => act("finish"));
      act("quiz", { answers: { q1: ["A"] } });
    }
    assert.ok(!s.complete);
    act("finish");
    act("finish");
  }
  assert.equal(s.complete, true);
  assert.equal(s.done.length, 7);
});
