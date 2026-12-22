import { z } from "zod";
import * as store from "./store.mjs";
import { grade, learnerPage } from "./index.mjs";
import { exercise, project } from "./runner.mjs";
export class Invalid extends Error {}
const schema = z
  .object({
    action: z.enum([
      "enroll",
      "open",
      "draft",
      "submit",
      "quiz",
      "hint",
      "solution",
      "milestone",
      "finish",
      "active",
    ]),
    version: z.string(),
    requestId: z.string().uuid(),
    page: z.string().optional(),
    item: z.string().optional(),
    answers: z.record(z.string(), z.array(z.string().max(4))).optional(),
    code: z.string().max(250000).optional(),
    index: z.number().int().nonnegative().optional(),
    seconds: z.number().int().min(1).max(60).optional(),
  })
  .strict();
export function context(user, index) {
  if (!user?.id) throw new Invalid("Sign in required");
  return { user: user.id, course: index.c.id, version: index.version };
}
export async function act(db, user, index, input, execute) {
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    throw new Invalid("Check your submission and try again.");
  const a = parsed.data;
  const ctx = {
    ...context(user, index),
    requestId: a.requestId,
    lesson: a.page,
  };
  if (a.version !== ctx.version)
    throw new Invalid("Course updated. Reload to continue.");
  const p = index.pages.get(a.page);
  if (a.action !== "enroll" && !p) throw new Invalid("Unknown lesson");
  const t = p?.tasks.find((x) => x.id === a.item),
    final = p?.head.kind === "project" && a.item === a.page;
  let evaluated;
  if (a.action === "submit") {
    if (!(await store.progress(db, ctx)))
      throw new Invalid("Enrollment required");
    if ((!t && !final) || !a.code?.trim())
      throw new Invalid("Provide your work before submitting.");
    if (!(await store.prior(db, ctx))) {
      if (final) {
        let files;
        try {
          files = JSON.parse(a.code);
        } catch {
          throw new Invalid("Project files are missing");
        }
        const paths = p.data.validationRules.requiredPaths;
        if (
          !files ||
          Object.keys(files).length !== paths.length ||
          !paths.every((x) => typeof files[x] === "string")
        )
          throw new Invalid("Supply all required files");
        evaluated = await project(index.c, files, execute);
      } else evaluated = await exercise(index.c.runtime, t, a.code, execute);
    }
  }
  return db.transaction(async (tx) => {
    if (a.action === "enroll") await store.enroll(tx, ctx);
    let row;
    try {
      row = await store.lock(tx, ctx);
    } catch (e) {
      if (e.message === "Enrollment required") throw new Invalid(e.message);
      throw e;
    }
    if (a.action === "enroll") return { state: await store.progress(tx, ctx) };
    if (a.action === "active") {
      const seconds = Math.min(
        a.seconds || 0,
        Math.floor((Date.now() - new Date(row.active_at).getTime()) / 1000),
      );
      if (seconds > 0 && row.last_lesson === a.page) {
        await store.event(tx, ctx, "active", a.page, { seconds });
        await store.visit(tx, ctx);
      }
      return {};
    }
    await store.visit(tx, ctx);
    const args = [ctx.user, ctx.course, a.page];
    if (a.action === "open") {
      const { rows: results } = await tx.query(
        `SELECT DISTINCT ON (item_id) item_id,passed,score,answers,CASE WHEN submitted_at<now()-interval '30 days' THEN result-'visible' ELSE result END AS result FROM file_attempts WHERE user_id=$1 AND course_id=$2 AND lesson_id=$3 ORDER BY item_id,submitted_at DESC`,
        args,
      );
      return {
        page: learnerPage(p),
        drafts: await store.drafts(tx, ctx),
        results,
        state: await store.progress(tx, ctx),
      };
    }
    if (a.action === "hint") {
      const hint =
        t?.hints[a.index]?.text ||
        p.quiz?.questions.find((q) => q.id === a.item)?.hint;
      if (!index.c.settings.enableHints || !hint)
        throw new Invalid("No hint available");
      await store.event(tx, ctx, "hint", a.item);
      return { hint };
    }
    if (a.action === "solution") {
      if (!t && !final) throw new Invalid("Unknown exercise");
      const { rows } = await tx.query(
        "SELECT 1 FROM file_attempts WHERE user_id=$1 AND course_id=$2 AND lesson_id=$3 AND item_id=$4 AND kind='exercise' AND content_version=$5 LIMIT 1",
        [...args, a.item, ctx.version],
      );
      if (!rows.length || index.c.settings.solutionReveal !== "after_attempt")
        throw new Invalid("Submit this exercise before viewing its solution.");
      return {
        solution: t
          ? {
              code: t.referenceSolution.code,
              explanation: t.solutionExplanation,
              summary: t.solutionSummary,
            }
          : p.data.referenceImplementation.files,
      };
    }
    if (a.action === "draft") {
      if ((!t && !final) || typeof a.code !== "string")
        throw new Invalid("Unknown draft");
      await store.saveDraft(tx, ctx, a.item, a.code);
      return { saved: true };
    }
    if (a.action === "quiz" || a.action === "submit") {
      const previous = await store.prior(tx, ctx);
      if (previous) {
        if (previous.item_id !== a.item || previous.lesson_id !== a.page)
          throw new Invalid("Submission ID already used");
        return { evaluation: previous, state: await store.progress(tx, ctx) };
      }
      const isQuiz = a.action === "quiz";
      if (isQuiz) {
        if (
          !p.quiz ||
          a.item !== p.quiz.id ||
          Object.keys(a.answers || {}).length !== p.quiz.questions.length
        )
          throw new Invalid("Answer every question");
        try {
          evaluated = grade(p.quiz, a.answers);
        } catch (e) {
          throw new Invalid(e.message);
        }
      }
      const kind = isQuiz
        ? p.head.kind === "assessment"
          ? "assessment"
          : "quiz"
        : "exercise";
      const points = isQuiz
        ? p.quiz.experiencePoints
        : t?.experiencePoints || 0;
      await store.attempt(tx, ctx, {
        ...evaluated,
        kind,
        item: a.item,
        points,
        code: isQuiz ? null : a.code,
        answers: isQuiz ? a.answers : null,
      });
      return { evaluation: evaluated, state: await store.progress(tx, ctx) };
    }
    if (a.action === "milestone") {
      if (!p.milestones.some((m) => m.id === a.item))
        throw new Invalid("Unknown milestone");
      await store.complete(tx, ctx, "milestone", a.item);
    } else if (a.action === "finish") {
      const { done } = await store.progress(tx, ctx);
      const has = (item) =>
        done.some((d) => d.lesson_id === a.page && d.item_id === item);
      if (
        !p.head.requires.every((id) =>
          done.some(
            (d) => d.lesson_id === id && ["lesson", "project"].includes(d.kind),
          ),
        )
      )
        throw new Invalid("Complete the listed prerequisites first.");
      if (
        !p.tasks.every((task) => has(task.id)) ||
        (p.quiz && !has(p.quiz.id)) ||
        (p.head.kind === "project" && !has(a.page)) ||
        !p.milestones.every((m) => has(m.id))
      )
        throw new Invalid(
          "Pass the required work and complete all milestones first.",
        );
      const projectPage = ["mini", "project"].includes(p.head.kind);
      await store.complete(
        tx,
        ctx,
        projectPage ? "project" : "lesson",
        a.page,
        projectPage ? p.data.experiencePoints : 0,
      );
    }
    return { state: await store.progress(tx, ctx) };
  });
}
