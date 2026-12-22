"use client";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import {
  CheckCircle2,
  Circle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import WorkspaceNavbar from "../../../workspace/_components/WorkspaceNavbar";
import { Button } from "@/components/ui/button";
import {
  Section,
  Code,
  Details,
  Fields,
} from "../../_components/CourseSections";
import { Quiz, Exercise, Visual } from "../Practice";

const home = "/course/python",
  url = (id) => (id ? home + "/" + id : home);
async function request(body, signal) {
  const r = await fetch("/api/learn/python", {
    signal,
    cache: "no-store",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId: crypto.randomUUID(), ...body }),
        }
      : {}),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Could not load course");
  return data;
}
export default function Page() {
  const { unit } = useParams();
  return (
    <>
      <WorkspaceNavbar />
      <Reader key={unit?.join("/") || "home"} id={unit?.join("/")} />
    </>
  );
}
function Reader({ id }) {
  const router = useRouter(),
    [info, set] = useState(),
    [work, load] = useState(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    pending = useRef(false);
  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      const data = await request(null, ac.signal);
      if (id && data.state) {
        const open = await request(
          { version: data.course.version, page: id, action: "open" },
          ac.signal,
        );
        data.state = open.state;
        load(open);
      }
      set(data);
    })().catch((e) => {
      if (!ac.signal.aborted) warn(e.message);
    });
    return () => ac.abort();
  }, [id]);
  const version = info?.course.version;
  useEffect(() => {
    if (!work) return;
    let seconds = 0,
      lastInteraction = Date.now();
    const active = () => {
      lastInteraction = Date.now();
    };
    const signals = ["pointerdown", "focusin", "input", "scroll"];
    for (const signal of signals)
      document.addEventListener(signal, active, {
        passive: true,
        capture: true,
      });
    const timer = setInterval(() => {
      if (
        document.visibilityState === "visible" &&
        document.hasFocus() &&
        Date.now() - lastInteraction < 120000
      )
        seconds++;
      if (seconds >= 30) {
        request({ action: "active", page: id, version, seconds }).catch(
          () => {},
        );
        seconds = 0;
      }
    }, 1000);
    return () => {
      clearInterval(timer);
      for (const signal of signals)
        document.removeEventListener(signal, active, true);
    };
  }, [work, id, version]);
  async function send(action, fields = {}) {
    if (pending.current) return;
    pending.current = true;
    wait(true);
    warn("");
    try {
      const r = await request({ action, page: id, version, ...fields });
      if (r.state) set((prev) => ({ ...prev, state: r.state }));
      return r;
    } catch (e) {
      warn(e.message);
    } finally {
      pending.current = false;
      wait(false);
    }
  }
  if (!info)
    return (
      <div role="status" className="mx-auto max-w-xl p-10">
        {error ? (
          <>
            <p>{error}</p>
            <Link className="underline" href={home}>
              Course overview
            </Link>{" "}
            <Button onClick={() => location.reload()}>Retry</Button>
          </>
        ) : (
          "Loading Python course…"
        )}
      </div>
    );
  const { course: c, state, runner, analytics } = info,
    items = c.outline,
    p = work?.page;
  const done = new Set(
    state?.done
      .filter((d) => ["lesson", "project"].includes(d.kind))
      .map((d) => d.lesson_id),
  );
  const has = (item) =>
    state?.done.some((d) => d.lesson_id === id && d.item_id === item);
  const current = items.findIndex((x) => x.id === id);
  const title = (x) => items.find((l) => l.id === x)?.title;
  const resume =
    state?.last_lesson &&
    title(state.last_lesson) &&
    !done.has(state.last_lesson)
      ? state.last_lesson
      : items.find((x) => !done.has(x.id))?.id || items[0].id;
  const last = (item) => work.results.find((x) => x.item_id === item);
  const exercise = (t, project = false) => (
    <Exercise
      key={t.id}
      task={t}
      project={project}
      send={send}
      runner={runner}
      draft={work.drafts.find((x) => x.task_id === t.id)?.code}
      last={last(t.id)}
    />
  );
  const missing = p?.head.requires.filter((x) => !done.has(x)) || [];
  const nav = (
    <nav aria-label="Python chapters">
      {items.map((x, i) => (
        <div key={x.id}>
          {items[i - 1]?.group !== x.group && (
            <h3 className="mb-2 mt-5 text-xs font-semibold text-muted-foreground">
              {x.group}
            </h3>
          )}
          <Link
            aria-current={id === x.id ? "page" : undefined}
            className={
              "flex items-start gap-2 rounded-lg p-2 text-sm " +
              (x.id === id
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted")
            }
            href={url(x.id)}
            prefetch={false}
          >
            {done.has(x.id) ? (
              <CheckCircle2
                aria-label="Completed"
                className="size-4 shrink-0"
              />
            ) : (
              <Circle className="size-4 shrink-0" />
            )}
            {x.title}
          </Link>
        </div>
      ))}
    </nav>
  );
  return (
    <div className="min-h-screen bg-muted/30">
      <div className="mx-auto grid max-w-7xl items-start gap-6 p-4 sm:p-7 lg:grid-cols-[290px_minmax(0,1fr)]">
        <aside className="min-w-0 rounded-2xl border bg-card p-4 lg:sticky lg:top-20 lg:max-h-[84dvh] lg:overflow-auto">
          <Link href={home} className="flex items-center gap-2 font-semibold">
            <BookOpen /> Python overview
          </Link>
          <p className="mt-3 text-sm">
            {done.size} / {items.length} sections · {state?.xp || 0} XP
          </p>
          <progress
            aria-label="Course progress"
            className="w-full accent-teal-600"
            max={items.length}
            value={done.size}
          />
          <div className="hidden lg:block">{nav}</div>
          <details className="lg:hidden">
            <summary>Browse chapters</summary>
            {nav}
          </details>
        </aside>
        <main
          id="main-content"
          className="min-w-0 space-y-5 leading-7 [overflow-wrap:anywhere]"
        >
          <header className="space-y-4 rounded-2xl bg-slate-950 p-7 text-white">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-300">
              {p
                ? p.head.kind + " · " + p.head.minutes + " min"
                : c.category + " · " + c.startingLevel + " to " + c.endingLevel}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">
              {p?.head.title || c.title}
            </h1>
            <p>{p ? p.description || p.head.group : c.description}</p>
            {!state ? (
              <Button
                variant="secondary"
                disabled={busy}
                onClick={async () => {
                  const r = await send("enroll");
                  if (r) {
                    if (id) location.reload();
                    else router.push(url(resume));
                  }
                }}
              >
                Enroll to start
              </Button>
            ) : (
              !p && (
                <Button variant="secondary" asChild>
                  <Link href={url(resume)}>
                    {done.size === items.length
                      ? "Course complete · Review"
                      : "Resume learning"}
                    <ArrowRight />
                  </Link>
                </Button>
              )
            )}
          </header>
          {!p ? (
            <>
              {state && analytics.length > 0 && (
                <Section title="Learning insights · last 90 days">
                  <p>
                    Observed attempts, hints and focused time. Assessment
                    answers are grouped with the lesson for each concept.
                    Mastery is an estimated success rate after three attempts.
                    Review suggestions use repeated errors or an estimated rate
                    below 70%.
                  </p>
                  {analytics.map(({ facts: f, estimate: e }) => (
                    <div key={f.lesson_id} className="border-t pt-3">
                      <Link
                        className="font-semibold underline"
                        href={url(f.lesson_id)}
                      >
                        {title(f.lesson_id)}
                      </Link>
                      <p>
                        {f.correct}/{f.attempts} correct · {f.hints} hints ·{" "}
                        {f.seconds}s focused
                      </p>
                      <p>
                        Estimated mastery{" "}
                        {e.mastery == null ? "pending" : e.mastery + "%"}{" "}
                        {e.review &&
                          " · Revisit the lesson and retry its practice tasks"}{" "}
                        {f.recurring.join(", ")}
                      </p>
                    </div>
                  ))}
                </Section>
              )}
              <Fields
                data={c}
                omit={[
                  "title",
                  "id",
                  "slug",
                  "version",
                  "outline",
                  "description",
                  "category",
                  "startingLevel",
                  "endingLevel",
                ]}
              />
            </>
          ) : (
            <>
              {missing.length > 0 && (
                <Section title="Complete these prerequisites first">
                  {missing.map((x) => (
                    <Link key={x} className="block underline" href={url(x)}>
                      {title(x)}
                    </Link>
                  ))}
                </Section>
              )}
              {p.parent && (
                <details className="rounded-xl border p-4">
                  <summary>Level and chapter guide</summary>
                  <Details value={p.parent} />
                </details>
              )}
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
                <Section title="Python syntax">
                  <Code>{p.syntax.template}</Code>
                  <Details value={p.syntax.parts} />
                </Section>
              )}
              {p.examples?.map((x) => (
                <Section key={x.id} title={x.title}>
                  <p>{x.objective}</p>
                  <Code>{x.code}</Code>
                  {x.stdin && (
                    <>
                      Input<Code>{x.stdin}</Code>
                    </>
                  )}
                  Expected output<Code>{x.expectedOutput}</Code>
                  <Details value={x.lineExplanation} />
                  <p>{x.outputExplanation}</p>
                  <strong>Try it yourself</strong>
                  <p>{x.tryItYourself}</p>
                </Section>
              ))}
              {p.visualizations?.map((x) => (
                <Visual key={x.id} v={x} />
              ))}
              {p.commonMistakes?.map((x) => (
                <Section key={x.id} title={x.title}>
                  Common mistake<Code>{x.incorrectCode}</Code>
                  <p>{x.reason}</p>Correction<Code>{x.correctCode}</Code>
                  <p>{x.solution}</p>
                </Section>
              ))}
              <Fields
                data={{
                  bestPractices: p.bestPractices,
                  requirements: p.requirements,
                  architecture: p.architecture,
                  folderStructure: p.folderStructure,
                  implementationGuide: p.implementationGuide,
                  testingRequirements: p.testingRequirements,
                  acceptanceCriteria: p.acceptanceCriteria,
                  sampleWorkflow: p.sampleWorkflow,
                  rubric: p.rubric,
                  limitations: p.limitations,
                }}
              />
              {p.milestones.map((m) => (
                <Section key={m.id} title={m.title}>
                  {m.estimatedMinutes && <p>{m.estimatedMinutes} minutes</p>}
                  <Details value={m.instructions} />
                  <Details value={m.deliverables} />
                  <Button
                    disabled={has(m.id)}
                    onClick={() => send("milestone", { item: m.id })}
                  >
                    {has(m.id) ? "Milestone complete" : "Complete milestone"}
                  </Button>
                </Section>
              ))}
              {p.tasks.map((t) => exercise(t))}
              {p.head.kind === "project" && exercise({ ...p, id }, true)}
              <Fields
                data={{
                  independentChallenge: p.independentChallenge,
                  independentChallenges: p.independentChallenges,
                }}
              />
              {p.assessment && (
                <Quiz
                  quiz={p.assessment}
                  send={send}
                  last={last(p.assessment.id)}
                />
              )}
              <Fields data={{ recap: p.recap, nextLesson: p.nextLesson }} />
              <footer className="flex flex-wrap justify-between gap-3 pb-10">
                <Button asChild variant="outline">
                  <Link href={url(items[current - 1]?.id)}>
                    <ArrowLeft /> Previous
                  </Link>
                </Button>
                <Button
                  disabled={busy || done.has(id)}
                  onClick={() => send("finish")}
                >
                  {done.has(id) ? "Completed" : "Mark complete"}
                </Button>
                <Button variant="outline" asChild>
                  <Link href={url(items[current + 1]?.id)}>
                    {items[current + 1] ? "Next" : "Overview"}
                    <ArrowRight />
                  </Link>
                </Button>
              </footer>
            </>
          )}
          {(busy || error) && (
            <div
              role="status"
              className="fixed inset-x-4 bottom-5 z-50 mx-auto max-w-lg rounded-xl border bg-card p-4 shadow-xl"
            >
              {busy ? "Saving…" : error}{" "}
              {error && (
                <Button variant="ghost" onClick={() => warn("")}>
                  Dismiss
                </Button>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
