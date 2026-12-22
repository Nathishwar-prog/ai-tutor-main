"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  CodeXml,
  FileCode2,
  Monitor,
  MountainSnow,
  Play,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { onChapterComplete } from "@/lib/dashboardEvents";
import { inspect } from "../../../lib/html/check.mjs";
import StudioEditor from "./StudioEditor";
import styles from "./studio.module.css";

// Rebuild from a closed vocabulary. Never spread learner attributes into React.
const allowed = new Set(
  "h1 h2 h3 h4 p em strong ul ol li figure figcaption header nav main section article aside footer table caption thead tbody tr th td fieldset legend details summary time br hr span div small code pre blockquote".split(
    " ",
  ),
);
function render(node, key, line) {
  if (typeof node === "string") return node;
  const { tag, children, attributes: a } = node;
  const inside = children.map((child, i) => render(child, i, line));
  const props = {
    key,
    className:
      line && (node.line === line || node.end === line)
        ? styles.active
        : undefined,
  };
  switch (tag) {
    case "a":
      return (
        <span
          key={key}
          className={"text-blue-700 underline " + (props.className ?? "")}
        >
          {inside}
        </span>
      );
    case "img":
      return (
        <div
          key={key}
          className={
            "rounded-lg bg-teal-100 p-4 text-center " + (props.className ?? "")
          }
        >
          <MountainSnow className="mx-auto size-12 text-teal-800" />
          {a.alt}
        </div>
      );
    case "input":
      return (
        <input
          key={key}
          disabled
          placeholder={a.placeholder || a.type || "Text"}
        />
      );
    case "button":
      return (
        <button type="button" key={key} disabled>
          {inside}
        </button>
      );
    case "textarea":
    case "select":
      return (
        <div key={key} className="rounded border border-slate-400 px-2">
          {inside}
        </div>
      );
    case "option":
      return (
        <span key={key} className="mr-3">
          {inside}
        </span>
      );
    case "details":
      return (
        <details key={key} open={Object.hasOwn(a, "open")}>
          {inside}
        </details>
      );
    case "hr":
    case "br":
      return React.createElement(tag, props);
    case "main":
    case "header":
    case "nav":
    case "footer":
    case "aside":
    case "form":
    case "label":
      return (
        <div key={key} className={props.className}>
          {inside}
        </div>
      );
    default:
      return allowed.has(tag) ? React.createElement(tag, props, inside) : null;
  }
}

export function Preview({ analysis, line }) {
  const html = analysis.tree?.children.find((n) => n.tag === "html");
  const body = html?.children.find((n) => n.tag === "body");
  const title = html?.children
    .find((n) => n.tag === "head")
    ?.children.find((n) => n.tag === "title")
    ?.children.join("");
  return (
    <div className="min-w-0 bg-white text-slate-900">
      <div className="flex h-11 items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 text-xs font-medium text-slate-600">
        <Monitor className="size-4 shrink-0" />
        <span className="truncate">{title || "Browser preview"}</span>
      </div>
      <div className={styles.preview}>
        {analysis.error ? (
          <p className="text-amber-900">{analysis.error}</p>
        ) : (
          body?.children.map((node, i) => render(node, i, line))
        )}
      </div>
    </div>
  );
}

