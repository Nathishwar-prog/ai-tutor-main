import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
export default function Notebook({
  data,
  history,
  criteria,
  browse,
  resultCard,
}) {
  return (
    <>
      {" "}
      <Card id="mistakes" className="p-5 space-y-3">
        <h2 className="font-semibold text-xl">Mistake notebook</h2>
        <form
          className="flex items-center gap-3 flex-wrap"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            browse({
              concept: f.get("concept") || undefined,
              subject: f.get("subject") || undefined,
              all: f.has("all"),
              offset: 0,
            });
          }}
        >
          {["subject", "concept"].map((k) => (
            <select
              key={k}
              defaultValue={criteria[k] || ""}
              aria-label={"Filter by " + k}
              className="bg-background border rounded p-2"
              name={k}
            >
              <option value="">All {k}s</option>
              {data[k + "s"].map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          ))}
          <label>
            <input name="all" defaultChecked={criteria.all} type="checkbox" />{" "}
            Include correct
          </label>
          <Button>View mistakes</Button>
        </form>
        {history?.length === 0 && (
          <p>
            No matching attempts.{" "}
            <Link className="underline" href={root + "/quizzes"}>
              Start a quiz
            </Link>
          </p>
        )}
        {history?.slice(0, 10).map(resultCard)}
        {criteria.offset > 0 && (
          <Button
            onClick={() =>
              browse({ ...criteria, offset: criteria.offset - 10 })
            }
          >
            Newer
          </Button>
        )}
        {history?.length > 10 && (
          <Button
            onClick={() =>
              browse({ ...criteria, offset: criteria.offset + 10 })
            }
          >
            Older
          </Button>
        )}
      </Card>
    </>
  );
}
