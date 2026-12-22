"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Section, Code, Details } from "../_components/CourseSections";
import StudioEditor from "../_components/StudioEditor";

function Hint({ send, item, index = 0, label = "Hint" }) {
  const [hint, set] = useState("");
  return hint ? (
    <p className="rounded-xl bg-muted p-3">{hint}</p>
  ) : (
    <Button
      variant="outline"
      onClick={async () => {
        const r = await send("hint", { item, index });
        if (r) set(r.hint);
      }}
    >
      {label}
    </Button>
  );
}
export function Quiz({ quiz: q, send, last }) {
  const [answers, set] = useState(last?.answers || {}),
    [result, show] = useState(last);
  return (
    <Section title={q.title}>
      <p>
        {q.passingPercentage}% to pass · {q.experiencePoints} XP
      </p>
      <Details value={q.instructions} />
      {q.questions.map((x, i) => (
        <fieldset className="min-w-0 space-y-3 border-t py-4" key={x.id}>
          <legend className="font-semibold">
            {i + 1}. {x.question}
          </legend>
          {x.codeSnippet && <Code>{x.codeSnippet}</Code>}
          {x.stdin && <Code>{x.stdin}</Code>}
          {x.options.map((o) => (
            <label
              key={o.letter}
              className="flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 has-checked:border-primary has-checked:bg-muted"
            >
              <input
                type={x.type === "multiple" ? "checkbox" : "radio"}
                className="mt-2"
                name={x.id}
                checked={answers[x.id]?.includes(o.letter) || false}
                onChange={(e) => {
                  const old = answers[x.id] || [];
                  set({
                    ...answers,
                    [x.id]:
                      x.type === "multiple"
                        ? e.target.checked
                          ? [...old, o.letter]
                          : old.filter((v) => v !== o.letter)
                        : [o.letter],
                  });
                  show(null);
                }}
              />
              <span className="whitespace-pre-wrap">
                {o.letter}. {o.text}
              </span>
            </label>
          ))}
          <Hint send={send} item={x.id} />
          {result && (
            <p>
              {result.result.questions.find((r) => r.id === x.id)?.correct
                ? "Correct"
                : "Review this concept"}{" "}
              · {x.relatedConcept}
            </p>
          )}
        </fieldset>
      ))}
      <Button
        onClick={async () => {
          const r = await send("quiz", { item: q.id, answers });
          if (r) show(r.evaluation);
        }}
      >
        Submit answers
      </Button>
      {result && (
        <p role="status">
          {result.score}% · {result.passed ? "Passed" : "Try again"}
        </p>
      )}
    </Section>
  );
}
export function Exercise({ task: t, project, send, draft, last, runner }) {
  const item = t.id,
    paths = project ? t.folderStructure.map((x) => x.path) : ["main.py"];
  const [path, choose] = useState(paths[0]),
    [files, set] = useState(() => {
      if (!project) return { "main.py": draft ?? t.starterCode };
      try {
        const old = JSON.parse(draft);
        return Object.fromEntries(
          paths.map((p) => [p, typeof old[p] === "string" ? old[p] : ""]),
        );
      } catch {
        return Object.fromEntries(paths.map((p) => [p, ""]));
      }
    });
  const [solution, reveal] = useState(),
    [saved, flag] = useState(false),
    [result, show] = useState(last),
    [revision, reset] = useState(0);
  const code = project ? JSON.stringify(files) : files[path];
  function edit(value) {
    set((prev) => ({ ...prev, [path]: value }));
    flag(false);
  }
  return (
    <Section title={project ? "Project workspace" : t.title}>
      {!project && (
        <>
          <p>
            {t.difficulty} · {t.estimatedCompletionMinutes} minutes ·{" "}
            {t.experiencePoints} XP
          </p>
          <strong>{t.learningObjective}</strong>
          <p>{t.realWorldScenario}</p>
          <p>{t.problemStatement}</p>
          <Details value={t.instructions} />
          <h3>Expected output</h3>
          <Code>{t.expectedOutput}</Code>
          {t.tests.map((test, i) => (
            <details key={i}>
              <summary>{test.name}</summary>Input<Code>{test.stdin}</Code>Output
              <Code>{test.expectedStdout}</Code>
            </details>
          ))}
        </>
      )}
      {project && (
        <select
          className="w-full rounded-lg border bg-background p-2"
          aria-label="Project file"
          value={path}
          onChange={(e) => choose(e.target.value)}
        >
          {paths.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      )}
      <div className="overflow-hidden rounded-xl">
        <StudioEditor
          key={path + revision}
          initial={files[path]}
          language={path.endsWith(".py") ? "python" : "plaintext"}
          onEdit={edit}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={async () => {
            if (await send("draft", { item, code })) flag(true);
          }}
        >
          {saved ? "Draft saved" : "Save draft"}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            edit(project ? "" : t.starterCode);
            reset(revision + 1);
          }}
        >
          Reset file
        </Button>
        <Button
          disabled={!runner}
          onClick={async () => {
            const r = await send("submit", { item, code });
            if (r) show(r.evaluation);
          }}
        >
          Run and submit
        </Button>
      </div>
      {!runner && (
        <p className="rounded-xl border border-amber-500/50 p-3 text-sm">
          Python execution is unavailable until an administrator connects the
          isolated runner. You can save drafts. Grading and solution unlocks
          require a real submission.
        </p>
      )}
      {t.hintCount > 0 &&
        Array.from({ length: t.hintCount }, (_, i) => (
          <Hint
            key={i}
            item={item}
            send={send}
            index={i}
            label={"Hint " + (i + 1)}
          />
        ))}
      {result && (
        <>
          <p role="status">
            Last attempt · {result.score}% ·{" "}
            {result.passed ? "Passed" : "Try again"}
          </p>
          <Details value={result.result} />
          <Button
            variant="secondary"
            onClick={async () => {
              const r = await send("solution", { item });
              if (r) reveal(r.solution);
            }}
          >
            Reveal solution
          </Button>
        </>
      )}
      {solution &&
        (project ? (
          solution.map((f) => (
            <details key={f.id}>
              <summary>{f.path}</summary>
              <Code>{f.content}</Code>
            </details>
          ))
        ) : (
          <>
            <Code>{solution.code}</Code>
            <Details value={solution.explanation} />
            <p>{solution.summary}</p>
          </>
        ))}
    </Section>
  );
}
export function Visual({ v }) {
  const [i, set] = useState(0),
    node = v.nodes[i];
  const step = v.animationSteps.find((x) => x.highlight === node.id);
  return (
    <Section title={v.title}>
      <span className="text-xs uppercase tracking-widest text-muted-foreground">
        {v.type.replaceAll("_", " ")}
      </span>
      <p>{v.description}</p>
      <Details value={v.interactionInstructions} />
      <div
        className={
          "gap-2 rounded-xl bg-slate-950 p-3 text-white " +
          (v.type === "comparison" ? "grid sm:grid-cols-2" : "space-y-1")
        }
      >
        {v.nodes.map((n, j) => (
          <button
            key={n.id}
            aria-pressed={i === j}
            className={
              "block w-full whitespace-pre-wrap rounded-md p-2 text-left font-mono text-sm " +
              (i === j ? "bg-teal-700" : "hover:bg-slate-800")
            }
            onClick={() => set(j)}
          >
            {n.label} {n.sourceCode}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" disabled={!i} onClick={() => set(i - 1)}>
          Previous step
        </Button>
        <Button
          variant="outline"
          disabled={i === v.nodes.length - 1}
          onClick={() => set(i + 1)}
        >
          Next step
        </Button>
      </div>
      <div aria-live="polite">
        <p>{node.description}</p>
        <p>{step?.explanation}</p>
        {v.edges
          .filter((e) => e.from === node.id)
          .map((e) => (
            <p key={e.to}>
              {e.relationship.replaceAll("_", " ")} →{" "}
              {v.nodes.find((n) => n.id === e.to)?.label}
            </p>
          ))}
      </div>
      <details>
        <summary>Text alternative</summary>
        {v.accessibility.textAlternative}
      </details>
      {v.outputPanel && (
        <details>
          <summary>Reveal output</summary>
          <Code>{v.outputPanel.stdin}</Code>
          <Code>{v.outputPanel.expectedOutput}</Code>
        </details>
      )}
    </Section>
  );
}
