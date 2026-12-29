import Recall from "./Recall";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
export default function Practice({
  attempt,
  setAttempt,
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
}) {
  if (attempt) return <Recall {...{ attempt, setAttempt, data, go, run }} />;
  return (
    <>
      {!quiz && <Recall {...{ data, go, run }} />}{" "}
      <Card className="p-5 space-y-4" id="practice" tabIndex={-1}>
        {!quiz && <h2 className="font-semibold text-xl">Build a quiz</h2>}
        {!quiz && (
          <>
            {!data.concepts.some((x) => x.confirmed && x.linked) && (
              <p>Link a confirmed concept first. {libraryLink}</p>
            )}{" "}
            {data.jobs.length > 0 && (
              <details>
                <summary>Recent AI questions</summary>
                {data.jobs.map((job) => (
                  <div key={job.id}>
                    {job.name} · {job.status}{" "}
                    {job.status === "failed" &&
                      " · Select the concept below for passage practice."}{" "}
                    {job.status === "ready" && (
                      <Button variant="ghost" onClick={() => ready(job)}>
                        Select question
                      </Button>
                    )}
                  </div>
                ))}
              </details>
            )}
            {generated && (
              <Button
                onClick={() =>
                  run(
                    "start",
                    {
                      session: crypto.randomUUID(),
                      job: generated.id,
                      concepts: [generated.concept],
                    },
                    (q) => {
                      display(q);
                      ready(null);
                    },
                  )
                }
              >
                Start AI question
              </Button>
            )}
          </>
        )}{" "}
        {!quiz ? (
          <>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                start(f.getAll("concept"), f.get("mode"));
              }}
            >
              <label className="block">
                Practice mode{" "}
                <select
                  name="mode"
                  className="border p-2 rounded-lg bg-background"
                >
                  <option value="mixed">Mixed practice</option>
                  <option value="weak">Recent mistakes</option>
                  <option value="due">Due concepts</option>
                </select>
              </label>
              <p className="text-sm text-muted-foreground">
                Your mode filters the selection below. Practice uses saved
                passages when generated questions are unavailable. For a
                scheduled check, open{" "}
                <Link className="underline" href={root + "/revision"}>
                  Revision
                </Link>
                .
              </p>
              <p>Choose up to ten confirmed concepts with linked passages.</p>
              {data.concepts
                .filter((x) => x.confirmed)
                .map((x) => (
                  <label
                    className="block rounded-lg border px-3 py-3 has-checked:bg-primary/5 has-checked:border-primary"
                    key={x.id}
                  >
                    <input
                      type="checkbox"
                      name="concept"
                      disabled={!x.linked}
                      value={x.id}
                    />{" "}
                    {x.name}
                    {!x.linked ? " · Link a current passage first" : ""}
                  </label>
                ))}
              <Button
                disabled={!data.concepts.some((c) => c.confirmed && c.linked)}
              >
                Start quiz
              </Button>
            </form>
            <h3 className="font-semibold pt-5 border-t">Session history</h3>
            {!data.sessions.length && (
              <p>Your quizzes will appear here after you start one.</p>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              {data.sessions.slice(0, 20).map((x) => (
                <Button
                  variant="outline"
                  key={x.id}
                  onClick={() =>
                    go("quizzes/" + x.id + (x.finished ? "/results" : ""))
                  }
                >
                  {x.finished ? "Results" : "Resume"} ·{" "}
                  {new Date(x.started).toLocaleString(undefined, {
                    timeZone: data.prefs.zone,
                  })}
                </Button>
              ))}
            </div>
            {data.offset > 0 && (
              <Button
                onClick={() =>
                  run("home", {
                    offset: data.offset - 20,
                    days: data.stats.days,
                  })
                }
              >
                Previous sessions
              </Button>
            )}
            {data.sessions.length > 20 && (
              <Button
                onClick={() =>
                  run("home", {
                    offset: data.offset + 20,
                    days: data.stats.days,
                  })
                }
              >
                More sessions
              </Button>
            )}
          </>
        ) : (
          <>
            <p>
              {quiz.results.length} of {quiz.total} answered · {quiz.score}{" "}
              correct
            </p>
            {quiz.current && !feedback ? (
              <form
                key={quiz.current.id}
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  run(
                    "answer",
                    {
                      session: quiz.id,
                      question: quiz.current.id,
                      choice: Number(f.get("choice")),
                      confidence: Number(f.get("confidence")),
                    },
                    (r) => {
                      if (!r.current) {
                        router.replace(root + "/quizzes/" + r.id + "/results");
                        return;
                      }
                      showQuiz(r);
                      showFeedback(true);
                    },
                  );
                }}
              >
                <p className="text-sm text-muted-foreground">
                  {quiz.exposure?.difficulty}
                  {quiz.exposure?.times > 0 &&
                    " · Seen before. The selected pool is limited. Repeats won’t increase review spacing."}
                </p>
                <fieldset>
                  <legend className="font-medium">{quiz.current.prompt}</legend>
                  {quiz.current.options.map((o, i) => (
                    <label
                      key={i}
                      className="my-2 block cursor-pointer rounded-lg border p-3 has-checked:bg-primary/5 has-checked:border-primary"
                    >
                      <input required type="radio" name="choice" value={i} />{" "}
                      {o}
                    </label>
                  ))}
                </fieldset>
                <fieldset>
                  <legend>Confidence · 1 guessing to 5 certain</legend>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label
                      className="inline-flex items-center gap-1 rounded-lg p-2 mr-1 border has-checked:border-primary has-checked:bg-primary/10"
                      key={n}
                    >
                      <input
                        required
                        type="radio"
                        name="confidence"
                        value={n}
                      />
                      {n}
                    </label>
                  ))}
                </fieldset>
                <Button>Submit answer</Button>
              </form>
            ) : (
              <>
                {!quiz.current && (
                  <h3 className="text-lg font-semibold">
                    Quiz complete · {quiz.score}/{quiz.total}
                  </h3>
                )}
                {!quiz.current && (
                  <div className="rounded-xl bg-primary/5 p-4">
                    <h4 className="font-semibold">By concept</h4>
                    {quiz.results.map((q) => (
                      <Link
                        className="flex justify-between gap-2 py-2 underline"
                        key={q.id}
                        href={root + "/concepts/" + q.concept}
                      >
                        {q.name}
                        <span>{q.correct ? 1 : 0}/1</span>
                      </Link>
                    ))}
                  </div>
                )}
                {(quiz.current ? quiz.results.slice(-1) : quiz.results).map(
                  (q) => resultCard(q),
                )}
                {quiz.current && (
                  <Button onClick={() => showFeedback(false)}>
                    Next question
                  </Button>
                )}
              </>
            )}
            <Button variant="outline" onClick={() => go("quizzes")}>
              {quiz.current ? "Save and exit" : "Back to practice"}
            </Button>
          </>
        )}
        <Link className="block text-primary underline" href={root + "/today"}>
          Return to today’s plan
        </Link>
      </Card>
    </>
  );
}
