import { z } from "zod";
import { QuizSchema, correct, validSelection } from "../studio/quiz.mjs";
import { inspect } from "../html/check.mjs";
const str = z.string().trim().min(1),
  id = str
    .max(255)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .refine((s) => !(s in Object.prototype)),
  pct = z.number().min(0).max(100);
const entity = z
  .object({
    id,
    title: str,
    description: z.string().optional(),
    difficulty: str.optional(),
    estimatedDurationMinutes: z.number().nonnegative().optional(),
    dependsOn: z.array(id).optional(),
  })
  .passthrough();
const strings = z.array(str).optional(),
  ordered = entity.extend({ order: z.number().int().positive() });
const task = entity.extend({
  instructions: strings,
  xp: z.number().nonnegative().optional(),
  objective: str.optional(),
  problemStatement: str.optional(),
  solution: z.object({ code: z.string().optional() }).optional(),
  completion: z
    .object({
      allowRetry: z.boolean().optional(),
      requireAllRules: z.boolean().optional(),
      saveAttempts: z.boolean().optional(),
    })
    .optional(),
  editor: z
    .object({
      language: str,
      fileName: str.optional(),
      theme: str.optional(),
      starterCode: z.string().max(12000).optional(),
    })
    .passthrough()
    .optional(),
  validation: z
    .object({
      passingPercentage: pct.optional(),
      rules: z
        .array(
          z.object({
            label: str,
            path: str,
            attrs: z
              .record(z.string(), z.union([str, z.literal(true)]))
              .optional(),
            content: z.union([str, z.literal(true)]).optional(),
            count: z.number().int().positive().optional(),
          }),
        )
        .min(1)
        .optional(),
    })
    .passthrough()
    .optional(),
  hints: z
    .array(
      z.union([str, z.object({ text: str, level: z.number().optional() })]),
    )
    .optional(),
});
const unit = entity.extend({ practicalTasks: z.array(task).optional() });
const lesson = ordered.extend({
  syntax: z.object({ template: z.string() }).optional(),
  commonMistakes: z
    .array(
      z.object({
        title: str,
        incorrectCode: z.string(),
        correctCode: z.string(),
        reason: str,
        solution: str,
      }),
    )
    .optional(),
  nextLesson: z
    .object({ id, title: str, introduction: z.string().optional() })
    .nullable()
    .optional(),
  practicalTasks: z.array(task).optional(),
  explanation: z.array(z.object({ title: str, content: str })).optional(),
  examples: z
    .array(entity.extend({ code: z.string(), language: str }))
    .optional(),
  visualizations: z
    .array(
      entity.extend({
        nodes: z.array(
          z.object({ id, label: str, description: z.string().optional() }),
        ),
        edges: z
          .array(z.object({ from: id, to: id, label: str.optional() }))
          .optional(),
        animationSteps: z
          .array(z.object({ highlight: id, explanation: str }))
          .optional(),
      }),
    )
    .optional(),
});
const schema = z.object({
  schemaVersion: z.literal(3),
  course: entity.extend({
    title: str.max(255),
    slug: id,
    description: str,
    category: str.max(255),
    startingLevel: str.max(50),
    settings: z
      .object({ passingPercentage: pct.optional() })
      .catchall(z.boolean())
      .optional(),
    completionCriteria: z
      .object({
        requiredLessonPercentage: pct.optional(),
        requiredTaskPercentage: pct.optional(),
        minimumQuizScore: pct.optional(),
        finalProjectRequired: z.boolean().optional(),
      })
      .optional(),
    levels: z
      .array(
        ordered.extend({
          chapters: z
            .array(ordered.extend({ lessons: z.array(lesson).min(1) }))
            .min(1),
        }),
      )
      .min(1),
    miniProjects: z.array(unit).optional(),
    finalProject: z.union([unit, z.object({}).strict()]).optional(),
  }),
});
export const sorted = (a) => [...(a || [])].sort((x, y) => x.order - y.order);
export function pages(c) {
  const list = [];
  let chapterIndex = 0;
  function assessment(q, scope) {
    if (q?.questions?.length && c.settings?.enableQuizzes !== false)
      list.push({
        id: "assessment:" + scope,
        title: q.title || "Assessment",
        quiz: q,
        kind: "Assessment",
      });
  }
  for (const level of sorted(c.levels)) {
    for (const ch of sorted(level.chapters)) {
      const chapter = chapterIndex++;
      sorted(ch.lessons).forEach((l, i) =>
        list.push({
          ...l,
          kind: "Lesson",
          level,
          ch,
          chapter,
          topic: i,
          first: i === 0,
        }),
      );
      assessment(ch.assessment || ch.quiz, ch.id);
    }
    assessment(level.assessment || level.quiz, level.id);
  }
  for (const p of c.miniProjects || [])
    list.push({ ...p, kind: "Mini project" });
  if (c.finalProject?.id)
    list.push({ ...c.finalProject, kind: "Final project" });
  assessment(c.finalAssessment, "final:course");
  return list;
}
export function validate(doc) {
  const result = schema.safeParse(doc);
  if (!result.success) {
    const e = result.error.issues[0];
    throw Error(e.path.join(".") + " — " + e.message);
  }
  const c = doc.course,
    ids = new Set(["html-studio"]);
  function unique(item) {
    if (ids.has(item.id)) throw Error("Duplicate or reserved ID: " + item.id);
    ids.add(item.id);
  }
  function check(x, depth = 0) {
    if (depth > 32) throw Error("Document nested too deeply");
    if (x && typeof x === "object")
      for (const [k, v] of Object.entries(x)) {
        if (["__proto__", "constructor", "prototype"].includes(k))
          throw Error("Invalid property");
        check(v, depth + 1);
      }
  }
  check(doc);
  unique(c);
  if (c.completionCriteria?.finalProjectRequired && !c.finalProject?.id)
    throw Error("A required final project is missing");
  for (const level of c.levels) {
    unique(level);
    for (const ch of level.chapters) unique(ch);
    for (const x of [level, ...level.chapters, c])
      for (const q of [x.quiz, x.assessment, x.finalAssessment])
        if (q && Object.keys(q).length && !q.questions?.length)
          throw Error(x.id + ": missing assessment questions");
  }
  const list = pages(c);
  for (const group of [
    c.levels,
    ...c.levels.map((l) => l.chapters),
    ...c.levels.flatMap((l) => l.chapters.map((ch) => ch.lessons)),
  ])
    if (new Set(group.map((x) => x.order)).size !== group.length)
      throw Error("Duplicate order in " + group[0].id);
  for (const p of list) {
    unique(p);
    if (
      p.nextLesson?.id &&
      !list.some(
        (x) =>
          x.kind === "Lesson" &&
          x.id === p.nextLesson.id &&
          list.indexOf(x) > list.indexOf(p),
      )
    )
      throw Error(p.id + ": invalid nextLesson reference");
    for (const d of p.dependsOn || [])
      if (!list.some((x) => x.id === d && list.indexOf(x) < list.indexOf(p)))
        throw Error(p.id + ": invalid dependency " + d);
    for (const t of p.practicalTasks || []) {
      unique(t);
      if (
        t.validation?.type === "html_structure" &&
        (!t.validation.rules ||
          t.editor?.language !== "html" ||
          c.settings?.enableCodeEditor === false)
      )
        throw Error(t.id + ": HTML rules require an HTML editor and rules");
      if (t.validation?.rules && t.validation.type !== "html_structure")
        throw Error(t.id + ": unsupported rule type");
      if (
        t.validation?.rules &&
        t.solution?.code &&
        !inspect(t.solution.code, t.validation.rules).passed
      )
        throw Error(t.id + ": solution fails HTML checks");
    }
    for (const example of p.examples || []) unique(example);
    for (const v of p.visualizations || []) {
      unique(v);
      const nodes = new Set(v.nodes.map((n) => n.id));
      if (
        nodes.size !== v.nodes.length ||
        v.edges?.some((e) => !nodes.has(e.from) || !nodes.has(e.to)) ||
        v.animationSteps?.some((s) => !nodes.has(s.highlight))
      )
        throw Error(v.id + ": invalid diagram reference");
    }
    const q = p.quiz;
    if (q && Object.keys(q).length) {
      if (
        !Array.isArray(q.questions) ||
        !q.questions.length ||
        (q.totalQuestions != null && q.totalQuestions !== q.questions.length) ||
        (q.passingPercentage != null &&
          !pct.safeParse(q.passingPercentage).success)
      )
        throw Error(p.id + ": invalid quiz length or passing percentage");
      for (let offset = 0; offset < q.questions.length; offset += 15) {
        const r = QuizSchema.safeParse({
          title: p.title,
          description: p.title,
          ...q,
          questions: q.questions.slice(offset, offset + 15),
        });
        if (!r.success)
          throw Error(
            p.id +
              " quiz: " +
              r.error.issues[0].path.join(".") +
              " " +
              r.error.issues[0].message,
          );
      }
      const keys = q.questions.map((x) => x.id);
      if (
        keys.some((k) => !id.safeParse(k).success) ||
        new Set(keys).size !== keys.length
      )
        throw Error(p.id + ": invalid question IDs");
    }
  }
  return list
    .filter((p) => p.first)
    .map(({ level, ch }) => ({
      v3: true,
      chapterName: ch.title,
      levelTitle: level.title,
      courseData: {
        topics: sorted(ch.lessons).map((l) => ({ topic: l.title })),
      },
    }));
}
export const passMark = (c, p) =>
  Math.max(
    p.quiz?.passingPercentage ?? c.settings?.passingPercentage ?? 70,
    c.completionCriteria?.minimumQuizScore ?? 0,
  );
