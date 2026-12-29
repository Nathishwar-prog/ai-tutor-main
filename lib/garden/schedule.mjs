export function local(now, zone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return {
    day: [parts.year, parts.month, parts.day].join("-"),
    time: parts.hour + ":" + parts.minute,
  };
}
export function shift(day, n) {
  return new Date(Date.parse(day + "T12:00:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function transition(
  prev,
  { day, correct, confidence, mode, repeated = false, immediate = false },
  intervals = [1, 2, 4, 7, 14],
) {
  const scheduled = mode === "review" && prev?.due <= day;
  const mismatch = !correct && confidence >= 4,
    low = confidence <= 2;
  const advance = correct && scheduled && !low && !repeated && !immediate;
  const stage = correct
    ? Math.min(intervals.length - 1, (prev?.stage || 0) + Number(advance))
    : 0;
  let due = shift(day, intervals[low || repeated || immediate ? 0 : stage]);
  if (correct && !scheduled && prev?.due < due) due = prev.due;
  const reason = mismatch
    ? "Possible misconception. Compare your confident answer with the source."
    : !correct
      ? "Incorrect. Read the explanation and try again."
      : repeated || immediate
        ? "Practice recorded. Check again with a fresh question before increasing spacing."
        : low
          ? "Correct but uncertain. Check again soon."
          : advance
            ? "Successful scheduled review. Spacing increased up to the interval limit."
            : prev
              ? "Extra practice keeps your existing review date."
              : "First success. Check recall tomorrow.";
  return {
    version: 2,
    stage,
    due,
    reason,
    priority: mismatch ? 4 : !correct ? 3 : low ? 2 : 1,
    mismatch,
    count: (prev?.count || 0) + 1,
    recent: [...(prev?.recent || []), correct].slice(-5),
  };
}
export async function record(query, q, session, clock) {
  const [prev] = await query(
    "SELECT state FROM garden_events WHERE owner=$1 AND concept=$2 ORDER BY seq DESC LIMIT 1",
    q.concept,
  );

  const [history] = await query(
    "SELECT bool_or(lower(trim(q.snapshot->>'prompt'))=lower(trim($3))) AS repeated, max(a.answered)>$4::timestamptz-interval '15 minutes' AS immediate FROM garden_questions q JOIN garden_answers a ON a.owner=q.owner AND a.session=q.session AND a.question=q.id WHERE q.owner=$1 AND q.concept=$2 AND q.id<>$5",
    q.concept,
    q.snapshot.prompt,
    clock.at,
    q.id,
  );
  const input = {
    repeated: !!history.repeated,
    immediate: !!history.immediate,
    scheduled:
      session.mode === "review" && !!prev && prev.state.due <= clock.day,
    ...clock,
    mode: session.mode,
    correct: q.correct,
    confidence: q.confidence,
  };
  const state = transition(prev?.state, input);
  await query(
    "INSERT INTO garden_events(owner,session,question,concept,input,state) VALUES($1,$2,$3,$4,$5,$6)",
    session.id,
    q.id,
    q.concept,
    JSON.stringify(input),
    JSON.stringify(state),
  );
}

export async function planner(query, prefs, day) {
  const due = await query(
    "WITH latest AS (SELECT DISTINCT ON (concept) concept,state,seq FROM garden_events WHERE owner=$1 ORDER BY concept,seq DESC) SELECT concept,c.name,state,seq FROM latest JOIN garden_concepts c ON c.id=concept AND c.owner=$1 WHERE c.confirmed AND state->>'due'<=$2 AND NOT EXISTS(SELECT 1 FROM garden_deferrals d WHERE d.owner=$1 AND d.concept=latest.concept AND d.seq=latest.seq AND d.until_day>$2) AND EXISTS(SELECT 1 FROM garden_links l JOIN garden_sources s ON s.id=l.source AND s.owner=l.owner AND s.version=l.version WHERE l.owner=$1 AND NOT s.archived AND l.concept=latest.concept) ORDER BY (state->>'priority')::int DESC,state->>'due',concept",
    day,
  );
  const [pending] = await query(
    "SELECT id FROM garden_sessions WHERE owner=$1 AND mode='review' AND finished IS NULL LIMIT 1",
  );
  return {
    day,
    due,
    pending: pending?.id,
    size: Math.min(10, Math.floor(prefs.minutes / 2), due.length),
  };
}

export async function deliver(
  query,
  prefs,
  clock,
  plan,
  channel = "app",
  send,
) {
  if (
    prefs.paused ||
    (prefs.study_days &&
      !prefs.study_days.includes(new Date(clock.day).getUTCDay())) ||
    !(channel === "app" ? prefs.reminders : prefs.email_reminders) ||
    clock.time < prefs.study_time ||
    !plan.due.length
  )
    return false;
  const rows = await query(
    "INSERT INTO garden_reminders(owner,day,channel) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING day",
    clock.day,
    channel,
  );
  if (channel === "email") {
    if (rows.length) await send(clock.day);
    return !!rows.length;
  }
  const [row] = await query(
    "SELECT dismissed FROM garden_reminders WHERE owner=$1 AND day=$2 AND channel='app'",
    clock.day,
  );
  return !row.dismissed;
}
