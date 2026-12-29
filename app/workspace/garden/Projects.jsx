import { useState } from "react";
import { useSearchParams } from "next/navigation";
import StudioEditor from "../../course/_components/StudioEditor";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
export default function Projects({ data, work, go, run }) {
  const params = useSearchParams(),
    concept = params.get("concept"),
    step = Number(params.get("step") || 0);
  const row = work.find((w) => w.step === step);
  const [text, change] = useState(row?.draft || ""),
    [code, toggle] = useState(false);
  const topics = data.concepts.filter((c) => c.linked && c.confirmed);
  const chosen = topics.find((c) => c.id === concept);
  const task = data.steps[step],
    base = { concept, step };
  return (
    <>
      <Card className="p-5 space-y-3">
        <label>
          Choose a project topic
          <select
            className="block w-full p-2 bg-background border rounded-lg"
            value={concept || ""}
            onChange={(e) => go("projects?concept=" + e.target.value)}
          >
            <option disabled value="">
              Choose a concept
            </option>
            {topics.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {!topics.length && (
          <Button onClick={() => go("concepts")}>Link a concept first</Button>
        )}
        {chosen &&
          ["Design", "Build"].map((m) => {
            const indices = data.steps.flatMap((x, i) =>
              x[0] === m ? [i] : [],
            );
            return (
              <div key={m}>
                <h2 className="font-semibold">
                  {m} ·{" "}
                  {
                    indices.filter(
                      (i) => work.find((w) => w.step === i)?.history.length,
                    ).length
                  }{" "}
                  of 2 submitted
                </h2>
                {indices.map((i) => (
                  <Button
                    key={i}
                    className="mr-2 mt-2"
                    variant={i === step ? "default" : "outline"}
                    onClick={() =>
                      go("projects?concept=" + concept + "&step=" + i)
                    }
                  >
                    {data.steps[i][1]}
                  </Button>
                ))}
              </div>
            );
          })}
      </Card>
      {chosen && task && (
        <Card className="p-5 space-y-4">
          <h2 className="font-semibold text-xl">
            {task[1]} · {chosen.name}
          </h2>
          <p>{task[2]}</p>
          {task.slice(3, 3 + (row?.hints || 0)).map((h) => (
            <p key={h}>{h}</p>
          ))}
          {(row?.hints || 0) < 2 && (
            <Button
              variant="outline"
              onClick={() =>
                run(
                  "workHint",
                  { ...base, level: (row?.hints || 0) + 1 },
                  null,
                  "Hint revealed",
                )
              }
            >
              Show project hint
            </Button>
          )}
          <p>
            Submissions count toward milestones. Self-review and AI advice do
            not verify correctness or change grades. Code and links are never
            run.
          </p>
          <Button variant="outline" onClick={() => toggle(!code)}>
            {code ? "Use plain text" : "Use code editor"}
          </Button>
          {code ? (
            <StudioEditor initial={text} language="plaintext" onEdit={change} />
          ) : (
            <label className="block">
              Work or URL
              <textarea
                aria-label="Work or URL"
                className="w-full border rounded-lg bg-background p-3 min-h-40"
                maxLength={12000}
                value={text}
                onChange={(e) => change(e.target.value)}
              />
            </label>
          )}
          <Button
            variant="outline"
            onClick={() => run("work", { ...base, text }, null, "Draft saved")}
          >
            Save draft
          </Button>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(
                "work",
                {
                  ...base,
                  text,
                  submit: crypto.randomUUID(),
                  checks: [f.get("apply") === "yes", f.get("result") === "yes"],
                },
                null,
                "Submission recorded",
              );
            }}
          >
            <h3>Self-review</h3>
            {["apply", "result"].map((k, i) => (
              <label key={k} className="block">
                {i
                  ? "I explain the expected result"
                  : "I apply the concept to a concrete example"}{" "}
                <select name={k} required className="p-2 bg-background border">
                  <option value="">Review</option>
                  <option value="yes">Yes</option>
                  <option value="no">Needs work</option>
                </select>
              </label>
            ))}
            <Button>Submit work</Button>
          </form>
          {row?.history
            .slice()
            .reverse()
            .map((x) => (
              <article className="border-t py-3 space-y-2" key={x.id}>
                <h3>Submitted · {new Date(x.at).toLocaleString()}</h3>
                <p className="whitespace-pre-wrap">{x.text}</p>
                <p>
                  Self-review ·{" "}
                  {x.checks[0] ? "Example included" : "Add a concrete example"}{" "}
                  ·{" "}
                  {x.checks[1]
                    ? "Outcome explained"
                    : "Describe the expected result"}
                </p>
                {x.ai ? (
                  <p>AI feedback · {x.ai}</p>
                ) : (
                  data.ai && (
                    <Button
                      variant="outline"
                      onClick={() =>
                        run(
                          "critique",
                          { ...base, submit: x.id, consent: true },
                          null,
                          "Feedback saved",
                        )
                      }
                    >
                      Share submission and source with Gemini
                    </Button>
                  )
                )}
              </article>
            ))}
        </Card>
      )}
    </>
  );
}
