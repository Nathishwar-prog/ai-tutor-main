import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import { root } from "./Navigation";
export default function Recall({ data, go, run, attempt: r, setAttempt }) {
  const [consent, allow] = useState(false);
  const choices = data.concepts.filter((x) => x.confirmed && x.linked);
  if (!r)
    return (
      <Card className="p-5 space-y-3">
        <h2 className="text-xl font-semibold">Written practice</h2>
        <p>
          Recall without choices. These exercises do not affect grades or
          revision dates.
        </p>
        {choices.length ? (
          <form
            className="flex gap-3 flex-wrap"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(
                "recallStart",
                {
                  id: crypto.randomUUID(),
                  concept: f.get("concept"),
                  kind: f.get("kind"),
                },
                (x) => go("quizzes?recall=" + x.id),
              );
            }}
          >
            <select
              aria-label="Recall concept"
              name="concept"
              className="max-w-full border rounded-lg p-2 bg-background"
            >
              {choices.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              name="kind"
              aria-label="Exercise type"
              className="max-w-full border rounded-lg p-2 bg-background"
            >
              <option value="short">Short answer</option>
              <option value="teach">Teach-back</option>
            </select>
            <Button>Start written practice</Button>
          </form>
        ) : (
          <Link className="underline" href={root + "/knowledge"}>
            Link a passage to a confirmed concept
          </Link>
        )}
        {!!data.recalls.length && (
          <details>
            <summary>Recent written attempts</summary>
            {data.recalls.map((x) => (
              <Link
                className="block py-1 underline"
                key={x.id}
                href={root + "/quizzes?recall=" + x.id}
              >
                {x.name} · {x.submitted ? "Compare" : "Continue"} · {x.hints}{" "}
                hints
              </Link>
            ))}
          </details>
        )}
      </Card>
    );
  const act = (action, fields = {}) =>
    run(action, { id: r.id, ...fields }, setAttempt, "Saved");
  const feedback = r.feedback;
  return (
    <Card className="p-5 space-y-4">
      <h2 className="text-xl font-semibold">{r.name}</h2>
      <p>
        {r.kind === "teach"
          ? "Explain this in your own words as if teaching a beginner. Include a concrete example."
          : "What is the main rule or relationship? Give a short answer from memory."}
      </p>
      <p className="text-sm text-muted-foreground">
        {r.hints.length} {r.hints.length === 1 ? "hint" : "hints"} used ·
        Ungraded
      </p>
      {r.hints.map((h) => (
        <blockquote key={h} className="border-l-2 pl-3">
          {h}
        </blockquote>
      ))}
      {!r.response ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            act("recallSubmit", { text: e.currentTarget.explanation.value });
          }}
        >
          <label>
            Your explanation
            <textarea
              className="block w-full border p-3 rounded-lg bg-background min-h-40"
              required
              maxLength={3000}
              name="explanation"
            />
          </label>
          <Button>Compare answer</Button>{" "}
          {r.hints.length < 2 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => act("recallHint", { level: r.hints.length + 1 })}
            >
              Reveal hint
            </Button>
          )}
        </form>
      ) : (
        <>
          <h3 className="font-semibold">Your explanation</h3>
          <p>{r.response}</p>
          <h3 className="font-semibold">Expected points</h3>
          <p className="text-sm text-muted-foreground">
            Word overlap cannot establish correctness. Compare meanings and
            check for contradictions.
          </p>
          {r.comparison.map((x, i) => (
            <article key={i} className="p-3 rounded-xl border space-y-2">
              {feedback && (
                <strong>
                  {feedback.uncertain
                    ? "Uncertain"
                    : feedback.covered.includes(i)
                      ? "Possibly covered"
                      : "Possibly missing"}
                </strong>
              )}
              <p>{x.point}</p>
              <p className="text-sm">
                Shared terms · {x.shared.join(", ") || "None"}
              </p>
              <p className="text-sm">
                Other source terms · {x.absent.join(", ") || "None"}
              </p>
            </article>
          ))}
          <details>
            <summary>
              {r.title} · saved version {r.version}
            </summary>
            <p>{r.excerpt}</p>
            <Link href={root + "/knowledge/" + r.source} className="underline">
              Open latest source
            </Link>
          </details>
          {feedback ? (
            <>
              <h3 className="font-semibold">
                AI feedback · check against the passage
              </h3>
              {feedback.uncertain && (
                <p>There is insufficient evidence to judge your explanation.</p>
              )}
              {feedback.concerns.map((x, i) => (
                <p key={i}>
                  Possible misconception · “{x.claim}” — compare with “{x.quote}
                  ”
                </p>
              ))}
              <Button
                disabled={r.reported}
                variant="outline"
                onClick={() => act("recallReport")}
              >
                {r.reported ? "Feedback reported" : "Report feedback"}
              </Button>
            </>
          ) : data.ai ? (
            <>
              <label className="block">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => allow(e.target.checked)}
                />{" "}
                Share my response and saved passage with Gemini for optional
                feedback
              </label>
              <Button
                disabled={!consent}
                onClick={() => act("recallFeedback", { consent })}
              >
                Get AI feedback
              </Button>
            </>
          ) : (
            <p>AI unavailable. Compare the saved points above.</p>
          )}
        </>
      )}
      <Link className="block underline text-primary" href={root + "/quizzes"}>
        Back to practice
      </Link>
    </Card>
  );
}
