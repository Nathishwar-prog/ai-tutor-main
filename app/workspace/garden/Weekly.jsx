import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
export default function Weekly({ report: r, run }) {
  return (
    <Card className="p-5 space-y-4">
      <div className="flex justify-between items-center gap-3 flex-wrap">
        <h2 className="text-xl font-semibold">Weekly report</h2>
        <div className="flex gap-2">
          {[1, -1].map((n) => (
            <Button
              key={n}
              variant="outline"
              disabled={r.weeksAgo + n < 0 || r.weeksAgo + n > 12}
              onClick={() => run("weekly", { weeksAgo: r.weeksAgo + n })}
            >
              {n === 1 ? "Earlier week" : "Later week"}
            </Button>
          ))}
        </div>
      </div>
      <p>
        {r.start} – {r.end} · Local dates
      </p>
      <dl className="grid sm:grid-cols-2 gap-3">
        {[
          ["Plan activities completed", r.completed + " of " + r.planned],
          [
            "Accuracy across all attempts",
            r.total
              ? Math.round((100 * r.correct) / r.total) +
                "% · " +
                r.correct +
                " of " +
                r.total +
                " correct"
              : "No answers yet",
          ],
          ["Scheduled checks excluding quick retries", r.scheduled],
          ["High-confidence errors", r.mismatches],
        ].map(([k, v]) => (
          <div key={k} className="bg-primary/5 p-4 rounded-lg">
            <dt className="text-sm">{k}</dt>
            <dd className="font-semibold text-lg">{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        {r.retries} retries within 15 minutes · {r.repeated} repeated prompts.
        These counts can overlap.
      </p>
      <p>
        Recurring mistakes ·{" "}
        {r.recurring.map((x) => x.name + " (" + x.errors + ")").join(", ") ||
          "None recorded"}
      </p>
      <p>
        Two or more successful, distinct scheduled checks ·{" "}
        {r.improved.map((x) => x.name).join(", ") || "Insufficient evidence"}
      </p>
      <h3 className="font-semibold">Next week’s priorities</h3>
      {r.priorities.map((t) => (
        <Link
          key={t.concept}
          className="block text-primary underline"
          href={root + "/concepts/" + t.concept}
        >
          Revisit {t.name} · {t.errors} missed
        </Link>
      ))}
      <Link className="underline text-primary" href={root + "/today"}>
        Open today’s activities and calendar
      </Link>
    </Card>
  );
}
