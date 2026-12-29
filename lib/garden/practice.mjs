import { record, planner } from "./schedule.mjs";
import { randomInt } from "node:crypto";
import { z } from "zod";
const id = z.string().uuid();
export const practiceOps = {
  review: z.object({ session: id, short: z.boolean().default(false) }).strict(),
  start: z
    .object({
      session: id,
      job: id.optional(),
      mode: z.enum(["weak", "due", "mixed"]).default("mixed"),
      concepts: z.array(id).min(1).max(10),
    })
    .strict(),
  resume: z.object({ session: id }).strict(),
  answer: z
    .object({
      session: id,
      question: id,
      choice: z.number().int().min(0).max(5),
      confidence: z.number().int().min(1).max(5),
    })
    .strict(),
};
// Only use a worked example when the current source explicitly supplies its rule.
export function examples(excerpt) {
  const out = [];
  function add(prompt, right, wrong, explanation) {
    const key = randomInt(2);
    out.push({
      prompt,
      key,
      options: key ? [wrong, right] : [right, wrong],
      explanation,
    });
  }
  for (const n of [3, 6, 9]) {
    if (
      excerpt.includes(
        "map returns a new array containing the result of calling a function on each element.",
      )
    ) {
      add(
        "What is [" + n + ", 1].map(x => x + 2)?",
        "[" + (n + 2) + ", 3]",
        "[" + n + ", 1]",
        "Add two to both inputs and collect the returned values in a new array.",
      );
    }
    if (excerpt.includes("Assignment does not copy a Python list.")) {
      add(
        "In Python, x = [" +
          n +
          "], y = x, then y.append(0). What does x contain?",
        "[" + n + ", 0]",
        "[" + n + "]",
        "Assignment gives both names the same list. Appending through y changes x too.",
      );
    }
    if (excerpt.includes("The end index of a slice is excluded.")) {
      add(
        "Which values does list(range(12))[" +
          (n - 1) +
          ":" +
          (n + 1) +
          "] contain?",
        "[" + (n - 1) + ", " + n + "]",
        "[" + (n - 1) + ", " + n + ", " + (n + 1) + "]",
        "Start at " + (n - 1) + " and stop before " + (n + 1) + ".",
      );
    }
  }
  return out;
}
function recall(link, index) {
  const words = [...new Set(link.excerpt.match(/[\p{L}\p{N}]+/gu) || [])];
  if (words.length < 2) return null;
  const candidates = words.filter((w) => w.length >= 4 || /\d/.test(w));
  const pool = candidates.length ? candidates : words;
  const token = pool[index];
  if (!token) return null;
  const options = [token, ...words.filter((x) => x !== token).slice(0, 3)];
  const key = randomInt(options.length);
  [options[0], options[key]] = [options[key], options[0]];
  return {
    prompt:
      "Complete the saved passage. " +
      link.excerpt.replace(/[\p{L}\p{N}]+/gu, (word) =>
        word === token ? "____" : word,
      ),
    options,
    key,
    explanation: "Your source states “" + link.excerpt + "”.",
  };
}
export async function practice({
  query,
  one,
  a,
  action,
  Problem,
  options,
  clock,
  prefs,
}) {
  const sid = a.session;
  const [existing] = await query(
    "SELECT id FROM garden_sessions WHERE owner=$1 AND id=$2",
    sid,
  );
  if (["start", "review"].includes(action) && !existing) {
    if (a.mode === "due") {
      const { due } = await planner(query, prefs, clock.day);
      a.concepts = a.concepts.filter((id) => due.some((c) => c.concept === id));
    }
    if (a.mode === "weak") {
      const weak = await query(
        "SELECT DISTINCT ON(concept) concept,state FROM garden_events WHERE owner=$1 ORDER BY concept,seq DESC",
      );
      a.concepts = a.concepts.filter((id) =>
        weak.some((c) => c.concept === id && c.state.recent.includes(false)),
      );
    }
    if (!a.concepts.length && a.mode)
      throw new Problem(
        "No selected concepts match this mode. Try mixed practice.",
      );
    if (!a.concepts.length) throw new Problem("No reviews due.");
    await query(
      "INSERT INTO garden_sessions(owner,id,mode,started) VALUES($1,$2,$3,$4)",
      sid,
      action === "review" ? "review" : "practice",
      clock.at,
    );
    let n = 0;
    const prompts = new Set();
    for (const concept of new Set(a.concepts)) {
      const link = await one(
        `SELECT l.*,c.name,s.subject,v.title,(SELECT d.filename||' · page '||p.key FROM garden_documents d CROSS JOIN LATERAL jsonb_each_text(d.saved) p WHERE d.owner=l.owner AND p.value=l.source::text LIMIT 1) AS attribution FROM garden_links l JOIN garden_concepts c ON c.owner=l.owner AND c.id=l.concept
 JOIN garden_sources s ON s.owner=l.owner AND s.id=l.source AND s.version=l.version
 JOIN garden_versions v ON v.owner=l.owner AND v.source=l.source AND v.version=l.version
 WHERE l.owner=$1 AND l.concept=$2 AND c.confirmed AND NOT s.archived AND ($3::uuid IS NULL OR EXISTS(SELECT 1 FROM garden_jobs j WHERE j.owner=l.owner AND j.id=$3 AND j.source=l.source AND j.version=l.version)) ORDER BY v.created DESC,l.source LIMIT 1`,
        concept,
        a.job ?? null,
      );
      let generated;
      if (a.job) {
        const job = await one(
          "SELECT result FROM garden_jobs WHERE owner=$1 AND id=$2 AND status='ready' AND kind='question' AND concept=$3 AND source=$4 AND version=$5",
          a.job,
          concept,
          link.source,
          link.version,
        );
        generated = { ...job.result, generated: true };
      }

      const seen = await query(
        "SELECT lower(trim(snapshot->>'prompt')) AS prompt,count(*)::int AS times,max(s.started) AS last FROM garden_questions q JOIN garden_sessions s ON s.owner=q.owner AND s.id=q.session WHERE q.owner=$1 AND q.concept=$2 GROUP BY 1",
        concept,
      );
      const prior = new Map(seen.map((x) => [x.prompt, x]));
      const exposure = (q) => prior.get(q.prompt.trim().toLowerCase());
      const manual = options.manual?.(link, seen.length);
      const bank =
        generated || manual
          ? [generated ?? manual]
          : (
              await query(
                "SELECT result FROM garden_jobs WHERE owner=$1 AND concept=$2 AND source=$3 AND version=$4 AND status='ready' AND kind='question' ORDER BY created DESC LIMIT 50",
                concept,
                link.source,
                link.version,
              )
            ).map((x) => ({ ...x.result, generated: true }));
      if (!manual && !generated) bank.push(...examples(link.excerpt));
      if (!manual && !generated)
        for (let i = 0; i < 24; i++) {
          const q = recall(link, i);
          if (!q) break;
          bank.push({ ...q, cloze: true });
        }
      const question = bank
        .filter((q) => !prompts.has(q.prompt.trim().toLowerCase()))
        .sort(
          (x, y) =>
            new Date(exposure(x)?.last ?? 0) - new Date(exposure(y)?.last ?? 0),
        )[0];
      if (!question && bank.length)
        throw new Problem(
          "These concepts have only the same prompt. Link a different passage or practice one at a time.",
        );
      if (question) {
        prompts.add(question.prompt.trim().toLowerCase());
        question.exposure = {
          times: exposure(question)?.times || 0,
          mode: a.mode || action,
          difficulty: question.cloze
            ? "Recognition · complete a passage"
            : "Concept check · choose the best explanation or outcome",
        };
      }
      if (!question)
        throw new Problem("Link a passage with at least two different words.");
      await query(
        "INSERT INTO garden_questions(owner,session,position,concept,source,version,subject,snapshot) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
        sid,
        n++,
        concept,
        link.source,
        link.version,
        link.subject,
        JSON.stringify({
          ...question,
          name: link.name,
          title:
            link.attribution && !link.title.includes(link.attribution)
              ? link.title + " · " + link.attribution
              : link.title,
          excerpt: question.excerpt ?? link.excerpt,
        }),
      );
    }
  }
  const session = await one(
    "SELECT id,mode,finished FROM garden_sessions WHERE owner=$1 AND id=$2 FOR UPDATE",
    sid,
  );
  const questions = await query(
    `SELECT q.*,a.choice,a.confidence,a.correct FROM garden_questions q LEFT JOIN garden_answers a ON a.owner=q.owner AND a.session=q.session AND a.question=q.id WHERE q.owner=$1 AND q.session=$2 ORDER BY position`,
    sid,
  );
  if (action === "answer") {
    const q = questions.find((x) => x.id === a.question);
    if (!q) throw new Problem("Unknown question", 404);
    if (q.choice !== null) {
      if (q.choice !== a.choice || q.confidence !== a.confidence)
        throw new Problem("Answer already recorded", 409);
    } else {
      if (
        session.finished ||
        questions.find((x) => x.choice === null) !== q ||
        a.choice >= q.snapshot.options.length
      )
        throw new Problem("Choose a valid option for the current question.");
      q.choice = a.choice;
      q.confidence = a.confidence;
      q.correct = a.choice === q.snapshot.key;
      await query(
        "INSERT INTO garden_answers(owner,session,question,choice,confidence,correct,answered) VALUES($1,$2,$3,$4,$5,$6,$7)",
        sid,
        q.id,
        q.choice,
        q.confidence,
        q.correct,
        clock.at,
      );
      await record(query, q, session, clock);
      await query(
        "UPDATE garden_tasks SET finished=$3,evidence=$4 WHERE owner=$1 AND session=$2 AND finished IS NULL",
        sid,
        clock.at,
        JSON.stringify({
          type: "answer",
          question: q.id,
          correct: q.correct,
          confidence: q.confidence,
        }),
      );
      options.onGrade?.({
        concept: q.concept,
        confidence: q.confidence,
        correct: q.correct,
      });
      if (questions.every((x) => x.choice !== null)) {
        await query(
          "UPDATE garden_sessions SET finished=$3 WHERE owner=$1 AND id=$2",
          sid,
          clock.at,
        );
        session.finished = true;
      }
    }
  }
  const current = questions.find((x) => x.choice === null);
  return {
    id: sid,
    total: questions.length,
    score: questions.filter((q) => q.correct).length,
    exposure: current?.snapshot.exposure,
    current: current
      ? {
          id: current.id,
          prompt: current.snapshot.prompt,
          options: current.snapshot.options,
        }
      : null,
    results: questions
      .filter((x) => x.choice !== null)
      .map((q) => ({
        id: q.id,
        session: sid,
        concept: q.concept,
        source: q.source,
        version: q.version,
        choice: q.choice,
        confidence: q.confidence,
        correct: q.correct,
        ...q.snapshot,
      })),
  };
}
