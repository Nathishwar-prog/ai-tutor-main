"use client";
import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
export default function ImportCourse({ refresh }) {
  const [open, setOpen] = useState(false),
    [raw, setRaw] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  let course;
  try {
    course = JSON.parse(raw).course;
  } catch {}
  async function submit() {
    setBusy(true);
    try {
      const r = await fetch("/api/admin/courses/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: raw,
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      setOpen(false);
      setRaw("");
      setError("");
      toast.success("Course imported");
      refresh?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Upload /> Import course JSON
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle>Import a course</DialogTitle>
          <DialogDescription>
            Upload a version 3 document or paste JSON below. Imports create a
            new course. Existing IDs and slugs are protected.
          </DialogDescription>
          <a
            className="text-sm underline"
            href="/course-v3-example.json"
            download
          >
            Download example JSON
          </a>
          <input
            aria-label="Course JSON file"
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const f = e.target.files[0];
              if (!f) return;
              setError("");
              setRaw("");
              if (f.size > 4000000) return setError("File exceeds 4 MB");
              setRaw(await f.text());
            }}
          />
          <textarea
            className="h-52 rounded-xl border bg-muted/40 p-3 font-mono text-xs"
            placeholder="Paste course JSON"
            value={raw}
            onChange={(e) => {
              setRaw(e.target.value);
              setError("");
            }}
          />
          {typeof course?.title === "string" && (
            <strong>
              {course.title} ·{" "}
              {Array.isArray(course.levels) ? course.levels.length : 0} levels
            </strong>
          )}
          {error && (
            <p role="alert" className="text-destructive break-all">
              {error}
            </p>
          )}
          <Button disabled={busy || !raw.trim()} onClick={submit}>
            {busy ? "Saving…" : "Validate and save"}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
