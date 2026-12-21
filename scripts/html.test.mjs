import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import chapters from "../lib/html/course.mjs";
import { courseId, inspect } from "../lib/html/check.mjs";
import { saveProgress } from "../lib/learning/activity.mjs";

test("every HTML topic has an incomplete starter and working example", () => {
  assert.equal(chapters.length, 14);
  for (const { lab } of chapters) {
    assert(lab.rules.length);
    assert.equal(lab.steps.length, 3);
    for (const text of [
      lab.concept,
      lab.context,
      lab.tip,
      lab.challenge,
      ...lab.steps.map((step) => step[1]),
    ])
      assert(text.length > 80, lab.topic);
    assert.equal(inspect(lab.starter, lab.rules).passed, false, lab.topic);
    assert.equal(inspect(lab.example, lab.rules).passed, true, lab.topic);
  }
});
test("lab rejects unsupported active markup, duplicate attributes and oversized trees", () => {
  for (const code of [
    "<script></script>",
    "<svg></svg>",
    "<iframe></iframe>",
    '<img onload="">',
    '<p style="color:red">text</p>',
    '<a href="javascript:">go</a>',
    '<a href="a" href="b">go</a>',
    "a".repeat(12001),
    "<div>".repeat(30) + "</div>".repeat(30),
    "<br>".repeat(460),
    "<strong>open",
  ]) {
    assert(inspect(code, []).error, code.slice(0, 40));
  }
  assert(!inspect("<!-- <h1>Fake</h1> -->", chapters[0].lab.rules).passed);
  assert(
    !inspect("<strong>Outside</strong><p>Here</p>", chapters[1].lab.rules)
      .passed,
  );
});
test("learner-specific attempts persist, gate progress and award only once", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`CREATE TABLE users(id int PRIMARY KEY);
    INSERT INTO users VALUES(1),(2);
    CREATE TABLE courses(cid varchar(255) PRIMARY KEY,name text,"courseContent" json);
    CREATE TABLE "enrollCourse"(id serial PRIMARY KEY,cid text,"userEmail" text,"completedChapters" json,"lastActivityAt" timestamp);
    CREATE TABLE user_activity("userEmail" text,"actionType" text,title text,"entityId" text,"entityType" text,metadata json);`);
  await db.exec(await readFile("drizzle/0004_html_labs.sql", "utf8"));
  await db.query("INSERT INTO courses VALUES($1,'HTML',$2)", [
    courseId,
    JSON.stringify(chapters),
  ]);
  const user = { id: 1, ownerEmail: "learner" };
  const submit = (chapter, code) =>
    saveProgress(db, user, courseId, [], { chapter, code });
  await db.query(
    'INSERT INTO "enrollCourse"(cid,"userEmail","completedChapters") VALUES($1,$2,$3)',
    [courseId, user.ownerEmail, "[]"],
  );
  assert.equal(await saveProgress(db, user, courseId, [0]), null);
  assert.equal(
    await saveProgress(db, { id: 2, ownerEmail: "other" }, courseId, [], {
      chapter: 0,
      code: "<h1>Hi</h1>",
    }),
    null,
  );
  assert.equal(await submit(99, "hi"), null);
  assert.equal((await submit(0, "<h1></h1>")).passed, false);
  assert((await submit(0, "<script></script>")).error);
  assert.equal(
    (await db.query("SELECT code FROM html_attempts")).rows[0].code,
    "<h1></h1>",
  );
  for (const [i, { lab }] of chapters.entries()) {
    const saved = await submit(i, lab.example);
    assert.equal(saved.completedChapters.length, i + 1);
  }
  await submit(0, "<h1>Again</h1>");
  await submit(0, "<h1></h1>");
  assert.equal(
    (await db.query('SELECT "completedChapters" FROM "enrollCourse"')).rows[0]
      .completedChapters.length,
    14,
  );
  assert.equal(
    (await db.query("SELECT * FROM html_attempts WHERE passed_at IS NOT NULL"))
      .rows.length,
    14,
  );
  assert.equal((await db.query("SELECT * FROM user_activity")).rows.length, 15);
});
