import { shift } from "./schedule.mjs";
export function growth(state) {
  if (!state) return "Seed";
  if (!state.recent.at(-1)) return "Needs attention";
  return state.stage >= 2 ? "Growing" : "Sprout";
}
export async function metrics(query, clock, days) {
  const start = shift(clock.day, 1 - days);
  const week = shift(clock.day, -((new Date(clock.day).getUTCDay() + 6) % 7));
  const rows = await query(
    `SELECT to_char(answered AT TIME ZONE $2,'YYYY-MM-DD') AS day,
 count(*)::int AS total,count(*) FILTER(WHERE correct)::int AS right_count,
 count(*) FILTER(WHERE NOT correct AND confidence>=4)::int AS mismatches,
 count(*) FILTER(WHERE mode='review')::int AS reviews
 FROM garden_answers JOIN garden_sessions s ON s.owner=garden_answers.owner AND s.id=garden_answers.session
 WHERE s.owner=$1 AND answered >= ($3::date::timestamp AT TIME ZONE $2)
 AND answered < (($4::date+1)::timestamp AT TIME ZONE $2) GROUP BY 1 ORDER BY 1 DESC`,
    clock.zone,
    start,
    clock.day,
  );
  return {
    days,
    rows,
    weekly: rows
      .filter((x) => x.day >= week)
      .reduce((n, x) => n + x.reviews, 0),
    ...Object.fromEntries(
      ["total", "right_count", "mismatches", "reviews"].map((k) => [
        k,
        rows.reduce((n, x) => n + x[k], 0),
      ]),
    ),
  };
}

export async function weekly({ query, clock, a }) {
  const start = shift(
    clock.day,
    -((new Date(clock.day).getUTCDay() + 6) % 7) - 7 * a.weeksAgo,
  );
  const end = a.weeksAgo ? shift(start, 6) : clock.day;
  const days = await query(
    "SELECT day,policy,planned FROM garden_days WHERE owner=$1 AND day BETWEEN $2 AND $3",
    start,
    end,
  );
  const planned = new Set(
    days.flatMap((d) => [...d.planned, ...(d.policy.original || [])]),
  );
  const tasks = await query(
    "SELECT id FROM garden_tasks WHERE owner=$1 AND (finished AT TIME ZONE $2)::date BETWEEN $3::date AND $4::date",
    clock.zone,
    start,
    end,
  );
  const answers = await query(
    `SELECT e.concept,c.name,e.input FROM garden_events e JOIN garden_answers a ON a.owner=e.owner AND a.session=e.session AND a.question=e.question JOIN garden_concepts c ON c.owner=e.owner AND c.id=e.concept WHERE e.owner=$1 AND (a.answered AT TIME ZONE $2)::date BETWEEN $3::date AND $4::date ORDER BY e.seq`,
    clock.zone,
    start,
    end,
  );
  const topics = new Map();
  let correct = 0,
    retries = 0,
    scheduled = 0,
    mismatches = 0,
    repeated = 0;
  for (const { input: x, concept, name } of answers) {
    const row = topics.get(concept) || {
      concept,
      name,
      errors: 0,
      proof: 0,
      mismatch: 0,
    };
    if (x.correct) correct++;
    else {
      row.errors++;
      if (x.confidence >= 4) {
        mismatches++;
        row.mismatch++;
      }
    }
    if (x.immediate) retries++;
    if (x.repeated) repeated++;
    if (x.scheduled && !x.immediate) {
      scheduled++;
      if (x.correct && x.confidence >= 3 && !x.repeated) row.proof++;
    }
    topics.set(concept, row);
  }
  const rows = [...topics.values()];
  return {
    start,
    end,
    weeksAgo: a.weeksAgo,
    planned: planned.size,
    completed: tasks.filter((t) => planned.has(t.id)).length,
    correct,
    total: answers.length,
    retries,
    repeated,
    scheduled,
    mismatches,
    recurring: rows.filter((t) => t.errors >= 2),
    improved: rows.filter((t) => t.proof >= 2),
    priorities: rows
      .filter((t) => t.errors)
      .sort((a, b) => b.mismatch - a.mismatch || b.errors - a.errors)
      .slice(0, 3),
  };
}
