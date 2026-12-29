import Link from "next/link";
import { CheckCircle2, Clock3, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
export default function Today({ plan, run, go }) {
  const { tasks, completed, policy } = plan;
  const minutes = tasks.reduce(
    (sum, t) => sum + (t.finished ? 0 : t.item.minutes),
    0,
  );
  return (
    <>
      <Card className="p-5 bg-teal-950 text-white space-y-3">
        <div className="flex flex-wrap gap-3 justify-between">
          <span className="flex items-center gap-2">
            <CalendarDays size={17} />
            {plan.day} · {policy.zone}
          </span>
          <Link href={root + "/settings"} className="underline text-teal-100">
            Change preferences
          </Link>
        </div>
        <h2 className="text-2xl font-semibold">
          {completed} of {tasks.length} activities complete
        </h2>
        <progress
          aria-label="Daily activities completed"
          className="accent-teal-300 w-full"
          max={tasks.length || 1}
          value={completed}
        />
        <p className="text-teal-100">
          About {minutes} min left · {policy.minutes} min budget
        </p>
      </Card>
      <Button
        variant="outline"
        onClick={() => run("today", { adjust: true }, null, "Plan refreshed")}
      >
        Refresh plan
      </Button>
      {policy.paused ? (
        <p>
          Daily planning is paused. Resume in{" "}
          <Link href={root + "/settings"} className="underline">
            preferences
          </Link>
          . Your history is safe.
        </p>
      ) : (
        !policy.rest && (
          <aside className="p-4 space-y-3 border rounded-xl bg-muted/40">
            <p>
              {policy.restart
                ? "Short restart active. Extra work can wait until another study day."
                : policy.missed
                  ? "Welcome back. We carried forward only what fits, starting with overdue work."
                  : "Need a shorter session? Keep completed work and trim the remaining plan."}
            </p>
            <Button
              variant="outline"
              onClick={() =>
                run(
                  "today",
                  { restart: !policy.restart },
                  null,
                  "Study time updated",
                )
              }
            >
              {policy.restart
                ? "Restore daily budget"
                : "Restart with 5 minutes"}
            </Button>
          </aside>
        )
      )}
      {policy.rest ? (
        <p>Today is a planned rest day. Study if you like.</p>
      ) : !tasks.length ? (
        <p>
          No activities fit right now. Check your budget or{" "}
          <Link className="underline" href={root + "/knowledge"}>
            add a note
          </Link>
          .
        </p>
      ) : (
        completed === tasks.length && (
          <p>
            You finished today’s activities. Check your results for ideas to
            revisit.
          </p>
        )
      )}
      {tasks.map((t) => {
        const { item } = t;
        const begin = () =>
          run("begin", { id: t.id }, (r) => {
            if (item.project)
              go("projects?concept=" + item.project + "&step=" + item.step);
            else if (r.session) go("quizzes/" + r.session);
            else if (item.lesson)
              location.assign("/course/python/" + item.lesson);
          });
        return (
          <Card key={t.id} className="p-5 space-y-3">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="rounded-full text-xs font-semibold px-3 py-1 bg-teal-100 text-teal-950">
                {
                  {
                    project: "Project challenge",
                    target: "Goal practice",
                    review: "Scheduled review",
                    mistake: "Mistake practice",
                    lesson: "Course lesson",
                    new: "First practice",
                    note: "Read and reflect",
                    capture: "New learning",
                  }[item.kind]
                }
              </span>
              <span className="flex gap-2 text-sm items-center">
                <Clock3 size={16} />
                {item.minutes} min
              </span>
            </div>
            <h3 className="font-semibold text-lg">{item.title}</h3>
            <p className="text-sm text-muted-foreground">{item.reason}</p>
            {t.finished ? (
              <div className="flex flex-wrap gap-2 items-center">
                <CheckCircle2 size={18} />
                {t.evidence.type === "answer"
                  ? t.evidence.correct
                    ? "Answered correctly"
                    : "Practiced · revisit the answer"
                  : t.evidence.type === "submission"
                    ? "Submitted · ungraded"
                    : "Material reviewed · ungraded"}
                {t.session && (
                  <Link
                    className="underline text-primary"
                    href={root + "/quizzes/" + t.session + "/results"}
                  >
                    Results
                  </Link>
                )}
              </div>
            ) : (
              <>
                {item.source && (
                  <Link
                    className="block text-primary underline"
                    href={root + "/knowledge/" + item.source}
                  >
                    Open source
                  </Link>
                )}
                {t.started && ["note", "capture"].includes(item.kind) ? (
                  <form
                    className="space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run(
                        "reflection",
                        {
                          id: t.id,
                          text: e.currentTarget.elements.namedItem("takeaway")
                            .value,
                        },
                        null,
                        "Takeaway saved",
                      );
                    }}
                  >
                    <label>
                      What did you learn?
                      <textarea
                        className="block mt-2 w-full bg-background border rounded-lg p-3"
                        required
                        minLength={12}
                        maxLength={3000}
                        name="takeaway"
                      />
                    </label>
                    <Button>Save takeaway and complete</Button>
                  </form>
                ) : (
                  <Button className="mr-2" onClick={begin}>
                    {t.started ? "Resume" : "Start"}
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() =>
                    run(
                      "move",
                      { id: t.id },
                      null,
                      "Moved to the next study day",
                    )
                  }
                >
                  Reschedule
                </Button>
              </>
            )}
          </Card>
        );
      })}
      {plan.longLesson && (
        <p>
          Outside today’s budget ·{" "}
          <Link
            className="underline"
            href={"/course/python/" + plan.longLesson.lesson}
          >
            {plan.longLesson.title} ({plan.longLesson.minutes} min)
          </Link>
        </p>
      )}
      <Link className="underline text-primary" href={root + "/revision"}>
        Open revision sessions
      </Link>
      <Card className="p-4">
        <h2 className="font-semibold">Activity · last four weeks</h2>
        <p className="text-sm text-muted-foreground">
          Completed plan activities. A dash means no plan was recorded.
        </p>
        <ol className="grid grid-cols-7 gap-1">
          {plan.calendar.map((d) => (
            <li
              key={d.day}
              className={
                "p-1 text-center text-xs rounded " +
                (d.count ? "bg-teal-100 text-teal-950" : "bg-muted")
              }
              title={d.day}
            >
              <time dateTime={d.day}>{d.day.slice(5)}</time>
              <span className="block font-semibold">
                {d.count ||
                  (d.paused
                    ? "Pause"
                    : d.rest
                      ? "Rest"
                      : d.planned
                        ? "0"
                        : "—")}
              </span>
            </li>
          ))}
        </ol>
      </Card>
      <Link className="block underline text-primary" href={root + "/progress"}>
        View progress
      </Link>
      <Link className="underline text-primary" href={root + "/goals"}>
        Plan for a target date
      </Link>
    </>
  );
}
