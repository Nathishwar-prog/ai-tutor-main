"use client";
import { useState, useRef } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
} from "lucide-react";
import { Button } from "../ui/button";
import { Progress } from "../ui/progress";
import { ConfidenceCapture } from "../ConfidenceCapture";
import { onQuizComplete } from "../../lib/dashboardEvents";
import {
  correct,
  validSelection,
  formats,
  letters,
} from "../../../lib/studio/quiz.mjs";
import Markdown from "react-markdown";
import { toast } from "sonner";

function Prompt({ q }) {
  return (
    <div className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
      <div className="text-lg font-semibold leading-7 tracking-tight [&_pre]:mt-3 [&_pre]:text-sm [&_pre_code]:bg-transparent [&_pre_code]:text-white">
        <Markdown skipHtml disallowedElements={["img", "a"]} unwrapDisallowed>
          {q.question}
        </Markdown>
      </div>
      {q.code && (
        <pre
          tabIndex={0}
          aria-label="Question code"
          className="max-h-80 overflow-auto rounded-xl bg-slate-950 p-4 text-sm font-normal leading-6 text-teal-100"
        >
          {q.code.split("\n").map((line, i) => (
            <span key={i} className="block">
              <span className="mr-4 inline-block w-5 select-none text-right text-slate-400">
                {i + 1}
              </span>
              {line}
            </span>
          ))}
        </pre>
      )}
    </div>
  );
}

