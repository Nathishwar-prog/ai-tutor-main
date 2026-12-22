// All identifiers except requestId originate from the authenticated session and server course index.
export async function prune(tx) {
  await tx.query(
    "DELETE FROM file_drafts WHERE updated_at < now()-interval '30 days'",
  );
  await tx.query(
    "UPDATE file_attempts SET code=NULL, result=result-'stdout'-'stderr'-'visible' WHERE submitted_at < now()-interval '30 days' AND (code IS NOT NULL OR result ? 'stdout' OR result ? 'stderr' OR result ? 'visible')",
  );
  await tx.query(
    "DELETE FROM file_events WHERE occurred_at < now()-interval '90 days'",
  );
}
export async function enroll(tx, ctx) {
  await tx.query(
    "INSERT INTO file_enrollments(user_id,course_id,content_version) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
    [ctx.user, ctx.course, ctx.version],
  );
}
export async function lock(tx, c) {
  const {
    rows: [row],
  } = await tx.query(
    "SELECT * FROM file_enrollments WHERE user_id=$1 AND course_id=$2 FOR UPDATE",
    [c.user, c.course],
  );
  if (!row) throw Error("Enrollment required");
  return row;
}
export async function visit(tx, c) {
  await tx.query(
    "UPDATE file_enrollments SET last_lesson=$3,content_version=$4,active_at=now() WHERE user_id=$1 AND course_id=$2",
    [c.user, c.course, c.lesson, c.version],
  );
}
export async function progress(tx, c) {
  const args = [c.user, c.course];
  const {
    rows: [row],
  } = await tx.query(
    "SELECT last_lesson,active_at FROM file_enrollments WHERE user_id=$1 AND course_id=$2",
    args,
  );
  if (!row) return null;
  const { rows: done } = await tx.query(
    "SELECT lesson_id,kind,item_id FROM file_progress WHERE user_id=$1 AND course_id=$2",
    args,
  );
  const {
    rows: [{ xp }],
  } = await tx.query(
    "SELECT coalesce(sum(points),0)::integer xp FROM file_xp WHERE user_id=$1 AND course_id=$2",
    args,
  );
  return { ...row, done, xp };
}
export async function drafts(tx, c) {
  return (
    await tx.query(
      "SELECT task_id,code FROM file_drafts WHERE user_id=$1 AND course_id=$2 AND lesson_id=$3 AND updated_at>=now()-interval '30 days'",
      [c.user, c.course, c.lesson],
    )
  ).rows;
}
export async function saveDraft(tx, c, task, code) {
  await tx.query(
    `INSERT INTO file_drafts(user_id,course_id,lesson_id,content_version,task_id,code)
 VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(user_id,course_id,lesson_id,task_id)
 DO UPDATE SET code=excluded.code,content_version=excluded.content_version,updated_at=now()`,
    [c.user, c.course, c.lesson, c.version, task, code],
  );
}
export async function event(
  tx,
  c,
  kind,
  item,
  { correct = null, error = null, seconds = null } = {},
) {
  await tx.query(
    `INSERT INTO file_events(user_id,course_id,lesson_id,content_version,request_id,kind,item_id,correct,error_category,active_seconds)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT DO NOTHING`,
    [
      c.user,
      c.course,
      c.lesson,
      c.version,
      c.requestId,
      kind,
      item,
      correct,
      error,
      seconds,
    ],
  );
}
export async function complete(tx, c, kind, item, points = 0) {
  const args = [c.user, c.course, c.lesson, kind, item];
  const { rows } = await tx.query(
    "INSERT INTO file_progress(user_id,course_id,lesson_id,kind,item_id,content_version) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING item_id",
    [...args, c.version],
  );
  if (!rows.length) return;
  if (points > 0)
    await tx.query(
      "INSERT INTO file_xp(user_id,course_id,lesson_id,kind,item_id,points) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING",
      [...args, points],
    );
  await event(tx, c, "complete", item);
}
export async function prior(tx, c) {
  return (
    await tx.query(
      "SELECT lesson_id,item_id,kind,score,passed,CASE WHEN submitted_at < now()-interval '30 days' THEN result-'visible' ELSE result END AS result FROM file_attempts WHERE user_id=$1 AND course_id=$2 AND request_id=$3",
      [c.user, c.course, c.requestId],
    )
  ).rows[0];
}
export async function attempt(
  tx,
  c,
  { kind, item, code = null, answers = null, result, score, passed, points },
) {
  const { rows } = await tx.query(
    `INSERT INTO file_attempts(user_id,course_id,lesson_id,content_version,request_id,kind,item_id,code,answers,result,score,passed)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT DO NOTHING RETURNING item_id`,
    [
      c.user,
      c.course,
      c.lesson,
      c.version,
      c.requestId,
      kind,
      item,
      code,
      answers ? JSON.stringify(answers) : null,
      JSON.stringify(result),
      score,
      passed,
    ],
  );
  if (!rows.length) return;
  if (code != null) await saveDraft(tx, c, item, code);
  if (result.questions?.length) {
    for (const q of result.questions)
      await event(tx, c, "attempt", q.id, {
        correct: q.correct,
        error: q.correct ? null : "concept",
      });
  } else
    await event(tx, c, "attempt", item, {
      correct: passed,
      error: result.category,
    });
  if (passed) await complete(tx, c, kind, item, points);
}
export async function insights(tx, c, index) {
  const concepts = new Map();
  if (index) {
    const targets = new Map(
      [...index.pages.values()]
        .filter((p) => p.head.kind === "lesson")
        .map((p) => [p.head.title, p.head.id]),
    );
    for (const p of index.pages.values())
      for (const q of p.quiz?.questions || []) {
        const lesson = targets.get(q.relatedConcept);
        if (lesson) concepts.set(q.id, lesson);
      }
  }
  const { rows } = await tx.query(
    `SELECT coalesce($3::jsonb ->> item_id,lesson_id) AS lesson_id,
 count(*) FILTER(WHERE kind='attempt')::integer attempts,
 count(*) FILTER(WHERE correct)::integer correct,
 count(*) FILTER(WHERE kind='hint')::integer hints,
 coalesce(sum(active_seconds),0)::integer seconds,
 array_agg(error_category) FILTER(WHERE error_category IS NOT NULL) errors
 FROM file_events WHERE user_id=$1 AND course_id=$2 AND kind<>'complete' AND occurred_at>=now()-interval '90 days' GROUP BY 1 ORDER BY 1`,
    [c.user, c.course, JSON.stringify(Object.fromEntries(concepts))],
  );
  return rows.map(({ errors, ...facts }) => {
    const counts = new Map();
    for (const e of errors || []) counts.set(e, (counts.get(e) || 0) + 1);
    const recurring = [...counts].filter(([, n]) => n >= 2).map(([e]) => e);
    const mastery =
      facts.attempts >= 3
        ? Math.round((100 * facts.correct) / facts.attempts)
        : null;
    return {
      facts: { ...facts, recurring },
      estimate: {
        mastery,
        review: recurring.length > 0 || (mastery !== null && mastery < 70),
      },
    };
  });
}
