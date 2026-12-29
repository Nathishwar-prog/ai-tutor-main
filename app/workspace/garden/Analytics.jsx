import Weekly from "./Weekly";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { root } from "./Navigation";
import { Progress } from "./Progress";
export default function Analytics({ data, run, report }) {
  return (
    <>
      {" "}
      {report && <Weekly {...{ report, run }} />}
      <Link className="block underline" href={root + "/projects"}>
        Project submissions · {data.work.reduce((n, w) => n + w.submissions, 0)}{" "}
        including revisions
      </Link>
      <Progress {...data} goal={data.prefs.weekly_goal} />
      <Button
        variant="outline"
        onClick={() => run("home", { days: data.stats.days === 7 ? 28 : 7 })}
      >
        Show {data.stats.days === 7 ? 28 : 7} days
      </Button>
      <Link
        className="block underline text-primary"
        href={root + "/mistakes?all=1"}
      >
        See all attempts
      </Link>
    </>
  );
}
