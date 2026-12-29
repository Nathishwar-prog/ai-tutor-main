import Connections from "./Connections";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
import { Plants } from "./Progress";
export default function Concepts({
  data,
  id,
  go,
  openTutor,
  consent,
  history,
  resultCard,
  runAfterGeneration,
  start,
  detail,
  inspect,
  read,
  run,
  selected,
  libraryLink,
}) {
  return (
    <>
      {" "}
      {detail?.confirmed && (
        <Connections {...{ detail, data, start, run, go, consent }} />
      )}
      <Card id="concepts" className="p-5 space-y-4">
        <h2 className="font-semibold text-xl">Concepts</h2>
        <form
          key={detail?.id || "create"}
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(
              "concept",
              {
                id: detail?.id,
                name: f.get("name"),
                confirmed: f.has("confirmed"),
              },
              (x) =>
                id
                  ? inspect({ ...x, links: detail.links })
                  : go("concepts/" + x.id),
              "Concept saved. Open a note to link a passage.",
            );
          }}
        >
          <label>
            Concept name
            <Input
              name="name"
              defaultValue={detail?.name}
              required
              maxLength={140}
            />
          </label>
          <label className="block">
            <input
              type="checkbox"
              name="confirmed"
              defaultChecked={detail?.confirmed}
            />{" "}
            Confirm for practice
          </label>
          <Button>{detail ? "Save concept" : "Create concept"}</Button>{" "}
          {detail && (
            <Button
              type="button"
              variant="outline"
              onClick={() => go("concepts")}
            >
              New concept
            </Button>
          )}
        </form>
        {detail && (
          <div>
            <h3 className="font-semibold">Supporting sources</h3>
            {!detail.links.length && (
              <p>Open a saved note to link this concept.</p>
            )}
            {detail.links.map((x) => (
              <blockquote
                className="border-l-2 pl-3 my-2"
                key={x.source + x.version}
              >
                <p>{x.excerpt}</p>
                <button className="underline" onClick={() => read(x.source)}>
                  Open latest · {x.title} · linked v{x.version}
                  {x.archived ? " · Archived" : ""}
                </button>
                {x.previous && (
                  <p>
                    Earlier version · open the current source to link a new
                    passage.
                  </p>
                )}
                {detail.confirmed && !x.archived && !x.previous && (
                  <>
                    <Button
                      variant="secondary"
                      onClick={() => openTutor({ ...x, concept: detail.id })}
                    >
                      Open tutor
                    </Button>
                    {consent && (
                      <Button
                        onClick={() =>
                          run(
                            "generate",
                            {
                              consent,
                              source: x.source,
                              version: x.version,
                              concept: detail.id,
                            },
                            (job) => runAfterGeneration(job),
                            "AI question ready in Practice",
                          )
                        }
                      >
                        Generate question
                      </Button>
                    )}
                  </>
                )}
              </blockquote>
            ))}
          </div>
        )}

        {detail && (
          <>
            <p>
              {selected?.growth} · {selected?.state?.count || 0} attempts
            </p>
            <p>
              {selected?.state?.reason}{" "}
              {selected?.state && "Next review · " + selected.state.due}
            </p>
            {libraryLink}{" "}
            <Button
              disabled={!selected?.confirmed || !selected?.linked}
              onClick={() => start([id])}
            >
              Practice concept
            </Button>
            <h3 className="font-semibold">Recent attempts</h3>
            {!history?.length && <p>No attempts yet.</p>}
            {history?.slice(0, 3).map(resultCard)}
            <Link
              href={root + "/mistakes?all=1&concept=" + id}
              className="underline text-primary"
            >
              Full history
            </Link>
          </>
        )}
        {!id && (
          <Plants
            concepts={data.concepts}
            plan={data.plan}
            select={(id) => go("concepts/" + id)}
          />
        )}
      </Card>
    </>
  );
}
