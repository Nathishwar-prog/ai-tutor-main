import { z } from "zod";
import { steps } from "./projects.mjs";
export const findSchema = z
  .object({
    term: z.string().trim().min(1).max(100),
    type: z
      .enum(["all", "note", "concept", "mistake", "lesson", "challenge"])
      .default("all"),
    subject: z.string().uuid().optional(),
    archived: z.boolean().default(false),
    offset: z.number().int().min(0).max(100000).default(0),
  })
  .strict();
export async function find({ a, query, options }) {
  const lessons = [];
  if (options.course && ["all", "lesson"].includes(a.type)) {
    const index = await options.course();
    if (
      (
        await query(
          "SELECT 1 FROM file_enrollments WHERE user_id=$1 AND course_id=$2",
          index.c.id,
        )
      ).length
    )
      for (const [id, p] of index.pages)
        if (p.head.kind === "lesson")
          lessons.push({
            id,
            title: p.head.title,
            body: p.head.group + " " + (p.data?.description || ""),
          });
  }
  return query(
    `WITH sources AS (
SELECT s.id,s.version,v.title,v.body FROM garden_sources s JOIN garden_versions v ON v.owner=s.owner AND v.source=s.id AND v.version=s.version WHERE s.owner=$1 AND ($2 OR NOT s.archived) AND ($3::uuid IS NULL OR s.subject=$3)),
topics AS (SELECT c.id,c.name,c.confirmed FROM garden_concepts c WHERE c.owner=$1 AND (EXISTS(SELECT 1 FROM garden_links l JOIN sources s ON s.id=l.source AND s.version=l.version WHERE l.owner=$1 AND l.concept=c.id) OR ($3 IS NULL AND NOT EXISTS(SELECT 1 FROM garden_links l WHERE l.owner=$1 AND l.concept=c.id)))),
items(kind,title,body,path) AS (
SELECT 'note',title,body,'knowledge/'||id FROM sources
UNION ALL SELECT 'concept',name,'','concepts/'||id FROM topics
UNION ALL SELECT 'mistake',q.snapshot->>'name',concat_ws(' ',q.snapshot->>'prompt',q.snapshot->>'explanation'),'quizzes/'||q.session||'/results#answer-'||q.id FROM garden_questions q JOIN garden_answers r ON r.owner=q.owner AND r.session=q.session AND r.question=q.id JOIN sources s ON s.id=q.source WHERE q.owner=$1 AND NOT r.correct
UNION ALL SELECT 'challenge',t.name||' · '||j.title,j.body,'projects?concept='||t.id||'&step='||j.step FROM topics t CROSS JOIN jsonb_to_recordset($4::jsonb) AS j(title text,body text,step int) WHERE t.confirmed AND EXISTS(SELECT 1 FROM garden_links l JOIN garden_sources s ON s.owner=l.owner AND s.id=l.source AND l.version=s.version WHERE l.owner=$1 AND l.concept=t.id AND NOT s.archived)
UNION ALL SELECT 'lesson',j.title,j.body,'/course/python/'||j.id FROM jsonb_to_recordset($5::jsonb) AS j(id text,title text,body text) WHERE $3 IS NULL OR EXISTS(SELECT 1 FROM garden_subjects WHERE owner=$1 AND id=$3 AND lower(name)='python'))
SELECT kind,title,path,substring(body FROM greatest(1,strpos(lower(body),lower($6))-50) FOR 180) AS snippet FROM items WHERE ($7='all' OR kind=$7) AND strpos(lower(title||' '||body),lower($6))>0 ORDER BY lower(title)=lower($6) DESC,strpos(lower(title),lower($6))>0 DESC,lower(title),path LIMIT 11 OFFSET $8`,
    a.archived,
    a.subject ?? null,
    JSON.stringify(steps.map((x, step) => ({ step, title: x[1], body: x[2] }))),
    JSON.stringify(lessons),
    a.term,
    a.type,
    a.offset,
  );
}
