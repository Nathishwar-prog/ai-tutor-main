import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
export default function Goals({ goals, data, run }) {
  const [editing, edit] = useState(null);
  const topics = data.concepts.filter((c) => c.confirmed && c.linked);
  return (
    <>
      <div className="flex flex-wrap gap-4 justify-between items-center">
        <Link className="text-primary underline" href={root + "/today"}>
          Open today’s plan
        </Link>
        <Button
          disabled={!topics.length}
          onClick={() =>
            edit({
              id: crypto.randomUUID(),
              revision: 0,
              days: data.prefs.study_days,
              concepts: [],
            })
          }
        >
          New goal
        </Button>
      </div>
      {!topics.length ? (
        <p>
          <Link className="underline" href={root + "/concepts"}>
            Link a confirmed concept
          </Link>{" "}
          to start planning.
        </p>
      ) : (
        !goals.length && (
          <p>
            Choose the concepts you want to practice before an exam or project.
          </p>
        )
      )}
      {editing && (
        <Card className="p-5">
          <form
            key={editing.id}
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(
                "target",
                {
                  id: editing.id,
                  revision: editing.revision,
                  title: f.get("title"),
                  priority: Number(f.get("priority")),
                  deadline: f.get("deadline"),
                  concepts: f.getAll("topic"),
                  days: f.getAll("weekday").map(Number),
                },
                () => edit(null),
                "Goal saved. Your daily plan will use the new dates.",
              );
            }}
          >
            <label className="block">
              Goal title
              <Input
                autoFocus
                required
                name="title"
                maxLength={96}
                defaultValue={editing.title}
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-4">
              <label>
                Target date
                <Input
                  type="date"
                  required
                  name="deadline"
                  min={data.plan.day}
                  defaultValue={editing.deadline}
                />
              </label>
              <label>
                Priority
                <select
                  className="block bg-background border rounded-lg p-2 w-full"
                  name="priority"
                  defaultValue={editing.priority || 2}
                >
                  <option value="1">High</option>
                  <option value="2">Normal</option>
                  <option value="3">Low</option>
                </select>
              </label>
            </div>
            <fieldset>
              <legend>Available days · rest days stay free</legend>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
                <label key={d} className="inline-flex items-center gap-1 p-2">
                  <input
                    type="checkbox"
                    name="weekday"
                    value={i}
                    defaultChecked={editing.days.includes(i)}
                  />
                  {d}
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Concepts to practice</legend>
              {topics.map((c) => (
                <label key={c.id} className="flex gap-2 py-2">
                  <input
                    type="checkbox"
                    name="topic"
                    value={c.id}
                    defaultChecked={editing.concepts.includes(c.id)}
                  />
                  {c.name}
                </label>
              ))}
            </fieldset>
            <Button>Save goal</Button>{" "}
            <Button variant="ghost" type="button" onClick={() => edit(null)}>
              Cancel
            </Button>
          </form>
        </Card>
      )}
      <p className="text-sm text-muted-foreground">
        Estimates cover a first attempt and known upcoming reviews. Higher
        priorities get time first. Shared topics can count toward several goals.
        Overdue work can shift these dates.
      </p>
      {goals.map((g) => (
        <Card key={g.id} className="p-5 space-y-3">
          <div className="flex justify-between gap-3 flex-wrap">
            <h2 className="font-semibold text-xl">{g.title}</h2>
            <Button
              variant="outline"
              onClick={() => {
                edit(g);
                window.scrollTo(0, 0);
              }}
            >
              Edit goal
            </Button>
          </div>
          <p>
            {["", "High", "Normal", "Low"][g.priority]} priority ·{" "}
            {g.expired ? "Ended" : "By"} {g.deadline}
          </p>
          <progress
            className="w-full accent-teal-700"
            aria-label="Topics attempted"
            max={g.concepts.length}
            value={g.done}
          />
          <p>
            {g.done} of {g.concepts.length} topics attempted · About {g.minutes}{" "}
            min remaining
          </p>
          <p className="text-sm text-muted-foreground">
            {g.capacity} min available before shared activities, after earlier
            goals.
          </p>
          {!!g.missing && <p>{g.missing} topics need a current source.</p>}
          {!!g.shortfall && (
            <p className="rounded-lg bg-amber-100 text-amber-950 p-3">
              {g.shortfall} activities won’t fit. Reduce scope, extend your
              deadline or{" "}
              <Link className="underline" href={root + "/settings"}>
                change study time
              </Link>
              .
            </p>
          )}
          <h3 className="font-medium">Milestones</h3>
          {!g.work.length && !g.missing && (
            <p>All planned checks covered. Revisit after your next review.</p>
          )}
          {g.work.map((w) => (
            <Link
              key={w.id}
              className="flex flex-wrap justify-between gap-2 border-t py-2"
              href={root + "/concepts/" + w.id}
            >
              <span className="underline">
                {w.name} · {w.review ? "Review" : "Practice"}
              </span>
              {w.date || "Needs time"}
            </Link>
          ))}
        </Card>
      ))}
    </>
  );
}
