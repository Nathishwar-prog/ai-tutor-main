import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
export default function Connections({ detail, data, start, run, go, consent }) {
  const [editing, set] = useState(null);
  const id = detail.id,
    others = data.concepts.filter((x) => x.confirmed && x.id !== id);
  const edges = data.edges.filter((e) => e.topic === id || e.foundation === id);
  const other = (e) => (e.topic === id ? e.foundation : e.topic);
  const name = (id) => data.concepts.find((x) => x.id === id)?.name;
  return (
    <Card className="p-5 space-y-4">
      <h2 className="font-semibold text-xl">Foundations and related topics</h2>
      <p>
        Check a foundation directly before deciding whether to revisit it. A
        missed answer on another topic tells us nothing about this one.
      </p>
      {!edges.length && <p>No connections yet.</p>}
      {!!edges.length && (
        <details>
          <summary>Connection map</summary>
          {edges
            .filter((e) => !e.suggested)
            .map((e) => (
              <div
                key={e.id}
                className="grid grid-cols-[1fr_auto_1fr] items-center text-center gap-2 my-2"
              >
                <span className="bg-primary/10 p-2 rounded-lg">
                  {name(e.foundation)}
                </span>
                {e.kind === "requires" ? "→" : "↔"}
                <span className="bg-primary/10 p-2 rounded-lg">
                  {name(e.topic)}
                </span>
              </div>
            ))}
          <p>→ prerequisite · ↔ related</p>
        </details>
      )}
      <ul>
        {edges.map((e) => {
          const c = others.find((x) => x.id === other(e));
          return (
            <li key={e.id} className="border-t py-3 space-y-2">
              <p>
                {e.suggested
                  ? "AI suggestion · awaiting confirmation"
                  : "Confirmed"}{" "}
                ·{" "}
                {e.kind === "related"
                  ? "Related"
                  : e.topic === id
                    ? "Foundation"
                    : "Builds on this"}{" "}
                ·{" "}
                <Link
                  className="underline"
                  href={root + "/concepts/" + other(e)}
                >
                  {name(other(e))}
                </Link>
              </p>
              <div className="flex flex-wrap gap-2">
                {e.suggested ? (
                  <Button
                    onClick={() =>
                      run(
                        "edge",
                        {
                          id: e.id,
                          topic: e.topic,
                          foundation: e.foundation,
                          kind: e.kind,
                        },
                        null,
                        "Connection confirmed",
                      )
                    }
                  >
                    Confirm connection
                  </Button>
                ) : (
                  <>
                    <Button disabled={!c?.linked} onClick={() => start([c.id])}>
                      Check {c?.name || "topic"}
                    </Button>
                    {e.kind === "requires" &&
                      e.topic === id &&
                      c?.state?.recent.at(-1) === false && (
                        <Button
                          onClick={() =>
                            run("today", { adjust: true }, () => go("today"))
                          }
                        >
                          Prioritize missed foundation in Today
                        </Button>
                      )}
                  </>
                )}
                <Button variant="outline" onClick={() => set(e)}>
                  Edit connection
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    run(
                      "unlink",
                      { id: e.id },
                      () => set(null),
                      "Connection removed",
                    )
                  }
                >
                  Remove connection
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {others.length ? (
        <form
          key={editing?.id || "new"}
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              target = f.get("other"),
              type = f.get("type");
            const pair =
              type === "next"
                ? { foundation: id, topic: target }
                : { foundation: target, topic: id };
            if (e.nativeEvent.submitter.value === "ai")
              run(
                "suggestEdge",
                { ...pair, consent: true },
                null,
                "Check the suggested connection above.",
              );
            else
              run(
                "edge",
                {
                  ...pair,
                  id: editing?.id,
                  kind: type === "related" ? "related" : "requires",
                },
                () => set(null),
                "Connection saved",
              );
          }}
        >
          <select
            className="border rounded-lg p-2 bg-background"
            name="type"
            aria-label="Connection type"
            defaultValue={
              editing?.kind === "related"
                ? "related"
                : editing?.foundation === id
                  ? "next"
                  : "requires"
            }
          >
            <option value="requires">Requires</option>
            <option value="next">Is a foundation for</option>
            <option value="related">Related to</option>
          </select>
          <select
            className="border rounded-lg p-2 bg-background"
            name="other"
            aria-label="Linked topic"
            defaultValue={editing ? other(editing) : undefined}
          >
            {others.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <Button>{editing ? "Save connection" : "Add connection"}</Button>
          {editing ? (
            <Button type="button" variant="ghost" onClick={() => set(null)}>
              Cancel
            </Button>
          ) : (
            data.ai &&
            consent && (
              <Button variant="outline" value="ai">
                Share both names with Gemini for a suggestion
              </Button>
            )
          )}
        </form>
      ) : (
        <p>Confirm another concept to connect it here.</p>
      )}
    </Card>
  );
}
