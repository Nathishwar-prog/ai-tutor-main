import Documents from "./Documents";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
export default function Library({
  id,
  data,
  router,
  go,
  relate,
  related,
  sourceConcept,
  consent,
  idea,
  suggest,
  note,
  open,
  rows,
  list,
  filter,
  search,
  read,
  run,
}) {
  return (
    <Card className="p-5 space-y-4">
      {!id ? (
        <>
          {" "}
          <h2 className="text-xl font-semibold">Knowledge library</h2>
          <Documents {...{ data, run, go }} />
          <form
            className="flex flex-wrap sm:flex-nowrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              run(
                "subject",
                { name: form.subjectName.value },
                () => form.reset(),
                "Subject saved",
              );
            }}
          >
            <Input
              name="subjectName"
              required
              maxLength={140}
              placeholder="New subject"
              aria-label="New subject"
            />
            <Button>Add subject</Button>
          </form>
          <details>
            <summary>Manage subjects</summary>
            {data.subjects.map((x) => (
              <form
                className="flex flex-wrap gap-2 my-2"
                key={x.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  run(
                    "subject",
                    {
                      id: x.id,
                      name: e.currentTarget.subjectName.value,
                      archived: x.archived,
                    },
                    null,
                    "Subject renamed",
                  );
                }}
              >
                <Input
                  name="subjectName"
                  required
                  maxLength={140}
                  defaultValue={x.name}
                  aria-label={"Rename " + x.name}
                />
                <Button variant="outline">Rename</Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    run("subject", { ...x, archived: !x.archived })
                  }
                >
                  {x.archived ? "Restore" : "Archive"}
                </Button>
              </form>
            ))}
          </details>
          {data.subjects.some((s) => !s.archived) ? (
            <Button
              onClick={() =>
                go(
                  "knowledge/new" +
                    (sourceConcept ? "?concept=" + sourceConcept : ""),
                )
              }
            >
              New note
            </Button>
          ) : (
            <p>Add a subject to start writing.</p>
          )}
          <form
            className="flex items-center flex-wrap gap-3 sm:flex-nowrap"
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              search({
                search: f.term.value,
                archived: f.archived.checked,
                offset: 0,
              });
            }}
          >
            <Input
              aria-label="Search notes"
              name="term"
              maxLength={120}
              placeholder="Search title or content"
            />
            <label>
              <input type="checkbox" name="archived" /> Archived
            </label>
            <Button variant="outline">Search notes</Button>
          </form>
          <h3>{rows ? "Search results" : "Recent notes"}</h3>
          {!(rows || data.recent).length && <p>No notes here yet.</p>}
          {(rows || data.recent).slice(0, 20).map((x) => (
            <div className="border-t pt-3 [overflow-wrap:anywhere]" key={x.id}>
              <button
                className="font-semibold text-primary underline"
                onClick={() => read(x.id)}
              >
                {x.title}
              </button>
              <p>{x.excerpt}</p>
              <Button
                variant="ghost"
                onClick={() =>
                  run(
                    "archive",
                    { id: x.id, archived: !x.archived },
                    () => {
                      open(null);
                      list(null);
                    },
                    "Library updated",
                  )
                }
              >
                {x.archived ? "Restore note" : "Archive note"}
              </Button>
            </div>
          ))}
          {rows && filter.offset > 0 && (
            <Button
              onClick={() => search({ ...filter, offset: filter.offset - 20 })}
            >
              Previous
            </Button>
          )}
          {rows?.length > 20 && (
            <Button
              onClick={() => search({ ...filter, offset: filter.offset + 20 })}
            >
              Next
            </Button>
          )}
        </>
      ) : (
        <>
          <h2 className="font-semibold text-xl">{note?.title}</h2>
          {note && (
            <form
              key={note.id + ":" + note.version}
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const fields = Object.fromEntries(
                  new FormData(e.currentTarget),
                );
                run(
                  "save",
                  { ...fields, id: note.id, version: note.version },
                  (row) => {
                    if (!note.id)
                      router.replace(
                        root +
                          "/knowledge/" +
                          row.id +
                          (sourceConcept ? "?concept=" + sourceConcept : ""),
                      );
                    else {
                      open({ ...fields, ...row });
                      relate([]);
                    }
                  },
                  "Note saved",
                );
              }}
            >
              <label>
                Subject
                <select
                  className="block w-full rounded border p-2 bg-background"
                  disabled={!!note.lesson_id || note.archived}
                  required
                  name="subject"
                  defaultValue={note.subject}
                >
                  {data.subjects
                    .filter((x) => !x.archived || x.id === note.subject)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Title
                <Input
                  required
                  readOnly={!!note.lesson_id || note.archived}
                  name="title"
                  maxLength={140}
                  defaultValue={note.title}
                />
              </label>
              <label>
                Note content
                <textarea
                  required
                  readOnly={!!note.lesson_id || note.archived}
                  aria-label="Note content"
                  name="body"
                  maxLength={20000}
                  className="w-full border rounded-lg p-3 min-h-44 bg-background"
                  defaultValue={note.body}
                />
              </label>
              {!note.archived && !note.lesson_id && <Button>Save note</Button>}{" "}
              <Button
                variant="outline"
                type="button"
                onClick={() => go("knowledge")}
              >
                Close
              </Button>
              {note.id && <span> Version {note.version}</span>}
            </form>
          )}
          {note?.id && !note.archived && consent && (
            <Button
              onClick={() =>
                run(
                  "generate",
                  { consent, source: note.id, version: note.version },
                  suggest,
                  "Check the suggested concept below",
                )
              }
            >
              Suggest concept
            </Button>
          )}
          {idea && (
            <form
              key={idea.name}
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  "confirm",
                  {
                    name: e.currentTarget.elements.namedItem("idea").value,
                    excerpt: idea.excerpt,
                    source: idea.source,
                    version: idea.version,
                  },
                  (r) => {
                    go("concepts/" + r.id);
                    suggest(null);
                  },
                  "Concept confirmed and linked",
                );
              }}
            >
              <label>
                Suggested concept
                <Input
                  name="idea"
                  defaultValue={idea.name}
                  required
                  maxLength={140}
                />
              </label>
              <blockquote>{idea.excerpt}</blockquote>
              <Button>Confirm and link</Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => suggest(null)}
              >
                Dismiss
              </Button>
            </form>
          )}
          {note?.id && !note.archived && data.concepts.length > 0 && (
            <form
              className="space-y-3"
              key={note.id + note.version}
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  "link",
                  {
                    ...Object.fromEntries(new FormData(e.currentTarget)),
                    source: note.id,
                    version: note.version,
                  },
                  (c) => {
                    relate((prev) => [...prev.filter((v) => v.id !== c.id), c]);
                  },
                  "Source linked",
                );
              }}
            >
              <label>
                Link saved version to concept
                <select
                  name="id"
                  className="block w-full border rounded bg-background p-2"
                  defaultValue={sourceConcept || undefined}
                >
                  {data.concepts.map((x) => (
                    <option value={x.id} key={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Supporting passage
                <textarea
                  name="excerpt"
                  className="block w-full border rounded bg-background p-2"
                  required
                  maxLength={1500}
                  defaultValue={note.body.slice(0, 500)}
                />
              </label>
              <Button>Link source</Button>
            </form>
          )}

          {note?.id && (
            <>
              <h3 className="font-semibold">Related concepts</h3>
              {related.map((x) => (
                <Link
                  key={x.id}
                  className="block underline text-primary"
                  href={root + "/concepts/" + x.id}
                >
                  {x.name}
                </Link>
              ))}
              {!related.length && (
                <p>No concepts linked to this version yet.</p>
              )}
              <form
                className="flex gap-2 flex-wrap"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(
                    "confirm",
                    {
                      name: e.currentTarget.elements.namedItem("newIdea").value,
                      source: id,
                      version: note.version,
                      excerpt: note.body.slice(0, 1500).trim(),
                    },
                    (x) => go("concepts/" + x.id),
                  );
                }}
              >
                {!note.archived && (
                  <>
                    <Input
                      aria-label="New concept name"
                      name="newIdea"
                      required
                      maxLength={140}
                      placeholder="Concept for the opening passage"
                    />
                    <Button>Confirm new concept</Button>
                  </>
                )}
              </form>
            </>
          )}
        </>
      )}
    </Card>
  );
}
