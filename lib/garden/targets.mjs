import { z } from "zod";
import { shift } from "./schedule.mjs";
const id = z.string().uuid();
export const studyDays = z
  .array(z.number().int().min(0).max(6))
  .min(1)
  .max(7)
  .refine((x) => new Set(x).size === x.length);
export const targetOps = {
  targets: z.object({}).strict(),
  target: z
    .object({
      id,
      revision: z.number().int().nonnegative(),
      title: z.string().trim().min(1).max(96),
      deadline: z.iso.date(),
      days: studyDays,
      priority: z.number().int().min(1).max(3),
      concepts: z.array(id).min(1).max(100),
    })
    .strict(),
};
export async function targets({ query, clock, prefs, action, a, Problem }) {
  const { day } = clock;
  const goals = await query(
    "SELECT DISTINCT ON(id) id,revision,spec,baseline FROM garden_targets WHERE owner=$1 ORDER BY id,revision DESC",
  );
  if (!goals.length && action !== "target") return [];
  const topics = await query(
    `SELECT c.id,c.name,e.seq,e.state FROM garden_concepts c LEFT JOIN LATERAL (SELECT ev.seq,CASE WHEN d.until_day>ev.state->>'due' THEN ev.state||jsonb_build_object('due',d.until_day) ELSE ev.state END AS state FROM garden_events ev LEFT JOIN garden_deferrals d USING(owner,concept,seq) WHERE ev.owner=c.owner AND ev.concept=c.id ORDER BY ev.seq DESC LIMIT 1) e ON true WHERE c.owner=$1 AND c.confirmed AND EXISTS(SELECT 1 FROM garden_links l JOIN garden_sources s ON l.source=s.id AND s.owner=l.owner AND s.version=l.version WHERE l.owner=c.owner AND l.concept=c.id AND NOT s.archived)`,
  );
  const byId = new Map(topics.map((t) => [t.id, t]));
  if (action === "target") {
    const { id, revision, ...spec } = a;
    if (spec.deadline < day || spec.deadline > shift(day, 730))
      throw new Problem("Choose today or a date within two years.");
    if (
      spec.concepts.some((c) => !byId.has(c)) ||
      new Set(spec.concepts).size !== spec.concepts.length
    )
      throw new Problem("Choose confirmed concepts with current sources.");
    const current = goals.find((g) => g.id === id);
    if ((current?.revision || 0) !== revision) {
      if (
        current?.revision === revision + 1 &&
        Object.keys(spec).every(
          (k) => JSON.stringify(spec[k]) === JSON.stringify(current.spec[k]),
        )
      )
        return current;
      throw new Problem("This goal changed. Refresh and try again.", 409);
    }
    if (!current && goals.length >= 30)
      throw new Problem("Edit one of your existing goals.");
    await query(
      "INSERT INTO garden_targets(owner,id,revision,spec,baseline,created) VALUES($1,$2,$3,$4,coalesce($5::bigint,(SELECT coalesce(max(seq),0) FROM garden_events WHERE owner=$1)),$6)",
      id,
      revision + 1,
      JSON.stringify(spec),
      current?.baseline ?? null,
      clock.at,
    );
    return { id, revision: revision + 1 };
  }
  const used = new Map(),
    allocated = new Map();
  const [today] = await query(
    "SELECT coalesce(sum((item->>'minutes')::int),0)::int AS minutes FROM garden_tasks WHERE owner=$1 AND day=$2 AND finished IS NOT NULL",
    day,
  );
  used.set(day, today.minutes);
  return goals
    .map(({ id, revision, spec, baseline }) => ({
      id,
      revision,
      ...spec,
      baseline,
    }))
    .sort(
      (x, y) =>
        x.priority - y.priority ||
        x.deadline.localeCompare(y.deadline) ||
        x.id.localeCompare(y.id),
    )
    .map((g) => {
      const days = [];
      for (let d = day; d <= g.deadline && !prefs.paused; d = shift(d, 1)) {
        const weekday = new Date(d).getUTCDay();
        if (g.days.includes(weekday) && prefs.study_days.includes(weekday))
          days.push(d);
      }
      const capacity = days.reduce(
        (sum, d) => sum + Math.max(0, prefs.minutes - (used.get(d) || 0)),
        0,
      );
      const work = [];
      let missing = 0,
        done = 0;
      for (const id of g.concepts) {
        const t = byId.get(id);
        if (!t) {
          missing++;
          continue;
        }
        const attempted = Number(t.seq) > Number(g.baseline);
        if (attempted) done++;
        const due = t.state?.due <= g.deadline;
        if (!attempted || due) {
          const earliest = attempted ? t.state.due : day;
          const minutes = t.state ? 2 : 3;
          const shared = allocated
            .get(id)
            ?.find((d) => days.includes(d) && d >= earliest);
          const date =
            shared ||
            days.find(
              (d) =>
                d >= earliest && (used.get(d) || 0) + minutes <= prefs.minutes,
            );
          if (date && !shared) {
            used.set(date, (used.get(date) || 0) + minutes);
            allocated.set(id, [...(allocated.get(id) || []), date]);
          }
          work.push({ id, name: t.name, date, minutes, review: attempted });
        }
      }
      return {
        ...g,
        work,
        done,
        missing,
        capacity,
        minutes: work.reduce((n, w) => n + w.minutes, 0),
        shortfall: work.filter((w) => !w.date).length,
        expired: g.deadline < day,
      };
    });
}
