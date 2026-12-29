import { z } from "zod";
import { reserveJob } from "./ai.mjs";
const id = z.string().uuid(),
  byId = z.object({ id }).strict();
export const recallOps = {
  recallStart: z
    .object({ id, concept: id, kind: z.enum(["short", "teach"]) })
    .strict(),
  recallRead: byId,
  recallHint: z.object({ id, level: z.number().int().min(1).max(2) }).strict(),
  recallSubmit: z
    .object({ id, text: z.string().trim().min(1).max(3000) })
    .strict(),
  recallFeedback: z.object({ id, consent: z.literal(true) }).strict(),
  recallReport: byId,
};
const terms = (s) =>
  Array.from(new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []));
export function compare(response, points) {
  const words = new Set(terms(response));
  return points.map((point) => {
    const keys = terms(point).filter((x) => x.length > 2 || /\d/.test(x));
    return {
      point,
      shared: keys.filter((x) => words.has(x)),
      absent: keys.filter((x) => !words.has(x)),
    };
  });
}
const feedback = z
  .object({
    covered: z.array(z.number().int().nonnegative()).max(4),
    missing: z.array(z.number().int().nonnegative()).max(4),
    concerns: z
      .array(
        z
          .object({
            claim: z.string().trim().min(1).max(500),
            quote: z.string().trim().min(5).max(1500),
          })
          .strict(),
      )
      .max(3),
    uncertain: z.boolean(),
  })
  .strict();
function view(row) {
  const { name, title, points } = row.snapshot;
  const hints = [
    "Recall the main relationship or rule in " + title + ".",
    "Try using these terms: " +
      terms(points[0])
        .filter((w) => w.length > 3)
        .slice(0, 3)
        .join(", "),
  ];
  const base = {
    id: row.id,
    kind: row.kind,
    name,
    hints: hints.slice(0, row.hints),
  };
  if (!row.response) return base;
  return {
    ...base,
    source: row.source,
    version: row.version,
    title,
    excerpt: row.snapshot.excerpt,
    response: row.response,
    comparison: compare(row.response, points),
    feedback: row.feedback,
    reported: row.reported,
  };
}
export async function recall({
  query,
  one,
  a,
  action,
  Problem,
  options,
  clock,
}) {
  if (action === "recallStart") {
    const link = await one(
      `SELECT l.*,c.name,v.title FROM garden_links l JOIN garden_concepts c ON c.owner=l.owner AND c.id=l.concept JOIN garden_versions v ON v.owner=l.owner AND v.source=l.source AND v.version=l.version JOIN garden_sources s ON s.owner=l.owner AND s.id=l.source AND s.version=l.version WHERE l.owner=$1 AND l.concept=$2 AND c.confirmed AND NOT s.archived ORDER BY v.created DESC,l.source LIMIT 1`,
      a.concept,
    );
    const points = link.excerpt
      .split(/(?<=[.!?])\s+|\n+/)
      .filter((x) => x.trim())
      .slice(0, 4);
    await query(
      "INSERT INTO garden_recall(owner,id,concept,source,version,kind,snapshot,created) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING",
      a.id,
      a.concept,
      link.source,
      link.version,
      a.kind,
      JSON.stringify({
        name: link.name,
        title: link.title,
        points,
        excerpt: link.excerpt,
      }),
      clock.at,
    );
  }
  const row = await one(
    "SELECT * FROM garden_recall WHERE owner=$1 AND id=$2 FOR UPDATE",
    a.id,
  );
  if (action === "recallHint") {
    if (row.response || a.level > row.hints + 1)
      throw new Problem("Request the next hint before submitting.");
    return view(
      await one(
        "UPDATE garden_recall SET hints=greatest(hints,$3) WHERE owner=$1 AND id=$2 RETURNING *",
        a.id,
        a.level,
      ),
    );
  }
  if (action === "recallSubmit") {
    if (row.response && row.response !== a.text)
      throw new Problem("This attempt is already saved.", 409);
    return view(
      await one(
        "UPDATE garden_recall SET submitted=coalesce(submitted,$3),response=$4 WHERE owner=$1 AND id=$2 RETURNING *",
        a.id,
        clock.at,
        a.text,
      ),
    );
  }
  if (action === "recallReport")
    return view(
      await one(
        "UPDATE garden_recall SET reported=true WHERE owner=$1 AND id=$2 AND feedback IS NOT NULL RETURNING *",
        a.id,
      ),
    );
  if (action !== "recallFeedback" || row.feedback) return view(row);
  if (!row.response) throw new Problem("Write your answer first.");
  if (!options.model)
    throw new Problem(
      "AI feedback unavailable. Compare your answer with the passage.",
      503,
    );
  const job = await reserveJob(one, Problem, row, "feedback");
  return async (transaction) => {
    try {
      const signal = AbortSignal.any([
        AbortSignal.timeout(20000),
        ...(options.signal ? [options.signal] : []),
      ]);
      const { name, points, excerpt } = row.snapshot;
      const output = feedback.parse(
        await options.model(
          "Compare response with numbered source points. Return JSON {covered:number[],missing:number[],concerns:[{claim,quote}],uncertain:boolean}. Use zero-based indices, include each point exactly once. For a possible misconception use an exact claim from response and a contradicting exact quote from excerpt. Set uncertain true for insufficient evidence. No grade.",
          { name, points, excerpt, response: row.response },
          signal,
        ),
      );
      signal.throwIfAborted();
      const indices = [...output.covered, ...output.missing];
      if (
        indices.length !== points.length ||
        new Set(indices).size !== points.length ||
        indices.some((i) => i >= points.length) ||
        output.concerns.some(
          (c) => !row.response.includes(c.claim) || !excerpt.includes(c.quote),
        )
      )
        throw Error();
      return await transaction(async ({ query, one }) => {
        await query(
          "UPDATE garden_jobs SET status='ready' WHERE owner=$1 AND id=$2",
          job.id,
        );
        return view(
          await one(
            "UPDATE garden_recall SET feedback=coalesce(feedback,$3) WHERE owner=$1 AND id=$2 RETURNING *",
            a.id,
            JSON.stringify(output),
          ),
        );
      });
    } catch {
      await transaction(({ query }) =>
        query(
          "UPDATE garden_jobs SET status='failed' WHERE owner=$1 AND id=$2",
          job.id,
        ),
      );
      throw new Problem(
        "Unable to verify feedback. Your response is saved. Retry or compare the passage.",
        502,
      );
    }
  };
}
