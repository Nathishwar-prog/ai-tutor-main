"use client";
import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";

import Search from "./Search";
import Projects from "./Projects";
import Goals from "./Goals";
import Today from "./Today";
import Overview from "./Overview";
import Analytics from "./Analytics";
import Planner from "./Planner";
import Library from "./Library";
import Concepts from "./Concepts";
import Practice from "./Practice";
import Notebook from "./Notebook";
import Tutor from "./Tutor";
import Preferences from "./Preferences";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shell, root } from "./Navigation";

async function api(action, fields = {}, signal) {
  const r = await fetch("/api/garden", {
    signal,
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, ...fields }),
  });
  const json = await r.json();
  if (!r.ok) throw Error(json.error || "Please sign in again.");
  return json.data;
}

export default function Study({ section = "", id, results = false }) {
  const router = useRouter();
  const go = (path) => router.push(root + "/" + path);
  const [attempt, setAttempt] = useState();
  const [report, setReport] = useState();
  const [work, setWork] = useState([]);
  const [goals, setGoals] = useState();
  const [plan, setPlan] = useState();
  const [context, setContext] = useState();
  const [related, relate] = useState([]);
  const [sourceConcept, chooseConcept] = useState("");
  function openTutor(fields, mistake = false) {
    const { concept, version, source } = fields;
    go(
      "tutor?" +
        new URLSearchParams({
          concept,
          version,
          source,
          ...(mistake ? { question: fields.id } : {}),
        }),
    );
  }
  const controller = useRef(),
    [generating, generate] = useState(false);
  const [chat, setChat] = useState(),
    [messages, setMessages] = useState([]);
  function tutor(fields, mode, message) {
    const { source, concept, version } = fields;
    const target = { source, concept, version };
    run(
      mode ? "tutor" : "thread",
      mode
        ? {
            ...target,
            mode,
            consent,
            message,
            question: mode === "mistake" ? fields.id : undefined,
          }
        : target,
      (r) => {
        setChat(target);
        setMessages(r);
        requestAnimationFrame(() => document.getElementById("tutor")?.focus());
      },
    );
  }
  const [consent, allow] = useState(false),
    [idea, suggest] = useState(),
    [generated, ready] = useState();
  const [reference, setReference] = useState();
  const [history, setHistory] = useState(),
    [criteria, setCriteria] = useState({});
  function browse(fields) {
    run("history", fields, (h) => {
      setHistory(h);
      setCriteria(fields);
    });
  }
  function resultCard(q) {
    return (
      <article
        className="flex flex-col gap-3 rounded-xl border p-4 sm:p-5"
        key={q.id}
      >
        <div className="flex flex-wrap gap-2 items-center">
          <Link
            className="font-semibold hover:underline"
            href={root + "/concepts/" + q.concept}
          >
            {q.name}
          </Link>
          <span
            className={
              "rounded-full px-2.5 py-1 text-xs font-semibold " +
              (q.correct
                ? "bg-teal-100 text-teal-900"
                : "bg-rose-100 text-rose-900")
            }
          >
            {q.correct ? "Correct" : "Incorrect"}
          </span>
          {q.answered && (
            <time className="text-xs text-muted-foreground sm:ml-auto">
              {new Date(q.answered).toLocaleString(undefined, {
                timeZone: data.prefs.zone,
              })}
            </time>
          )}
        </div>
        <p id={"answer-" + q.id} className="font-medium">
          {q.prompt}
        </p>
        <p>
          Your answer · {q.options[q.choice]} · Confidence {q.confidence}/5
        </p>
        <p className="rounded-lg bg-teal-50 text-teal-950 p-3">
          Correct answer · {q.options[q.key]}
        </p>
        <p>{q.explanation}</p>
        {!q.correct && q.confidence >= 4 && (
          <strong className="block text-rose-800 dark:text-rose-200">
            Possible misconception · high confidence
          </strong>
        )}
        <details>
          <summary>
            Review source · {q.title} v{q.version}
          </summary>
          <blockquote className="whitespace-pre-wrap border-l-2 pl-3">
            {q.excerpt}
          </blockquote>
          <Button
            variant="ghost"
            onClick={() =>
              run("read", { id: q.source, version: q.version }, setReference)
            }
          >
            Read full version
          </Button>
          {reference?.id === q.source && reference?.version === q.version && (
            <p className="whitespace-pre-wrap">{reference.body}</p>
          )}
        </details>

        <p className="text-sm text-muted-foreground">
          Next review ·{" "}
          {data.concepts.find((c) => c.id === q.concept)?.state?.due}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {!q.correct && (
            <Button onClick={() => openTutor(q, true)}>
              Review with tutor
            </Button>
          )}
          {q.generated && <p>AI-generated · verify against the passage</p>}
          <Button
            variant="ghost"
            onClick={() =>
              run(
                "report",
                {
                  question: q.id,
                  session: q.session,
                  reason: "Review accuracy or clarity",
                },
                null,
                "Report saved",
              )
            }
          >
            Report question
          </Button>
          <Button
            variant="outline"
            disabled={
              !data.concepts.some(
                (c) => c.id === q.concept && c.linked && c.confirmed,
              )
            }
            onClick={() => start([q.concept])}
          >
            Practice again
          </Button>
        </div>
      </article>
    );
  }
  const [quiz, showQuiz] = useState(),
    [feedback, showFeedback] = useState(false);

  function runAfterGeneration(job) {
    go("quizzes?job=" + job.id);
  }
  function display(q) {
    go("quizzes/" + q.id + (q.current ? "" : "/results"));
  }
  function start(concepts, mode = "mixed") {
    if (!concepts.length || concepts.length > 10) {
      warn("Select between one and ten linked concepts.");
      retry.current = null;
      return;
    }
    run("start", { concepts, mode, session: crypto.randomUUID() }, display);
  }
  const [detail, inspect] = useState();
  const [note, open] = useState(),
    [rows, list] = useState(),
    [filter, change] = useState({ search: "", archived: false, offset: 0 });
  function search(next) {
    run("library", next, (r) => {
      list(r);
      change(next);
    });
  }

  function read(id) {
    go("knowledge/" + id + (sourceConcept ? "?concept=" + sourceConcept : ""));
  }
  const [data, setData] = useState(),
    [error, warn] = useState(""),
    [notice, notify] = useState(""),
    [busy, setBusy] = useState(false),
    pending = useRef(false),
    retry = useRef();
  async function run(action = "home", fields = {}, after, message = "") {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    warn("");
    notify("");
    retry.current = () => run(action, fields, after, message);
    try {
      controller.current = new AbortController();
      generate(
        action === "pdf"
          ? "pdf"
          : ["generate", "tutor", "recallFeedback"].includes(action),
      );
      const result = await api(action, fields, controller.current.signal);

      if (action === "home" && !data) {
        const params = new URLSearchParams(location.search);
        const initial = params.get("note");
        if (!section) {
          const legacy = {
            planner: "revision",
            practice: "quizzes",
            library: "knowledge",
            preferences: "settings",
            mistakes: "mistakes",
            concepts: "concepts",
          };
          if (initial) read(initial);
          else if (params.get("lesson")) go("knowledge?" + params);
          else if (legacy[location.hash.slice(1)])
            go(legacy[location.hash.slice(1)]);
        }
        if (section === "knowledge") {
          chooseConcept(params.get("concept") || "");
          if (id === "new") open({});
          else if (id) {
            const note = await api("read", { id });
            open(note);
            relate(note.related);
          } else if (params.has("lesson")) {
            const lesson = await api("lesson", {
              lesson: params.get("lesson"),
            });
            router.replace(root + "/knowledge/" + lesson.id);
          }
        }
        if (section === "concepts" && id) {
          const [c, h] = await Promise.all([
            api("detail", { id }),
            api("history", { concept: id, all: true }),
          ]);
          inspect(c);
          setHistory(h);
        }
        if (section === "mistakes") {
          const concept = params.get("concept") || undefined,
            all = params.has("all");
          const query = { concept, all, offset: 0 };
          setCriteria(query);
          setHistory(await api("history", query));
        }
        if (section === "quizzes" && !id && params.has("recall"))
          setAttempt(await api("recallRead", { id: params.get("recall") }));
        if (section === "quizzes" && !id && params.has("job"))
          ready(
            result.jobs.find(
              (j) => j.id === params.get("job") && j.status === "ready",
            ),
          );
        if (section === "quizzes" && id) {
          const q = await api("resume", { session: id });
          if (results === !!q.current)
            router.replace(
              root + "/quizzes/" + id + (q.current ? "" : "/results"),
            );
          showQuiz(q);
        }
        if (section === "tutor" && params.get("concept")) {
          const target = {
            concept: params.get("concept"),
            source: params.get("source"),
            version: Number(params.get("version")),
          };
          const c = await api("detail", { id: target.concept });
          const link = c.links.find(
            (x) => x.source === target.source && x.version === target.version,
          );
          if (!link) throw Error("This passage is not linked to that concept.");
          const turns = await api("thread", target);
          setContext({ ...link, id: params.get("question") || undefined });
          setChat(target);
          setMessages(turns);
        }
      }
      if (section === "progress")
        setReport(
          action === "weekly"
            ? result
            : await api("weekly", { weeksAgo: report?.weeksAgo }),
        );
      if (section === "projects") {
        const concept = new URLSearchParams(location.search).get("concept");
        if (concept) setWork(await api("projects", { concept }));
      }
      if (section === "goals") setGoals(await api("targets"));
      if (section === "today") {
        const daily = action === "today" ? result : await api("today");
        setPlan(daily);
      }
      if (action === "home") setData(result);
      else if (
        !data ||
        ![
          "generate",
          "tutor",
          "thread",
          "history",
          "detail",
          "read",
          "library",
          "resume",
        ].includes(action)
      ) {
        retry.current = () => run("home", {}, () => after?.(result), message);
        setData(await api("home", { days: data?.stats.days }));
      }
      after?.(result);
      notify(message);
    } catch (e) {
      warn(
        e.name === "AbortError"
          ? "Cancelled. Your saved work is unchanged."
          : e.message,
      );
      requestAnimationFrame(() =>
        document
          .querySelector("[role=alert]")
          ?.scrollIntoView({ block: "center" }),
      );
    } finally {
      generate(false);
      setBusy(false);
      pending.current = false;
    }
  }

  useEffect(() => {
    run();
  }, []);
  const selected = data?.concepts.find((c) => c.id === id);
  const libraryLink = (
    <Link
      className="text-primary underline"
      href={
        root +
        "/knowledge" +
        (section === "concepts" && id ? "?concept=" + id : "")
      }
    >
      Open library
    </Link>
  );

  return (
    <Shell section={section} id={id} results={results}>
      <div
        aria-live="polite"
        className="sticky top-2 z-20 w-fit bg-background rounded-lg text-sm font-medium empty:hidden px-3 py-2 shadow-sm"
      >
        {busy
          ? generating === "pdf"
            ? "Extracting PDF pages…"
            : "Loading…"
          : notice}
      </div>
      {generating && (
        <Button
          className="fixed bottom-6 right-6 z-30"
          onClick={() => controller.current?.abort()}
        >
          {generating === "pdf" ? "Cancel extraction" : "Cancel AI request"}
        </Button>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-rose-300 p-4">
          {error}{" "}
          {retry.current && (
            <Button variant="outline" onClick={() => retry.current()}>
              Retry
            </Button>
          )}
        </div>
      )}
      {data && (
        <fieldset
          disabled={busy}
          className="space-y-6 min-w-0 [&_select]:max-w-full [&_select]:min-w-0 [&_summary]:cursor-pointer [&_summary]:py-1 [&_button]:max-w-full [&_button]:whitespace-normal [&_button]:h-auto [&_button]:min-h-10 [&_[id]]:scroll-mt-24"
        >
          {data.demo && (
            <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              Synthetic demo · practice records and example conversations
            </p>
          )}
          {["knowledge", "concepts", "tutor"].includes(section) &&
            ((id && id !== "new") || chat) && (
              <aside className="text-sm border rounded-xl p-4 bg-muted/40">
                {" "}
                {data.ai ? (
                  <label>
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => {
                        allow(e.target.checked);
                        warn("");
                      }}
                    />{" "}
                    Enable Gemini on this page. AI requests share up to 6,000
                    saved characters or the linked passage and concept. Tutoring
                    includes your messages and selected mistake. Check responses
                    against your source. Limit 20 requests per 24 hours.
                  </label>
                ) : (
                  <p>AI unavailable · manual study is ready.</p>
                )}
              </aside>
            )}
          {section === "search" && <Search {...{ data, run }} />}
          {section === "projects" && <Projects {...{ data, work, run, go }} />}
          {section === "goals" && goals && <Goals {...{ goals, data, run }} />}
          {section === "today" && plan && <Today {...{ plan, run, go }} />}
          {section === "" && <Overview {...{ data, go }} />}
          {section === "progress" && <Analytics {...{ data, run, report }} />}
          {section === "revision" && <Planner {...{ data, display, run }} />}
          {section === "knowledge" && (
            <Library
              {...{
                id,
                data,
                router,
                go,
                relate,
                related,
                sourceConcept,
                consent,
                idea,
                suggest,
                note,
                open,
                rows,
                list,
                filter,
                search,
                read,
                run,
              }}
            />
          )}
          {section === "concepts" && (
            <Concepts
              {...{
                data,
                id,
                go,
                openTutor,
                consent,
                history,
                resultCard,
                runAfterGeneration,
                start,
                detail,
                inspect,
                read,
                run,
                selected,
                libraryLink,
              }}
            />
          )}
          {section === "quizzes" && (
            <Practice
              attempt={attempt}
              setAttempt={setAttempt}
              {...{
                router,
                data,
                go,
                generated,
                ready,
                resultCard,
                quiz,
                showQuiz,
                feedback,
                showFeedback,
                display,
                start,
                run,
                libraryLink,
              }}
            />
          )}
          {section === "mistakes" && (
            <Notebook {...{ data, history, criteria, browse, resultCard }} />
          )}
          {section === "tutor" && (
            <Tutor
              {...{
                data,
                chat,
                context,
                messages,
                tutor,
                consent,
                start,
                libraryLink,
              }}
            />
          )}
          {section === "settings" && <Preferences {...{ data, run }} />}
        </fieldset>
      )}
    </Shell>
  );
}
