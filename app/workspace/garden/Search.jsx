import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
function highlight(text, q) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  return i < 0 ? (
    text
  ) : (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}
export default function Search({ run, data }) {
  const [result, set] = useState();
  function find(fields) {
    run("find", fields, (rows) => set({ rows, fields }));
  }
  return (
    <Card className="p-5 space-y-4">
      <form
        className="flex gap-3 flex-wrap"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          find({
            term: f.get("term").trim(),
            subject: f.get("subject") || undefined,
            type: f.get("type"),
            archived: f.has("archived"),
            offset: 0,
          });
        }}
      >
        <Input
          required
          maxLength={100}
          aria-label="Search learning"
          name="term"
          placeholder="Search your learning…"
        />
        <select
          name="type"
          aria-label="Result type"
          className="bg-background border p-2 rounded-lg"
        >
          {["all", "note", "concept", "mistake", "lesson", "challenge"].map(
            (t) => (
              <option key={t}>{t}</option>
            ),
          )}
        </select>
        <select
          name="subject"
          aria-label="Search subject"
          className="bg-background border p-2 rounded-lg"
        >
          <option value="">All subjects</option>
          {data.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <label>
          <input type="checkbox" name="archived" /> Include archived notes
        </label>
        <Button>Search learning</Button>
      </form>
      {result && !result.rows.length && (
        <p>No matches. Try fewer words or clear filters.</p>
      )}
      {result?.rows.slice(0, 10).map((r) => (
        <Link
          className="block border-t py-3"
          key={r.path}
          href={r.path.startsWith("/") ? r.path : root + "/" + r.path}
        >
          <span className="text-sm capitalize text-muted-foreground">
            {r.kind}
          </span>
          <h2 className="text-primary font-semibold underline">
            {highlight(r.title, result.fields.term)}
          </h2>
          <p>{highlight(r.snippet, result.fields.term)}</p>
        </Link>
      ))}
      {result &&
        [-10, 10].map((n) => (
          <Button
            key={n}
            variant="outline"
            disabled={n < 0 ? !result.fields.offset : result.rows.length <= 10}
            onClick={() =>
              find({ ...result.fields, offset: result.fields.offset + n })
            }
          >
            {n < 0 ? "Previous results" : "Next results"}
          </Button>
        ))}
    </Card>
  );
}
