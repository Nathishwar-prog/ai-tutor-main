import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
export default function Planner({ data, display, run }) {
  return (
    <>
      {" "}
      {data.reminder && (
        <aside className="p-4 border rounded-xl bg-primary/5" role="status">
          Study time · {data.plan.due.length} reviews waiting.{" "}
          <Button variant="ghost" onClick={() => run("dismiss")}>
            Dismiss today
          </Button>
        </aside>
      )}
      <Card className="p-5 space-y-3" id="planner">
        <h2 className="font-semibold text-xl">
          Revision planner · {data.plan.day}
        </h2>
        <p>
          {data.plan.due.length} due · {data.prefs.zone} · {data.prefs.minutes}{" "}
          minutes daily
        </p>
        {!data.plan.pending && data.plan.due.length > data.plan.size && (
          <Button
            variant="secondary"
            onClick={() =>
              run(
                "recover",
                {},
                null,
                "Extra reviews spread over the following days",
              )
            }
          >
            Keep today’s batch and spread the rest
          </Button>
        )}
        {data.plan.due.slice(0, 10).map((x) => (
          <details
            className="rounded-xl bg-muted/50 p-3 text-sm"
            key={x.concept}
          >
            <summary>
              <span className="font-semibold">{x.name}</span>
              <span className="block mt-1 text-muted-foreground">
                {x.state.due < data.plan.day
                  ? "Overdue since " + x.state.due
                  : "Today"}{" "}
                · Why this revision?
              </span>
            </summary>
            {x.state.reason}
          </details>
        ))}
        {data.plan.pending || data.plan.size ? (
          <>
            <Button
              onClick={() =>
                run("review", { session: crypto.randomUUID() }, display)
              }
            >
              {data.plan.pending ? "Resume review" : "Start review"}
            </Button>
            {!data.plan.pending && (
              <>
                <p>
                  About {2 * data.plan.size} min at 2 min per question.
                  Remaining items stay in your queue.
                </p>
                <Button
                  variant="outline"
                  onClick={() =>
                    run(
                      "review",
                      { session: crypto.randomUUID(), short: true },
                      display,
                    )
                  }
                >
                  Restart with one question
                </Button>
              </>
            )}
          </>
        ) : (
          <p>
            Nothing due. Link a saved passage and practice to schedule a check.
          </p>
        )}
        <div className="flex flex-wrap gap-2 text-sm pt-3 border-t">
          <Link href={root + "/settings"} className="underline text-primary">
            Change study budget
          </Link>{" "}
          ·{" "}
          <Link href={root + "/quizzes"} className="underline text-primary">
            More practice
          </Link>
        </div>
      </Card>
    </>
  );
}