export function QuizRenderer({
  questions = [],
  quizId,
  onConfidenceSubmit,
  onOutcomeSubmit,
  onSubmit,
  onRetake,
  passingScore = 70,
}) {
  const [index, jump] = useState(0),
    [answers, setAnswers] = useState({}),
    [result, setResult] = useState(null),
    [confidence, setConfidence] = useState(false);
  const started = useRef(Date.now()),
    attempt = useRef(1),
    top = useRef();
  const q = questions[index];
  if (!q || !q.correctAnswers)
    return <p role="alert">This quiz needs an updated answer key.</p>;
  const selected = answers[q.id] || [],
    many = q.type === "multiple";
  const answered = questions.filter((item) =>
    validSelection(item, answers[item.id]),
  ).length;
  function navigate(i) {
    jump(i);
    requestAnimationFrame(() => {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "nearest" });
    });
  }
  function choose(letter) {
    const next = many
      ? selected.includes(letter)
        ? selected.filter((x) => x !== letter)
        : [...selected, letter]
      : [letter];
    setAnswers({ ...answers, [q.id]: next });
  }
  function finish() {
    if (answered !== questions.length || result) return;
    const score = questions.filter((item) =>
      correct(item, answers[item.id]),
    ).length;
    const percentage = Math.round((100 * score) / questions.length);
    setResult({ score, percentage });
    navigate(0);
    if (quizId) {
      fetch("/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          actionType: "quiz_complete",
          entityId: quizId,
          answers,
        }),
      })
        .then((r) => {
          if (!r.ok) throw Error();
          onQuizComplete();
        })
        .catch(() =>
          toast.error("Your score is shown, but progress could not be saved."),
        );
      onOutcomeSubmit?.({
        sourceType: "LMS_QUIZ",
        externalRefId: quizId,
        outcomeType: percentage >= passingScore ? "PASSED" : "FAILED",
        attempts: attempt.current,
      });
      if (onConfidenceSubmit) setConfidence(true);
    }
    onSubmit?.(answers);
  }
  const optionText = (item, values) =>
    values.map((k) => k + ". " + item.options[letters.indexOf(k)]).join(" · ");
  return (
    <section
      tabIndex={-1}
      ref={top}
      aria-label="Quiz attempt"
      className="min-w-0 space-y-5 rounded-2xl border bg-card p-4 shadow-sm outline-none sm:p-7"
    >
      {result ? (
        <>
          <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-primary/10 p-5">
            <Trophy className="size-8 text-primary" />
            <div className="flex-1">
              <h2 className="text-2xl font-bold">{result.percentage}%</h2>
              <p className="text-sm">
                {result.score} of {questions.length} correct
              </p>
            </div>
            <Button
              onClick={() => {
                attempt.current++;
                started.current = Date.now();
                setResult(null);
                setAnswers({});
                navigate(0);
                onRetake?.();
              }}
            >
              <RotateCcw />
              Try again
            </Button>
          </div>
          <h2 className="text-lg font-semibold">Answer review</h2>
          {questions.map((item, i) => {
            const ok = correct(item, answers[item.id]);
            return (
              <article
                key={item.id}
                className="space-y-3 border-t pt-5 text-sm [overflow-wrap:anywhere]"
              >
                <div
                  className={
                    "flex items-center gap-2 font-semibold " +
                    (ok ? "text-primary" : "text-destructive")
                  }
                >
                  {ok ? (
                    <CheckCircle2 className="size-4" />
                  ) : (
                    <XCircle className="size-4" />
                  )}
                  Question {i + 1} · {ok ? "Correct" : "Review"}
                </div>
                <Prompt q={item} />
                <div className="space-y-2 rounded-xl bg-muted/60 p-4">
                  <p className="whitespace-pre-wrap">
                    <strong>Your answer </strong>
                    {optionText(item, answers[item.id])}
                  </p>
                  {!ok && (
                    <p className="whitespace-pre-wrap">
                      <strong>Correct answer </strong>
                      {optionText(item, item.correctAnswers)}
                    </p>
                  )}
                </div>
                <div className="leading-6 text-muted-foreground [&_pre]:overflow-auto [&_pre_code]:text-white">
                  <Markdown
                    skipHtml
                    disallowedElements={["img", "a"]}
                    unwrapDisallowed
                  >
                    {item.explanation}
                  </Markdown>
                </div>
              </article>
            );
          })}
          {onConfidenceSubmit && (
            <ConfidenceCapture
              open={confidence}
              onOpenChange={setConfidence}
              onSubmit={onConfidenceSubmit}
              sourceType="LMS_QUIZ"
              externalRefId={quizId}
              timeSpentSeconds={Math.floor(
                (Date.now() - started.current) / 1000,
              )}
              quizScore={result.percentage}
              title="How confident do you feel about this quiz?"
            />
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap justify-between gap-2 text-sm font-medium">
            <span>
              Question {index + 1} of {questions.length}
            </span>
            <span className="text-muted-foreground">{answered} answered</span>
          </div>
          <Progress
            aria-label="Questions answered"
            className="h-2"
            value={(answered / questions.length) * 100}
          />
          <div className="flex flex-wrap gap-2">
            {questions.map((item, i) => (
              <button
                key={item.id}
                onClick={() => navigate(i)}
                aria-label={
                  "Question " +
                  (i + 1) +
                  (answers[item.id]?.length ? ", answered" : "")
                }
                aria-current={index === i ? "step" : undefined}
                className={
                  "size-9 rounded-lg border text-sm font-medium " +
                  (index === i
                    ? "bg-primary text-primary-foreground"
                    : answers[item.id]?.length
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted")
                }
              >
                {i + 1}
              </button>
            ))}
          </div>
          <div key={q.id} className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {formats[q.type]}
            </p>
            <Prompt q={q} />
            <fieldset className="min-w-0 space-y-2">
              <legend className="mb-2 text-sm text-muted-foreground">
                {many
                  ? "Select all that apply. You need the exact set to score."
                  : "Choose one answer."}
              </legend>
              {q.options.map((value, i) => {
                const letter = letters[i],
                  active = selected.includes(letter);
                return (
                  <label
                    key={letter}
                    className={
                      "flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary hover:border-primary/60 " +
                      (active ? "border-primary bg-primary/5" : "bg-background")
                    }
                  >
                    <input
                      type={many ? "checkbox" : "radio"}
                      name={q.id}
                      className="sr-only"
                      checked={active}
                      onChange={() => choose(letter)}
                    />
                    <span
                      className={
                        "grid size-8 shrink-0 place-items-center border text-sm font-semibold " +
                        (many ? "rounded-lg " : "rounded-full ") +
                        (active
                          ? "bg-primary text-primary-foreground"
                          : "bg-card")
                      }
                    >
                      {letter}
                    </span>
                    <span className="min-w-0 flex-1 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">
                      {value}
                    </span>
                    {active && (
                      <Check className="size-4 shrink-0 text-primary" />
                    )}
                  </label>
                );
              })}
            </fieldset>
            {q.hint && (
              <details className="rounded-xl bg-amber-500/10 p-3 text-sm">
                <summary className="cursor-pointer font-medium">
                  <Lightbulb className="mr-1 inline size-4" />
                  Need a hint?
                </summary>
                <p className="mt-2">{q.hint}</p>
              </details>
            )}
          </div>
          <div className="flex flex-wrap justify-between gap-2 border-t pt-4">
            <Button
              variant="outline"
              disabled={!index}
              onClick={() => navigate(index - 1)}
            >
              <ChevronLeft />
              Back
            </Button>
            {index < questions.length - 1 ? (
              <Button onClick={() => navigate(index + 1)}>
                Next
                <ChevronRight />
              </Button>
            ) : answered === questions.length ? (
              <Button onClick={finish}>
                Submit quiz
                <Check />
              </Button>
            ) : (
              <Button
                onClick={() =>
                  navigate(
                    questions.findIndex((item) => !answers[item.id]?.length),
                  )
                }
              >
                Find unanswered
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
