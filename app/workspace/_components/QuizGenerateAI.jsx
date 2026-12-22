"use client";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Check,
  CircleDot,
  CodeXml,
  SquareCheckBig,
  Bug,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QuizRenderer } from "@/components/quiz/QuizRenderer";
import { formats } from "../../../lib/studio/quiz.mjs";
import { StudioFrame, Choices, CopyButton, Status, post } from "./StudioFrame";
const cards = {
  single: [CircleDot, "One best answer"],
  multiple: [SquareCheckBig, "Select all that apply"],
  output: [CodeXml, "Trace a snippet"],
  debug: [Bug, "Find the line to fix"],
};
export default function QuizGenerateAI(props) {
  const [topic, setTopic] = useState(""),
    [difficulty, setDifficulty] = useState("medium"),
    [count, setCount] = useState("5"),
    [types, setTypes] = useState(Object.keys(formats));
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [quiz, setQuiz] = useState(null),
    [saved, setSaved] = useState(false);
  async function save(value) {
    setBusy(true);
    setError("");
    try {
      await post("quizzes", {
        quizId: value.quizId,
        topic: topic.trim(),
        difficulty,
        questionCount: Number(count),
        questionTypes: types,
        quizData: value,
      });
      setSaved(true);
      window.dispatchEvent(new Event("learning-update"));
    } catch {
      setError("This quiz is ready, but could not be saved to your library.");
    } finally {
      setBusy(false);
    }
  }
  async function generate(e) {
    e.preventDefault();
    if (!topic.trim() || !types.length || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await post("quiz-generate-ai", {
        topic: topic.trim(),
        difficulty,
        questionCount: Number(count),
        questionTypes: types,
      });
      const next = { ...response.quiz, quizId: crypto.randomUUID() };
      setQuiz(next);
      await save(next);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <StudioFrame
      {...props}
      title="Quiz studio"
      subtitle="Build a practice set and review every answer."
      icon={BrainCircuit}
    >
      <div className="bg-gradient-to-br from-primary/[.045] to-background p-4 sm:p-7">
        {quiz ? (
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setQuiz(null);
                  setError("");
                  setSaved(false);
                }}
              >
                <RotateCcw />
                New quiz
              </Button>
              <Button variant="ghost" asChild size="sm">
                <Link href="/workspace/quizzes">Quiz library</Link>
              </Button>
              <CopyButton
                label="Copy quiz JSON"
                text={JSON.stringify(quiz, null, 2)}
              />
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {quiz.title}
            </h2>
            <p className="text-sm text-muted-foreground">{quiz.description}</p>
            <Status error={error} busy={busy && "Saving quiz…"} />
            {saved ? (
              <p className="flex items-center gap-2 text-xs font-medium text-primary">
                <Check className="size-4" />
                Saved in your quiz library · {quiz.estimatedTime}
              </p>
            ) : (
              !busy && <Button onClick={() => save(quiz)}>Retry save</Button>
            )}
            <QuizRenderer
              quizId={saved ? quiz.quizId : null}
              questions={quiz.questions}
            />
          </div>
        ) : (
          <form
            onSubmit={generate}
            className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]"
          >
            <fieldset
              disabled={busy}
              className="min-w-0 space-y-6 rounded-2xl border bg-card p-4 shadow-xs sm:p-6"
            >
              <div>
                <label
                  htmlFor="quiz-topic"
                  className="text-lg font-semibold tracking-tight"
                >
                  What do you want to practice?
                </label>
                <Input
                  id="quiz-topic"
                  className="mt-3 h-12"
                  placeholder="Try Python loops or JavaScript arrays"
                  required
                  maxLength={180}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  {["Python lists", "SQL joins", "React hooks"].map((t) => (
                    <Button
                      type="button"
                      key={t}
                      variant="outline"
                      size="sm"
                      className="rounded-full text-xs"
                      onClick={() => setTopic(t)}
                    >
                      {t}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Choices
                  label="Difficulty"
                  values={{ easy: "Easy", medium: "Medium", hard: "Hard" }}
                  value={difficulty}
                  onChange={setDifficulty}
                />
                <Choices
                  label="Questions"
                  values={{ 5: "5", 10: "10", 15: "15" }}
                  value={count}
                  onChange={setCount}
                />
              </div>
              <fieldset className="min-w-0">
                <legend className="mb-3 text-sm font-semibold">
                  Question formats
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {Object.entries(cards).map(([key, [Icon, hint]]) => {
                    const active = types.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setTypes(
                            active
                              ? types.filter((t) => t !== key)
                              : [...types, key],
                          )
                        }
                        className="flex items-center gap-3 rounded-xl border p-4 text-left hover:border-primary/60 aria-pressed:border-primary/50 aria-pressed:bg-primary/5"
                      >
                        <Icon className="size-5 shrink-0 text-primary" />
                        <span className="flex-1 text-sm font-medium">
                          {formats[key]}
                          <span className="mt-1 block text-xs font-normal text-muted-foreground">
                            {hint}
                          </span>
                        </span>
                        {active && <Check className="size-4 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </fieldset>
            <aside className="space-y-4 lg:sticky lg:top-4">
              <div className="lesson-grid space-y-5 rounded-2xl bg-[#092e29] p-5 text-white">
                <BookOpen className="size-7 text-teal-200" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-teal-200">
                    Your practice set
                  </p>
                  <h2 className="mt-2 text-xl font-semibold">
                    {topic.trim() || "Choose a topic"}
                  </h2>
                </div>
                <div className="grid grid-cols-2 gap-3 border-y border-white/15 py-4 text-sm">
                  <div>
                    <strong className="block text-2xl">{count}</strong>questions
                  </div>
                  <div>
                    <strong className="block text-2xl">
                      {Math.ceil(count * 1.5)} min
                    </strong>
                    estimated
                  </div>
                </div>
                <p className="text-sm leading-6 text-teal-50">
                  {types.length} formats selected. Get hints as you go and
                  explanations after you submit.
                </p>
                <Button
                  className="w-full bg-teal-200 text-teal-950 hover:bg-teal-100"
                  disabled={busy || !topic.trim() || !types.length}
                >
                  Generate quiz
                  <ArrowRight />
                </Button>
              </div>
              <Status
                error={
                  error || (!types.length ? "Select at least one format." : "")
                }
                busy={busy && "Writing questions and checking answer keys…"}
              />
              <Button asChild className="w-full" variant="outline">
                <Link href="/workspace/quizzes">Open saved quizzes</Link>
              </Button>
            </aside>
          </form>
        )}
      </div>
    </StudioFrame>
  );
}
