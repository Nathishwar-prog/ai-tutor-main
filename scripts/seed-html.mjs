import "dotenv/config";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { database } from "../lib/auth/database.mjs";
import chapters from "../lib/html/course.mjs";
import { courseId, inspect } from "../lib/html/check.mjs";

const name = "HTML Studio · Build your first website";
const description =
  "Start with a blank file and build an accessible trail guide. Learn HTML with visual examples and 14 hands-on Monaco labs.";
const level = "Beginner to Intermediate",
  category = "Web Development";
const outline = {
  courseTitle: name,
  description,
  level,
  category,
  chapters: chapters.map((c) => ({
    chapterName: c.chapterName,
    description: c.lab.explanation,
    topics: c.courseData.topics.map((t) => t.topic),
  })),
};
for (const { lab } of chapters) {
  assert(inspect(lab.example, lab.rules).passed, lab.topic);
  assert(!inspect(lab.starter, lab.rules).passed, lab.topic);
}
const migration = await readFile(
  new URL("../drizzle/0004_html_labs.sql", import.meta.url),
  "utf8",
);
await database.transaction(async (tx) => {
  await tx.query(migration);
  const { rows } = await tx.query(
    `INSERT INTO courses (cid,name,description,"noOfChapters",level,category,"courseJson","courseContent","userEmail","bannerImageUrl")
    SELECT $1,$2,$3,$4,$5,$6,$7::json,$8::json,email,'/html-studio.svg' FROM users WHERE lower(email)=lower($9)
    ON CONFLICT (cid) DO UPDATE SET name=excluded.name,description=excluded.description,
      "noOfChapters"=excluded."noOfChapters","courseJson"=excluded."courseJson","courseContent"=excluded."courseContent",
      "bannerImageUrl"=excluded."bannerImageUrl"
    WHERE courses."userEmail"=excluded."userEmail" AND courses."courseContent"->0->'lab' IS NOT NULL
    RETURNING cid`,
    [
      courseId,
      name,
      description,
      chapters.length,
      level,
      category,
      JSON.stringify(outline),
      JSON.stringify(chapters),
      process.env.ADMIN_EMAILS?.split(",")[0]?.trim(),
    ],
  );
  assert.equal(rows.length, 1, "Check ADMIN_EMAILS and course ownership");
});
const {
  rows: [saved],
} = await database.query(
  'SELECT "courseContent","courseJson" FROM courses WHERE cid=$1',
  [courseId],
);
assert.deepEqual(
  saved,
  JSON.parse(JSON.stringify({ courseContent: chapters, courseJson: outline })),
);
await database.query(
  "SELECT user_id,cid,chapter,code,passed_at,updated_at FROM html_attempts LIMIT 0",
);
console.log(
  "Verified stored outline, examples, rules and content for",
  chapters.length,
  "labs and attempts table.",
);