function Example({ lab }) {
  const [step, setStep] = useState(0);
  const source = useRef(null);
  useEffect(() => {
    const active = source.current?.children[step];
    const panel = source.current?.parentElement;
    if (active && panel)
      panel.scrollTop =
        active.offsetTop - source.current.offsetTop - panel.clientHeight / 2;
  }, [step]);
  const lines = lab.example.split("\n");
  const analysis = useMemo(() => inspect(lab.example, lab.rules), [lab]);
  return (
    <div className="grid min-w-0 overflow-hidden rounded-2xl border bg-[#102526] shadow-sm xl:grid-cols-2">
      <div className="min-w-0 text-white">
        <div className="flex h-11 items-center justify-between gap-2 border-b border-white/10 px-4 text-xs">
          <span className="flex items-center gap-2">
            <FileCode2 className="size-4 text-teal-300" />
            index.html
          </span>
          {lines.length > 1 && (
            <button
              type="button"
              className="flex items-center gap-1 text-emerald-200"
              onClick={() => setStep((step + 1) % lines.length)}
            >
              <Play className="size-3" />
              Next line · {step + 1}/{lines.length}
            </button>
          )}
        </div>
        <pre
          className="m-0 max-h-80 overflow-auto rounded-none border-none bg-transparent px-0 py-4 font-mono text-[13px] leading-6"
          tabIndex={0}
          aria-label="Example HTML"
        >
          <code
            ref={source}
            className="block bg-transparent p-0 text-[13px] text-slate-100"
          >
            {lines.map((line, i) => (
              <span
                key={i}
                onClick={() => setStep(i)}
                className={
                  "block cursor-pointer whitespace-pre-wrap break-words px-4 transition-colors " +
                  (step === i
                    ? "bg-teal-400/15 shadow-[inset_3px_0_#5eead4]"
                    : "")
                }
              >
                {line
                  .split(/("[^"]*"|<\/?[!a-z0-9]+|>|[\w-]+(?==))/gi)
                  .map((part, j) => (
                    <span
                      key={j}
                      className={
                        part.startsWith('"')
                          ? "text-orange-200"
                          : part.startsWith("<") || part === ">"
                            ? "text-teal-200"
                            : j % 2
                              ? "text-sky-300"
                              : ""
                      }
                    >
                      {part}
                    </span>
                  ))}
              </span>
            ))}
          </code>
        </pre>
      </div>
      <Preview analysis={analysis} line={step + 1} />
      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-4 py-3 text-xs text-slate-100 xl:col-span-2">
        <span className="mr-1 text-teal-200">Explore the tags</span>
        {Array.from(new Set(lab.example.match(/<[a-z][a-z0-9]*/gi))).map(
          (tag, i) => {
            const matches = lines
              .map((line, n) =>
                line.match(/<[a-z][a-z0-9]*/gi)?.includes(tag) ? n : -1,
              )
              .filter((n) => n >= 0);
            const selected = matches.includes(step);
            return (
              <button
                type="button"
                className={styles.tag}
                key={tag}
                style={{ animationDelay: i * 45 + "ms" }}
                aria-pressed={selected}
                onClick={() =>
                  setStep(matches.find((n) => n > step) ?? matches[0])
                }
              >
                {tag + ">"}
              </button>
            );
          },
        )}
      </div>
    </div>
  );
}

export default function HtmlLab({
  chapter,
  index,
  total,
  complete,
  select,
  onProgress,
}) {
  const { lab } = chapter;
  const [initial, setInitial] = useState(null);
  const [revision, setRevision] = useState(0);
  const [code, setCode] = useState(lab.starter);
  const [preview, setPreview] = useState(lab.starter);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const latest = useRef(code);
  const edit = useCallback((value) => {
    latest.current = value;
    setCode(value);
    setMessage("");
  }, []);
  useEffect(() => {
    const timeout = setTimeout(() => setPreview(code), 250);
    return () => clearTimeout(timeout);
  }, [code]);
  const analysis = useMemo(() => inspect(preview, lab.rules), [preview, lab]);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/html-lab?chapter=" + index, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((result) => {
        if (controller.signal.aborted) return;
        if (!result.success) throw Error();
        const value = result.data.code ?? lab.starter;
        edit(value);
        setInitial(value);
        if (result.data.code) setMessage("Restored your last checked attempt.");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setInitial(lab.starter);
          setMessage("Could not restore saved work. Reload to retry.");
        }
      });
    if (new URLSearchParams(location.search).get("topic") === "1")
      document.querySelector('[data-topic="1"]')?.scrollIntoView();
    return () => controller.abort();
  }, [index, lab, edit]);

  async function check() {
    setBusy(true);
    try {
      const res = await fetch("/api/html-lab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapter: index, code }),
      });
      const result = await res.json();
      if (!result.success) throw Error(result.error || "Try again.");
      onProgress(result.data.completedChapters);
      if (result.data.passed) onChapterComplete();
      setMessage(
        latest.current !== code
          ? "Earlier version saved. Check again to save your edits."
          : result.data.passed
            ? "Passed! Your completion is saved."
            : "Attempt saved. Review the unchecked items and try again.",
      );
    } catch (e) {
      setMessage("Not saved. " + e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article
      className={
        styles.lesson +
        " mx-auto max-w-6xl space-y-7 px-4 py-7 sm:px-8 sm:py-10"
      }
    >
      <div data-topic="0" className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">
            {chapter.stage}
          </span>
          Lesson {index + 1} of {total}
          {complete && (
            <span className="flex items-center gap-1 text-primary">
              <CheckCircle2 className="size-4" />
              Completed
            </span>
          )}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {chapter.chapterName}
        </h1>
        <h2 className="pt-2 text-lg font-semibold">{lab.topic}</h2>
        <p className="max-w-3xl leading-7 text-muted-foreground">
          {lab.concept || lab.explanation}
        </p>
        {lab.context && (
          <p className="max-w-3xl leading-7 text-muted-foreground">
            {lab.context}
          </p>
        )}
      </div>
      {!!lab.links.length && (
        <div className="grid gap-3 md:grid-cols-2">
          {lab.links.map(([title, text, url]) => (
            <div key={title} className="rounded-2xl border bg-card p-5">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-semibold text-primary hover:underline"
              >
                {title}
                <ArrowUpRight className="size-4 shrink-0" />
              </a>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {text}
              </p>
            </div>
          ))}
        </div>
      )}
      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Worked example</h2>
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <FileCode2 className="size-4 text-primary" />
          Source file <ArrowRight className="size-4 text-muted-foreground" />{" "}
          Browser <ArrowRight className="size-4 text-muted-foreground" />{" "}
          Visible page
        </div>
        <Example lab={lab} />
      </div>
      {lab.steps && (
        <section className="space-y-5">
          <h2 className="text-xl font-semibold">How it works</h2>
          <ol className="max-w-4xl space-y-5">
            {lab.steps.map(([title, body], i) => (
              <li key={title} className="flex items-start gap-3 sm:gap-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold leading-8">{title}</h3>
                  <p className="mt-1 leading-7 text-muted-foreground">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <details className="max-w-3xl">
            <summary className="cursor-pointer font-medium text-primary">
              Quick recap
            </summary>
            <p className="mt-2 leading-7 text-muted-foreground">
              {lab.explanation}
            </p>
          </details>
          <aside className="rounded-xl border-l-4 border-teal-600 bg-teal-500/10 px-5 py-4 text-sm leading-6">
            <strong className="block mb-1">Things to watch for</strong>
            {lab.tip}
          </aside>
        </section>
      )}
      <section
        data-topic="1"
        className="scroll-mt-5 space-y-4 rounded-3xl border bg-card p-3 sm:p-6"
      >
        <div className="flex items-center gap-3">
          <CodeXml className="size-10 shrink-0 rounded-xl bg-primary/10 p-2 text-primary" />
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Practice lab
            </p>
            <h2 className="text-xl font-semibold">{lab.task}</h2>
          </div>
        </div>
        {lab.challenge && (
          <p className="max-w-3xl leading-7 text-muted-foreground">
            {lab.challenge}
          </p>
        )}
        <ul className="space-y-2 text-sm">
          {lab.rules.map(({ label }, i) => {
            const ok = analysis.results?.[i];
            const Icon = ok ? CheckCircle2 : Circle;
            return (
              <li key={i} className="flex items-start gap-2">
                <Icon
                  className={
                    "mt-0.5 size-4 shrink-0 " +
                    (ok ? "text-primary" : "text-muted-foreground")
                  }
                />
                <span className="sr-only">{ok ? "Met" : "Pending"}</span>
                {label}
              </li>
            );
          })}
        </ul>
        <div className="grid overflow-hidden rounded-2xl border xl:grid-cols-2">
          <div className="min-w-0 bg-[#1e1e1e]">
            <div className="flex h-11 items-center justify-between bg-[#282828] px-4 text-xs text-white">
              index.html · Monaco
              <button
                type="button"
                disabled={busy || initial === null}
                onClick={() => {
                  setRevision((v) => v + 1);
                  setInitial(lab.starter);
                  edit(lab.starter);
                }}
                className="flex h-9 items-center gap-1"
              >
                <RotateCcw className="size-3" />
                Reset
              </button>
            </div>
            {initial !== null ? (
              <StudioEditor key={revision} initial={initial} onEdit={edit} />
            ) : (
              <p className="h-80 p-4 text-white">Restoring your code…</p>
            )}
          </div>
          <Preview analysis={analysis} />
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          Preview uses sample images and disables navigation and submissions.
          Press Ctrl+M in Monaco to let Tab leave the editor. Check your work to
          save it.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={busy || initial === null} onClick={check}>
            <Play />
            {busy ? "Checking…" : "Check & save"}
          </Button>
          <p role="status" className="text-sm">
            {message}
          </p>
        </div>
      </section>
      <div className="flex flex-wrap justify-between gap-3">
        <Button variant="outline" asChild>
          <Link href="/course/html-studio/roadmap">Roadmap</Link>
        </Button>
        {index + 1 < total && (
          <Button onClick={() => select(index + 1)}>
            Next lesson <ArrowRight />
          </Button>
        )}
      </div>
    </article>
  );
}
