"use client";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Play,
  Pause,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuizRenderer } from "@/components/quiz/QuizRenderer";
import {
  advance,
  ready,
  pages,
  passMark,
  sorted,
} from "../../../lib/learning/v3.mjs";
import { inspect } from "../../../lib/html/check.mjs";
import StudioEditor from "./StudioEditor";
import { Preview } from "./HtmlLab";

import {Section,Code,Details,Fields} from "./CourseSections";
function Diagram({ v }) {
  const steps = sorted(v.animationSteps),
    [i, set] = useState(0),
    [playing, play] = useState(false),
    [node, pick] = useState(null);
  useEffect(() => {
    if (playing) {
      const timer = setTimeout(() => {
        if (i + 1 < steps.length) set(i + 1);
        else play(false);
      }, 1900);
      return () => clearTimeout(timer);
    }
  }, [playing, i, steps.length]);
  const active = node || steps[i]?.highlight || v.nodes[0]?.id;
  return (
    <Section title={v.title}>
      <p>{v.description}</p>
      <Details value={v.interactionInstructions} />
      <div
        className={
          "gap-3 rounded-xl bg-muted p-5 " +
          ({
            comparison: "grid sm:grid-cols-2",
            before_after: "grid sm:grid-cols-2",
            hierarchy: "flex flex-col items-center",
            timeline: "flex flex-col items-start border-l-4 border-primary",
            code_trace: "grid font-mono",
            anatomy: "flex flex-wrap font-mono",
            process: "flex flex-wrap items-center",
            flowchart: "flex flex-col items-center",
            interactive_demo: "grid sm:grid-cols-3",
          }[v.type] || "flex flex-wrap")
        }
      >
        {v.nodes.map((n, index) => (
          <button
            key={n.id}
            disabled={v.interactive === false}
            className={
              "rounded-xl border px-4 py-3 font-medium transition-all " +
              (active === n.id
                ? "scale-105 bg-primary text-primary-foreground"
                : "bg-card")
            }
            onClick={() => {
              play(false);
              pick(n.id);
            }}
          >
            {["process", "timeline", "code_trace"].includes(v.type) &&
              index + 1 + ". "}
            {n.label}
          </button>
        ))}
      </div>
      {v.edges?.map((e, j) => (
        <p
          key={j}
          className={
            active === e.from ? "font-semibold" : "text-muted-foreground"
          }
        >
          {v.nodes.find((n) => n.id === e.from)?.label} →{" "}
          {v.nodes.find((n) => n.id === e.to)?.label} {e.label}
        </p>
      ))}
      <p>{v.nodes.find((n) => n.id === active)?.description}</p>
      {!!steps.length && (
        <>
          <p>{!node && steps[i].explanation}</p>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => {
                pick(null);
                if (i === steps.length - 1) set(0);
                play(!playing);
              }}
            >
              {playing ? <Pause /> : <Play />} {playing ? "Pause" : "Play"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                pick(null);
                play(false);
                set((i + 1) % steps.length);
              }}
            >
              Step {i + 1} / {steps.length}
            </Button>
          </div>
        </>
      )}
    </Section>
  );
}
function Lab({ t, settings, save, result, example = false }) {
  const e = t.editor || {},
    start = e.starterCode || "",
    [code, edit] = useState(result?.code ?? start),
    [rev, reset] = useState(0);
  const rules = t.validation?.rules;
  return (
    <Section title={t.title}>
      {example ? (
        <>
          <Code>{start}</Code>
          <Details value={t.lineExplanation} />
          <Details value={t.tryItYourself} />
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {[
              t.difficulty,
              t.estimatedMinutes && t.estimatedMinutes + " min",
              t.xp && t.xp + " XP",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <strong>{t.objective}</strong>
          <p>{t.problemStatement}</p>
          <Details value={t.instructions} />
        </>
      )}
      {t.editor && settings.enableCodeEditor !== false && (
        <div className="overflow-hidden rounded-xl border">
          <div className="flex items-center justify-between bg-muted px-4 py-2 text-sm">
            {e.fileName || e.language}
            {e.allowReset !== false && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  edit(start);
                  reset(rev + 1);
                }}
              >
                Reset
              </Button>
            )}
          </div>
          <StudioEditor
            key={rev}
            initial={code}
            language={e.language}
            initialTheme={e.theme || "monokai"}
            onEdit={edit}
          />
          {e.language === "html" &&
            settings.enableLivePreview !== false &&
            e.livePreview !== false && <Preview analysis={inspect(code, [])} />}
        </div>
      )}
      {t.expectedOutput != null && (
        <div>
          <strong>Expected result </strong>
          <Details value={t.expectedOutput} />
        </div>
      )}
      {!example && (
        <>
          {rules ? (
            rules.map((r, i) => (
              <p className="text-sm" key={i}>
                {result?.results?.[i] ? "✓ " : result ? "✗ " : "○ "}
                {r.label}
              </p>
            ))
          ) : (
            <>
              <p>
                Self-check · Run your work in your own environment and compare
                the results before confirming.
              </p>
              <Details value={t.validation?.testCases || t.testCases} />
            </>
          )}
          {settings.enableHints !== false &&
            t.hints?.map((h, i) => (
              <details key={i}>
                <summary className="cursor-pointer font-medium">
                  Hint {h.level || i + 1}
                </summary>
                {h.text || h}
              </details>
            ))}
          {t.solution && (
            <details>
              <summary className="cursor-pointer font-medium">
                View solution
              </summary>
              <Code>{t.solution.code}</Code>
              <Details value={t.solution.explanation} />
            </details>
          )}
          <Button
            disabled={!!result && t.completion?.allowRetry === false}
            onClick={() =>
              save({ action: "task", task: t.id, code, confirm: !rules })
            }
          >
            {rules ? "Check my code" : "I verified my work"}
          </Button>
          {result && (
            <p role="status">
              {result.passed ? "Task passed" : "Review the checks above"}{" "}
              {result.attempts && " · Attempts " + result.attempts}
            </p>
          )}
        </>
      )}
    </Section>
  );
}
function Lesson({ p, settings }) {
  return (
    <>
      <Fields
        data={{
          learningObjectives: p.learningObjectives,
          definition: p.definition,
        }}
      />
      {p.explanation?.map((x, i) => (
        <Section title={x.title} key={i}>
          <Details value={x.content} />
        </Section>
      ))}
      <Fields
        data={{
          whyItMatters: p.whyItMatters,
          analogy: p.analogy,
          realWorldApplications: p.realWorldApplications,
        }}
      />
      {p.syntax && (
        <Section title="Syntax">
          <Code>{p.syntax.template}</Code>
          <Details value={p.syntax.parts} />
        </Section>
      )}
      {p.examples?.map((x) => (
        <Lab
          example
          key={x.id}
          t={{ ...x, editor: { language: x.language, starterCode: x.code } }}
          settings={settings}
        />
      ))}
      {settings.enableVisualizations !== false &&
        p.visualizations?.map((v) => <Diagram key={v.id} v={v} />)}
      {p.commonMistakes?.map((m, i) => (
        <Section title={m.title} key={i}>
          <p>Common mistake</p>
          <Code>{m.incorrectCode}</Code>
          <p>{m.reason}</p>
          <Code>{m.correctCode}</Code>
          <p>{m.solution}</p>
        </Section>
      ))}
      <Fields data={{ bestPractices: p.bestPractices }} />
    </>
  );
}
export default function ReaderV3({ course: c, initial }) {
  const list = pages(c),
    settings = c.settings || {},
    [s, update] = useState(initial || {}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [i, select] = useState(() => {
    const q = new URLSearchParams(location.search);
    if (q.has("page")) return list.findIndex((p) => p.id === q.get("page"));
    if (q.has("chapter"))
      return list.findIndex(
        (p) =>
          p.chapter === Number(q.get("chapter")) &&
          p.topic === Number(q.get("topic") || 0),
      );
    return initial?.done?.length
      ? list.findIndex((p) => !initial.done.includes(p.id))
      : -1;
  });
  const p = list[i],
    done = s.done || [],
    next = p?.nextLesson?.id
      ? list.findIndex((x) => x.id === p.nextLesson.id)
      : -1;
  function go(n) {
    if (busy) return;
    select(n);
    setError("");
    history.replaceState(
      null,
      "",
      location.pathname + "?page=" + (list[n]?.id || "overview"),
    );
    window.scrollTo(0, 0);
  }
  async function save(action) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const payload = { ...action, page: p.id, cid: c.id };
      if (settings.enableProgressTracking === false) {
        const copy = structuredClone(s);
        advance(c, copy, payload);
        update(copy);
      } else {
        const r = await fetch("/api/course-progress-v3", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await r.json();
        if (!r.ok) throw Error(data.error);
        update(data.state);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-h-screen bg-muted/30">
      <div className="mx-auto grid max-w-7xl items-start gap-6 p-4 sm:p-7 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-3 [overflow-wrap:anywhere] rounded-2xl border bg-card p-4 lg:sticky lg:top-20 lg:max-h-[85dvh] lg:overflow-y-auto">
          <button
            className="flex items-center gap-2 text-left font-semibold"
            onClick={() => go(-1)}
          >
            <BookOpen className="size-5 shrink-0" />
            {c.title}
          </button>
          <p className="text-xs text-muted-foreground">
            {s.complete ? "Course complete · " : ""}
            {done.length} of {list.length} complete ·{" "}
            {list
              .flatMap((x) => x.practicalTasks || [])
              .reduce(
                (total, t) => total + (s.tasks?.[t.id]?.passed ? t.xp || 0 : 0),
                0,
              )}{" "}
            XP {settings.enableProgressTracking === false && "· Session only"}
          </p>
          <progress
            className="h-2 w-full accent-primary"
            value={done.length}
            max={list.length}
          />
          <select
            className="w-full rounded-lg border bg-background p-2 lg:hidden"
            aria-label="Course navigation"
            value={i}
            onChange={(e) => go(Number(e.target.value))}
          >
            <option value={-1}>Overview</option>
            {list.map((x, j) => (
              <option key={j} value={j}>
                {x.title}
              </option>
            ))}
          </select>
          <nav className="hidden lg:block">
            {list.map((x, j) => (
              <div key={x.id}>
                {x.first && (
                  <p className="mb-2 mt-5 text-xs font-semibold text-muted-foreground">
                    {x.level.title} / {x.ch.title}
                  </p>
                )}
                <button
                  onClick={() => go(j)}
                  className={
                    "flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left text-sm " +
                    (j === i
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted")
                  }
                >
                  {done.includes(x.id) ? (
                    <CheckCircle2 className="size-4 shrink-0" />
                  ) : (
                    <Circle className="size-4 shrink-0" />
                  )}
                  {x.title}
                </button>
              </div>
            ))}
          </nav>
        </aside>
        <main
          key={i}
          className="min-w-0 space-y-5 leading-7 [overflow-wrap:anywhere]"
        >
          <header className="space-y-3 rounded-2xl bg-slate-950 p-7 text-white">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-300">
              {p?.kind || "Course guide"} {p?.difficulty}{" "}
              {p?.estimatedDurationMinutes &&
                " · " + p.estimatedDurationMinutes + " min"}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">
              {p?.title || c.title}
            </h1>
            <p>
              {p?.first
                ? [p.level.description, p.ch.description].join(" ")
                : !p
                  ? c.description
                  : p.description}
            </p>
          </header>
          {!p ? (
            <Fields
              data={c}
              omit={[
                "id",
                "slug",
                "title",
                "description",
                "levels",
                "settings",
                "miniProjects",
                "finalProject",
                "finalAssessment",
              ]}
            />
          ) : (
            <>
              {p.kind === "Lesson" ? (
                <Lesson p={p} settings={settings} />
              ) : (
                <Fields
                  data={p}
                  omit={[
                    "kind",
                    "order",
                    "title",
                    "id",
                    "description",
                    "practicalTasks",
                    "quiz",
                  ]}
                />
              )}
              {p.practicalTasks?.map((t) => (
                <Lab
                  key={t.id}
                  t={t}
                  settings={settings}
                  save={save}
                  result={s.tasks?.[t.id]}
                />
              ))}
              {settings.enableQuizzes !== false &&
                !!p.quiz?.questions?.length && (
                  <Section title={p.quiz.title || "Knowledge check"}>
                    <p>
                      {p.quiz.description} {p.quiz.estimatedTime}
                    </p>
                    <p>
                      Pass at {passMark(c, p)}% · Best score{" "}
                      {s.scores?.[p.id] ?? "—"}%
                    </p>
                    <QuizRenderer
                      questions={
                        settings.enableHints === false
                          ? p.quiz.questions.map((q) => ({
                              ...q,
                              hint: undefined,
                            }))
                          : p.quiz.questions
                      }
                      passingScore={passMark(c, p)}
                      onSubmit={(answers) => save({ action: "quiz", answers })}
                    />
                  </Section>
                )}
              <Fields data={{ recap: p.recap }} />
              {p.nextLesson && (
                <p>
                  Up next · {p.nextLesson.title} {p.nextLesson.introduction}
                </p>
              )}
              {!ready(c, p, s) && (
                <p>
                  Finish the required tasks, prerequisites and quizzes to mark
                  this section complete.
                </p>
              )}
            </>
          )}
          {error && (
            <p
              className="sticky bottom-2 rounded-xl bg-destructive p-3 text-white"
              role="alert"
            >
              {error}
            </p>
          )}
          <footer className="flex flex-wrap justify-between gap-3 pb-12">
            {p && (
              <Button variant="outline" onClick={() => go(i - 1)}>
                <ArrowLeft /> Back
              </Button>
            )}
            {p && !done.includes(p.id) ? (
              <Button
                disabled={busy || !ready(c, p, s)}
                onClick={() => save({ action: "finish" })}
              >
                {busy ? "Saving…" : "Mark complete"}
              </Button>
            ) : (
              <Button
                onClick={() =>
                  go(
                    i === list.length - 1
                      ? -1
                      : next > i &&
                          !list
                            .slice(i + 1, next)
                            .some((x) => x.kind === "Assessment")
                        ? next
                        : i + 1,
                  )
                }
              >
                {!p
                  ? "Start course"
                  : i === list.length - 1
                    ? "Course overview"
                    : "Continue"}
                <ArrowRight />
              </Button>
            )}
          </footer>
        </main>
      </div>
    </div>
  );
}
