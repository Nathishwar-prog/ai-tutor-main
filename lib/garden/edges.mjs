import { z } from "zod";
import { reserveJob } from "./ai.mjs";
const id = z.string().uuid(),
  kind = z.enum(["requires", "related"]);
export const edgeOps = {
  edge: z
    .object({ id: id.optional(), foundation: id, topic: id, kind })
    .strict(),
  unlink: z.object({ id }).strict(),
  suggestEdge: z
    .object({ foundation: id, topic: id, consent: z.literal(true) })
    .strict(),
};
export async function edge(ctx) {
  const { query, one, a, action, Problem, options } = ctx;
  if (action === "unlink")
    return one(
      "DELETE FROM garden_edges WHERE owner=$1 AND id=$2 RETURNING id",
      a.id,
    );
  if (a.foundation === a.topic)
    throw new Problem("Choose two different concepts.");
  const names = await query(
    "SELECT id,name FROM garden_concepts WHERE owner=$1 AND confirmed AND id IN ($2,$3) ORDER BY id=$2 DESC",
    a.foundation,
    a.topic,
  );
  if (names.length !== 2)
    throw new Problem("Choose two confirmed concepts.", 404);
  if (action === "suggestEdge") {
    if (!options.model)
      throw new Problem(
        "Suggestions unavailable. Add a connection manually.",
        503,
      );
    const link = await one(
      "SELECT l.source,l.version,l.concept FROM garden_links l JOIN garden_sources s ON s.owner=l.owner AND s.id=l.source AND s.version=l.version WHERE l.owner=$1 AND l.concept=$2 AND NOT s.archived LIMIT 1",
      a.topic,
    );
    const job = await reserveJob(one, Problem, link, "relationship");
    return async (transaction) => {
      try {
        const result = z
          .object({ kind })
          .strict()
          .parse(
            await options.model(
              "Return JSON {kind:'requires'} if the first topic is a prerequisite of the second, {kind:'related'} if otherwise related or {} if unsupported.",
              { topics: names.map((x) => x.name) },
              AbortSignal.timeout(20000),
            ),
          );
        return await transaction(async (tx) => {
          await tx.query(
            "UPDATE garden_jobs SET status='ready' WHERE owner=$1 AND id=$2",
            job.id,
          );
          return edge({
            ...ctx,
            ...tx,
            action: "proposal",
            a: { ...a, ...result },
          });
        });
      } catch (e) {
        await transaction((tx) =>
          tx.query(
            "UPDATE garden_jobs SET status='failed' WHERE owner=$1 AND id=$2",
            job.id,
          ),
        );
        if (e instanceof Problem) throw e;
        throw new Problem(
          "No supported connection returned. Try again or connect manually.",
          502,
        );
      }
    };
  }
  const edges = await query(
    "SELECT * FROM garden_edges WHERE owner=$1 AND id IS DISTINCT FROM $2",
    a.id ?? null,
  );
  if (
    edges.some(
      (e) =>
        e.kind === a.kind &&
        ((e.foundation === a.foundation && e.topic === a.topic) ||
          (a.kind === "related" &&
            e.foundation === a.topic &&
            e.topic === a.foundation)),
    )
  )
    throw new Problem("Connection already exists.");
  if (a.kind === "requires") {
    const seen = new Set([a.topic]);
    for (const node of seen)
      for (const e of edges)
        if (!e.suggested && e.kind === "requires" && e.foundation === node)
          seen.add(e.topic);
    if (seen.has(a.foundation))
      throw new Problem("This prerequisite would create a cycle.");
  }
  if (a.id)
    return one(
      "UPDATE garden_edges SET foundation=$2,topic=$3,kind=$4,suggested=false WHERE owner=$1 AND id=$5 RETURNING id",
      a.foundation,
      a.topic,
      a.kind,
      a.id,
    );
  return one(
    "INSERT INTO garden_edges(owner,foundation,topic,kind,suggested) VALUES($1,$2,$3,$4,$5) RETURNING id",
    a.foundation,
    a.topic,
    a.kind,
    action === "proposal",
  );
}
