"use client";
import { useState } from "react";
import {
  Pencil,
  Clock3,
  ListChecks,
  CheckCircle2,
  Layers3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CopyButton } from "./StudioFrame";
export default function ProjectGuidanceRenderer({ guidance: g, edit }) {
  const [done, setDone] = useState([]);
  const total = g.phases.reduce((sum, p) => sum + p.steps.length, 0);
  function toggle(id) {
    setDone((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );
  }
  const text = [
    g.title,
    g.overview,
    "First release",
    ...g.scope,
    "Architecture",
    g.architecture,
    ...g.stack.map((t) => t.name + " — " + t.reason),
    ...g.phases.map((p, i) =>
      [
        p.title + " · " + p.duration,
        ...p.steps.map(
          (s, j) => (done.includes(i + "-" + j) ? "[x] " : "[ ] ") + s,
        ),
        p.deliverable,
        p.verify,
      ].join("\n"),
    ),
    "Watch for",
    ...g.risks,
    "Future ideas",
    ...g.extensions,
  ].join("\n\n");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button size="sm" variant="outline" onClick={edit}>
          <Pencil />
          Edit brief
        </Button>
        <CopyButton text={text} label="Copy plan" />
      </div>
      <div className="lesson-grid rounded-2xl bg-[#092e29] p-6 text-white sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-teal-200">
          {g.phases.length} milestones
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
          {g.title}
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-teal-50">
          {g.overview}
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border bg-card p-5">
            <h3 className="mb-3 flex items-center gap-2 font-semibold">
              <ListChecks className="size-5 text-primary" />
              Build checklist
            </h3>
            <Progress
              value={(done.length / total) * 100}
              aria-label="Tasks complete"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              {done.length} of {total} tasks complete · Copy your plan before
              leaving this page.
            </p>
          </div>
          {g.phases.map((phase, i) => (
            <article className="rounded-2xl border bg-card p-5" key={i}>
              <div className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 font-semibold text-primary">
                  {phase.steps.every((_, j) => done.includes(i + "-" + j)) ? (
                    <CheckCircle2 />
                  ) : (
                    i + 1
                  )}
                </span>
                <div>
                  <h3 className="font-semibold">{phase.title}</h3>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock3 className="size-3" />
                    {phase.duration}
                  </span>
                </div>
              </div>
              <div className="my-4">
                {phase.steps.map((step, j) => {
                  const id = i + "-" + j;
                  return (
                    <label
                      key={id}
                      className="flex cursor-pointer items-start gap-3 rounded-lg p-2 text-sm leading-6 hover:bg-muted"
                    >
                      <input
                        type="checkbox"
                        className="mt-1 size-4 shrink-0 accent-teal-700"
                        checked={done.includes(id)}
                        onChange={() => toggle(id)}
                      />
                      <span
                        className={
                          done.includes(id)
                            ? "text-muted-foreground line-through"
                            : ""
                        }
                      >
                        {step}
                      </span>
                    </label>
                  );
                })}
              </div>
              <div className="space-y-2 rounded-xl bg-primary/5 p-4 text-sm leading-6">
                <p>
                  <strong>Deliverable</strong> · {phase.deliverable}
                </p>
                <p>
                  <strong>How to test</strong> · {phase.verify}
                </p>
              </div>
            </article>
          ))}
        </div>
        <aside className="space-y-4">
          {[
            ["First release", g.scope],
            [
              "Tools and architecture",
              [
                ...g.stack.map((s) => s.name + " — " + s.reason),
                g.architecture,
              ],
            ],
            ["Watch for", g.risks],
            ["Future ideas", g.extensions],
          ].map(([title, items]) => (
            <section key={title} className="rounded-2xl border bg-card p-5">
              <h3 className="mb-3 flex items-center gap-2 font-semibold">
                <Layers3 className="size-4 text-primary" />
                {title}
              </h3>
              <ul className="list-disc space-y-2 pl-4 text-sm leading-6 text-muted-foreground marker:text-primary">
                {items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </aside>
      </div>
    </div>
  );
}
