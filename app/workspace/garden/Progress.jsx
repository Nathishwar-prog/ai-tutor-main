"use client";
import { useState } from "react";
import { Sprout, Leaf, Flower2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
const icons = {
  Seed: Leaf,
  Sprout,
  Growing: Flower2,
  "Needs attention": AlertCircle,
};
export function Progress({ stats, plan, attention, goal, compact }) {
  return (
    <Card className="p-5 space-y-4">
      <h2 className="font-semibold text-xl">
        Study progress · last {stats.days} days
      </h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          [plan.due.length, "Due now"],
          [stats.reviews, "Review answers"],
          [
            stats.total ? stats.right_count + "/" + stats.total : "—",
            "Correct / answered",
          ],
          [stats.mismatches, "Confident mistakes"],
        ].map(([value, label]) => (
          <div key={label}>
            <span className="block mb-1 text-2xl font-semibold text-primary">
              {value}
            </span>
            {label}
          </div>
        ))}
      </div>
      <p>
        Since Monday · {stats.weekly} of {goal} review answers
      </p>
      {attention.length > 0 && (
        <p>Recent mistakes · {attention.slice(0, 5).join(", ")}</p>
      )}
      {compact ? (
        <a href="/workspace/garden/progress" className="underline text-primary">
          View progress
        </a>
      ) : stats.total ? (
        <details>
          <summary>Daily accuracy</summary>
          <ol>
            {stats.rows.map((r) => (
              <li
                className="flex flex-wrap items-center gap-3 py-1"
                key={r.day}
              >
                {r.day}{" "}
                <progress
                  className="w-24 accent-primary"
                  max={r.total}
                  value={r.right_count}
                  aria-label={r.day}
                />{" "}
                {r.right_count}/{r.total}
              </li>
            ))}
          </ol>
        </details>
      ) : (
        <p>Answer your first question to see accuracy.</p>
      )}
    </Card>
  );
}
export function Plants({ concepts, plan, select }) {
  const [plot, toggle] = useState(false),
    [page, go] = useState(0);
  const due = new Set(plan.due.map((x) => x.concept));
  return (
    <section className="space-y-3">
      <div className="flex gap-3 items-center">
        <h3 className="font-medium">Your garden</h3>
        <Button variant="outline" onClick={() => toggle(!plot)}>
          {plot ? "List view" : "3D garden"}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Seed means unassessed. A correct answer sprouts. Two scheduled advances
        earn Growing. An incorrect last answer needs attention. Due dates show
        urgency separately.
      </p>
      {!concepts.length && <p>Create a concept to plant your first seed.</p>}
      <ul
        className={
          plot
            ? "grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 rounded-xl bg-primary/5 p-3"
            : "divide-y"
        }
      >
        {concepts.slice(page * 12, page * 12 + 12).map((c) => {
          const Icon = icons[c.growth];
          return (
            <li key={c.id} className="min-w-0">
              <button
                className="w-full text-left space-y-2 py-4 rounded-lg hover:bg-muted/40 motion-safe:transition-colors"
                onClick={() => select(c.id)}
              >
                {plot && (
                  <span aria-hidden className="block mx-auto w-16 text-primary">
                    <Icon
                      size={c.growth === "Seed" ? 22 : 42}
                      className="mx-auto"
                    />
                    <span className="block h-10 bg-primary/20 rounded-lg shadow-lg motion-safe:[transform:perspective(100px)_rotateX(55deg)]" />
                  </span>
                )}
                <strong className="block text-primary">{c.name}</strong>
                <span
                  className={
                    "inline-flex text-xs px-2 py-1 rounded-full font-semibold " +
                    (c.growth === "Needs attention"
                      ? "bg-amber-100 text-amber-950"
                      : "bg-teal-100 text-teal-950")
                  }
                >
                  {c.confirmed ? c.growth : "Draft"}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {c.state
                    ? c.state.recent.filter(Boolean).length +
                      "/" +
                      c.state.recent.length +
                      " recent correct"
                    : "Not assessed"}
                </span>
                {c.state && (
                  <span className="block text-sm">
                    {due.has(c.id) ? "Due · " : "Next date · "}
                    {c.state.due}
                    <br />
                    {!plot && c.state.reason}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {page > 0 && (
        <Button onClick={() => go(page - 1)}>Previous concepts</Button>
      )}
      {concepts.length > (page + 1) * 12 && (
        <Button onClick={() => go(page + 1)}>More concepts</Button>
      )}
    </section>
  );
}
