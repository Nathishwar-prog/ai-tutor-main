import {validSelection} from "../studio/quiz.mjs";
import { inspect, courseId as studio } from "../html/check.mjs";
import { courseProgress } from "./progress.mjs";
import { announce } from "./live.mjs";

export async function saveProgress(db, user, courseId, indices, submission) {
  if (!Array.isArray(indices) || typeof courseId !== "string") return null;
  const result = await db.transaction(async (tx) => {
    const {
      rows: [row],
    } = await tx.query(
      `SELECT e.id,e."completedChapters",c.name,c."courseContent"
      FROM "enrollCourse" e JOIN courses c ON c.cid=e.cid
      WHERE e."userEmail"=$1 AND e.cid=$2 FOR UPDATE OF e`,
      [user.ownerEmail, courseId],
    );
    if (!row || row.courseContent?.[0]?.v3) return null;
    const { chapters, done } = courseProgress(row, row);
    if (courseId === studio) {
      const i = submission?.chapter;
      const lab = chapters[i]?.lab;
      if (!Number.isInteger(i) || !lab) return null;
      const { error, results, passed } = inspect(submission.code, lab.rules);
      if (error) return { error };
      await tx.query(
        `INSERT INTO html_attempts (user_id,cid,chapter,code,passed_at)
        VALUES ($1,$2,$3,$4,CASE WHEN $5 THEN now() END)
        ON CONFLICT(user_id,cid,chapter) DO UPDATE SET code=excluded.code,updated_at=now(),
        passed_at=coalesce(html_attempts.passed_at,excluded.passed_at)`,
        [user.id, courseId, i, submission.code, passed],
      );
      if (!passed) return { passed, results, completedChapters: [...done] };
      indices = [...new Set([...done, i])];
    }
    const next = new Set(indices);
    if (
      indices.length !== next.size ||
      indices.some((i) => !Number.isInteger(i) || !chapters[i])
    )
      return null;
    const added = indices.filter((i) => !done.has(i));
    const removed = [...done].filter((i) => !next.has(i));
    if (added.length + removed.length > 1) return null;
    await tx.query(
      'UPDATE "enrollCourse" SET "completedChapters"=$1,"lastActivityAt"=now() WHERE id=$2',
      [JSON.stringify(indices), row.id],
    );
    if (added.length) {
      const index = added[0];
      const name =
        chapters[index].chapterName ||
        chapters[index].courseData?.chapterName ||
        "Chapter " + (index + 1);
      const record = (kind, title, type) =>
        tx.query(
          `INSERT INTO user_activity
        ("userEmail","actionType",title,"entityId","entityType",metadata) VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            user.ownerEmail,
            kind,
            title.slice(0, 500),
            courseId,
            type,
            JSON.stringify({ chapterIndex: index }),
          ],
        );
      await record("chapter_complete", "Completed: " + name, "chapter");
      if (next.size === chapters.length)
        await record(
          "course_complete",
          "Completed course: " + row.name,
          "course",
        );
    }
    if (courseId === studio)
      return { passed: true, completedChapters: indices };
    return [{ id: row.id, completedChapters: indices }];
  });
  if (result) announce(user.id);
  return result;
}

export async function recordPractice(db, user, body) {
  const { actionType, entityId, answers } = body;
  if (typeof entityId !== "string" || !entityId || entityId.length > 255)
    return false;
  return db.transaction(async (tx) => {
    await tx.query("SELECT id FROM users WHERE id=$1 FOR UPDATE", [user.id]);
    let title, type;
    if (actionType === "quiz_complete") {
      const {
        rows: [quiz],
      } = await tx.query(
        'SELECT title,"quizData" FROM quizzes WHERE "quizId"=$1',
        [entityId],
      );
      const questions = quiz?.quizData?.questions;
      if (
        !Array.isArray(questions) ||
        !questions.length ||
        !questions.every((q, i) => quiz.quizData.version===2?validSelection(q,answers?.[q.id]):String(answers?.[q.id || i] ?? "").trim())
      )
        return false;
      type = "quiz";
      title = "Completed quiz: " + quiz.title;
    } else if (
      actionType === "focus_complete" &&
      /^[0-9]{13}$/.test(entityId)
    ) {
      type = "focus";
      title = "Finished a focus session";
    } else return false;
    await tx.query(
      `INSERT INTO user_activity ("userEmail","actionType",title,"entityId","entityType")
      SELECT $1::varchar,$2::varchar,$3::varchar,$4::varchar,$5::varchar WHERE NOT EXISTS (SELECT 1 FROM user_activity
      WHERE "userEmail"=$1 AND "actionType"=$2 AND "entityId"=$4 AND "createdAt">now()-interval '1 minute')`,
      [user.ownerEmail, actionType, title.slice(0, 500), entityId, type],
    );
    return true;
  });
}
