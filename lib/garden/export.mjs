const tables = {
  subjects: "id,name,archived FROM garden_subjects WHERE owner=$1 ORDER BY id",
  notes:
    "v.source,v.version,s.subject,s.archived,v.title,v.body,v.created FROM garden_versions v JOIN garden_sources s ON s.owner=v.owner AND s.id=v.source WHERE v.owner=$1 ORDER BY v.source,v.version",
  concepts: "id,name,confirmed FROM garden_concepts WHERE owner=$1 ORDER BY id",
  links:
    "concept,source,version,excerpt FROM garden_links WHERE owner=$1 ORDER BY concept,source,version",
  relationships:
    "foundation,topic,kind,suggested FROM garden_edges WHERE owner=$1 ORDER BY id",
  sessions:
    "id,mode,started,finished FROM garden_sessions WHERE owner=$1 ORDER BY id",
  answers:
    "a.session,a.question,q.concept,q.source,q.version,q.snapshot->>'prompt' AS prompt,q.snapshot->'options'->(a.choice) AS response,a.correct,a.confidence,a.answered FROM garden_answers a JOIN garden_questions q ON q.owner=a.owner AND q.session=a.session AND q.id=a.question WHERE a.owner=$1 ORDER BY a.session,a.question",
  mistakes:
    "session,question,answered,confidence FROM garden_answers WHERE owner=$1 AND NOT correct ORDER BY session,question",
  reviews:
    "concept,session,question,state FROM garden_events WHERE owner=$1 ORDER BY seq",
  goals:
    "id,revision,spec,created FROM garden_targets WHERE owner=$1 ORDER BY id,revision",
  activities:
    "id,day,activity,session,started,finished,evidence FROM garden_tasks WHERE owner=$1 ORDER BY id",
  recall:
    "concept,source,version,kind,hints,response,submitted FROM garden_recall WHERE owner=$1 ORDER BY id",
  projects:
    "concept,step,draft,hints,history FROM garden_work WHERE owner=$1 ORDER BY concept,step",
  choices:
    "concept,feedback,until_day FROM garden_choices WHERE owner=$1 ORDER BY concept",
};
function cell(x) {
  let v = String(x ?? "");
  if (/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(v)) v = "'" + v;
  return '"' + v.replaceAll('"', '""') + '"';
}
export async function* records(db, owner, csv = false) {
  const timestamp = new Date().toISOString();
  yield csv
    ? "version,exportedAt,source,versionNumber,subject,archived,title,body,created\r\n"
    : JSON.stringify({ version: 1, exportedAt: timestamp }).slice(0, -1);
  for (const [key, sql] of Object.entries(tables)) {
    if (csv && key !== "notes") continue;
    if (!csv) yield ',"' + key + '":[';
    for (let offset = 0; ; offset += 50) {
      const { rows } = await db.query("SELECT " + sql + " LIMIT 50 OFFSET $2", [
        owner,
        offset,
      ]);
      for (const [i, r] of rows.entries())
        yield csv
          ? [
              1,
              timestamp,
              r.source,
              r.version,
              r.subject,
              r.archived,
              r.title,
              r.body,
              new Date(r.created).toISOString(),
            ]
              .map(cell)
              .join(",") + "\r\n"
          : (i || offset ? "," : "") + JSON.stringify(r);
      if (rows.length < 50) break;
    }
    if (!csv) yield "]";
  }
  if (!csv) yield "}";
}