export function ready(c, p, s) {
  return (
    (p.dependsOn || []).every((k) => s.done?.includes(k)) &&
    (p.practicalTasks || []).every((t) => s.tasks?.[t.id]?.passed) &&
    (c.settings?.enableQuizzes === false ||
      !p.quiz?.questions?.length ||
      (s.scores?.[p.id] ?? -1) >= passMark(c, p))
  );
}
export function advance(c, s, a) {
  const list = pages(c),
    p = list.find((x) => x.id === a.page);
  if (!p) throw Error("Unknown page");
  s.done ??= [];
  s.tasks ??= {};
  s.scores ??= {};
  if (a.action === "task") {
    const t = p.practicalTasks?.find((x) => x.id === a.task);
    if (!t || typeof a.code !== "string" || a.code.length > 12000)
      throw Error("Invalid submission");
    const prior = s.tasks[t.id];
    if (prior && t.completion?.allowRetry === false)
      throw Error("Retries disabled");
    const rules = t.validation?.rules;
    let passed = a.confirm === true,
      results = [];
    if (rules) {
      const r = inspect(a.code, rules);
      if (r.error) throw Error(r.error);
      results = r.results;
      passed =
        t.completion?.requireAllRules !== false
          ? r.passed
          : (results.filter(Boolean).length * 100) / results.length >=
            (t.validation.passingPercentage ?? 100);
    }
    s.tasks[t.id] = {
      passed: passed || !!prior?.passed,
      results,
      ...(t.completion?.saveAttempts === false
        ? {}
        : { code: a.code, attempts: (prior?.attempts || 0) + 1 }),
    };
  } else if (a.action === "quiz" && p.quiz?.questions?.length) {
    const qs = p.quiz.questions;
    if (!qs.every((q) => validSelection(q, a.answers?.[q.id])))
      throw Error("Answer every question");
    const score = Math.round(
      (100 * qs.filter((q) => correct(q, a.answers[q.id])).length) / qs.length,
    );
    s.scores[p.id] = Math.max(s.scores[p.id] ?? 0, score);
  } else if (a.action === "finish" && ready(c, p, s)) {
    if (!s.done.includes(p.id)) s.done.push(p.id);
  } else throw Error("Complete the required work first");
  const criteria = c.completionCriteria || {},
    lessons = list.filter((x) => x.kind === "Lesson"),
    tasks = list.flatMap((x) => x.practicalTasks || []);
  const meets = (items, test, n = 100) =>
    items.filter(test).length * 100 >= items.length * n;
  const done = (x) => s.done.includes(x.id);
  s.complete =
    meets(lessons, done, criteria.requiredLessonPercentage) &&
    meets(
      tasks,
      (t) => s.tasks[t.id]?.passed,
      criteria.requiredTaskPercentage,
    ) &&
    list.every(
      (x) =>
        (!x.quiz?.questions?.length ||
          c.settings?.enableQuizzes === false ||
          (s.scores[x.id] ?? -1) >= passMark(c, x)) &&
        (x.kind !== "Assessment" || done(x)),
    ) &&
    (!criteria.finalProjectRequired || done(c.finalProject));
  const indices = lessons
    .filter(
      (x) =>
        x.first &&
        (s.complete ||
          lessons.filter((l) => l.chapter === x.chapter).every(done)),
    )
    .map((x) => x.chapter);
  if (!s.complete && indices.length === lessons.filter((x) => x.first).length)
    indices.pop();
  return indices;
}
