import { useState } from "react";
import { Button } from "@/components/ui/button";
export default function Documents({ data, run, go }) {
  const [doc, show] = useState(),
    [page, select] = useState(1),
    [error, warn] = useState("");
  function open(d) {
    show(d);
    select(d.pages.findIndex(Boolean) + 1);
  }
  return (
    <details className="rounded-xl border p-4 space-y-3">
      <summary>Import PDF</summary>
      <p>
        Text PDFs only · 1 MiB · 25 pages. Unreadable pages and pages over
        20,000 characters are skipped. Unsaved uploads are cleaned on your next
        import after 24 hours.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const file = e.currentTarget.pdf.files[0];
          warn("");
          if (file.size > 1048576 || !file.size)
            return warn("Select a nonempty PDF up to 1 MiB.");
          const reader = new FileReader();
          reader.onerror = () => warn("Could not open file. Select it again.");
          reader.onload = () =>
            run(
              "pdf",
              { name: file.name, content: reader.result.split(",")[1] },
              open,
              "Review the extracted pages.",
            );
          reader.readAsDataURL(file);
        }}
      >
        <input
          className="block max-w-full mb-3"
          type="file"
          accept=".pdf"
          required
          name="pdf"
          aria-label="PDF file"
        />
        <Button>Extract pages</Button>
      </form>
      {error && <p role="alert">{error}</p>}
      {data.documents.map((d) => (
        <Button
          className="mr-2"
          key={d.id}
          variant="outline"
          onClick={() => run("pdfRead", { id: d.id }, open)}
        >
          {d.filename}
        </Button>
      ))}
      {doc && (
        <div className="space-y-3">
          <h3>{doc.filename}</h3>
          <select
            aria-label="PDF page"
            className="bg-background border p-2"
            value={page}
            onChange={(e) => select(Number(e.target.value))}
          >
            {doc.pages.map((x, i) => (
              <option key={i} value={i + 1} disabled={!x}>
                Page {i + 1} {!x && "· unreadable"}
              </option>
            ))}
          </select>
          {doc.saved[page] ? (
            <Button onClick={() => go("knowledge/" + doc.saved[page])}>
              Open saved page
            </Button>
          ) : (
            <form
              key={doc.id + page}
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                run(
                  "pdfSave",
                  {
                    id: doc.id,
                    page,
                    text: f.get("body"),
                    subject: f.get("subject"),
                  },
                  (r) => go("knowledge/" + r.id),
                );
              }}
            >
              <label>
                Review extracted text
                <textarea
                  required
                  className="w-full border rounded-lg p-3 min-h-48 bg-background"
                  name="body"
                  maxLength={20000}
                  defaultValue={doc.pages[page - 1]}
                />
              </label>
              <select
                required
                aria-label="PDF subject"
                className="bg-background p-2 border"
                name="subject"
              >
                <option value="">Select subject or create one below</option>
                {data.subjects
                  .filter((s) => !s.archived)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
              <Button>Save selected page</Button>
            </form>
          )}
          <Button
            variant="outline"
            onClick={() =>
              run("pdfDownload", { id: doc.id }, (r) => {
                const a = document.createElement("a");
                a.href = "data:application/pdf;base64," + r.original;
                a.download = r.filename;
                a.click();
              })
            }
          >
            Download original
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              run(
                "pdfRemove",
                { id: doc.id },
                () => show(null),
                "Original removed. Saved notes remain.",
              )
            }
          >
            Remove original and preview
          </Button>
        </div>
      )}
    </details>
  );
}
