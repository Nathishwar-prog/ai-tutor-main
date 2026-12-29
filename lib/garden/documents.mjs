import { createHash } from "node:crypto";
import { getDocumentProxy } from "unpdf";
import { z } from "zod";
const id = z.string().uuid(),
  byId = z.object({ id }).strict();
export const documentOps = {
  pdf: z
    .object({
      name: z
        .string()
        .trim()
        .max(120)
        .regex(/\.pdf$/i),
      content: z.base64().max(1398104),
    })
    .strict(),
  pdfRead: byId,
  pdfDownload: byId,
  pdfRemove: byId,
  pdfSave: z
    .object({
      id,
      subject: id,
      page: z.number().int().min(1).max(25),
      text: z.string().trim().min(1).max(20000),
    })
    .strict(),
};
export async function documents({ query, one, action, a, Problem, options }) {
  if (action === "pdf") {
    const bytes = Buffer.from(a.content, "base64");
    if (
      bytes.length > 1048576 ||
      bytes.subarray(0, 5).toString() !== "%PDF-" ||
      !bytes.includes("%%EOF")
    )
      throw new Problem("Choose a valid PDF up to 1 MiB.");
    if (/\/Encrypt\b/.test(bytes.toString("latin1")))
      throw new Problem("Remove PDF encryption first.");
    const digest = createHash("sha256").update(bytes).digest("hex");
    return async (transaction) => {
      let doc;
      const pages = [];
      try {
        doc = await getDocumentProxy(new Uint8Array(bytes), {
          isEvalSupported: false,
          stopAtErrors: true,
          useSystemFonts: false,
        });
        if (doc.numPages > 25)
          throw new Problem("Choose a PDF with up to 25 pages.");
        for (let i = 1; i <= doc.numPages; i++) {
          options.signal?.throwIfAborted();
          try {
            const page = await doc.getPage(i);
            const { items } = await page.getTextContent();
            const text = items
              .map((x) => x.str)
              .join(" ")
              .replaceAll("\0", "")
              .trim();
            pages.push(text.length <= 20000 ? text : "");
          } catch {
            pages.push("");
          }
        }
        if (!pages.some(Boolean))
          throw new Problem(
            "No usable text. Scans need OCR first. Pages over 20,000 characters are skipped.",
          );
      } catch (e) {
        if (e instanceof Problem) throw e;
        throw new Problem(
          e.name === "PasswordException"
            ? "Remove PDF encryption first."
            : "Cannot read this PDF. Try a new export.",
        );
      } finally {
        await doc?.cleanup();
        await doc?.loadingTask?.destroy();
      }
      options.signal?.throwIfAborted();
      return transaction(async ({ query, one }) => {
        await query(
          "DELETE FROM garden_documents WHERE owner=$1 AND saved='{}' AND created<now()-interval '24 hours'",
        );
        return one(
          "INSERT INTO garden_documents(owner,digest,filename,original,pages) VALUES($1,$2,$3,$4,$5) ON CONFLICT(owner,digest) DO UPDATE SET original=excluded.original,pages=excluded.pages,created=now() RETURNING id,filename,pages,saved",
          digest,
          a.name,
          a.content,
          JSON.stringify(pages),
        );
      });
    };
  }
  if (action === "pdfRemove")
    return one(
      "UPDATE garden_documents SET original=NULL,pages='[]' WHERE owner=$1 AND id=$2 RETURNING id",
      a.id,
    );
  if (action === "pdfDownload")
    return one(
      "SELECT filename,original FROM garden_documents WHERE owner=$1 AND id=$2 AND original IS NOT NULL",
      a.id,
    );
  const d = await one(
    "SELECT id,filename,pages,saved FROM garden_documents WHERE owner=$1 AND id=$2 AND original IS NOT NULL",
    a.id,
  );
  if (action === "pdfRead") return d;
  if (!d.pages[a.page - 1]) throw new Problem("Select a readable page.");
  if (d.saved[a.page]) return { id: d.saved[a.page] };
  await one(
    "SELECT id FROM garden_subjects WHERE owner=$1 AND id=$2 AND NOT archived",
    a.subject,
  );
  const row = await one(
    "INSERT INTO garden_sources(owner,subject) VALUES($1,$2) RETURNING id",
    a.subject,
  );
  await query(
    "INSERT INTO garden_versions(owner,source,version,title,body) VALUES($1,$2,1,$3,$4)",
    row.id,
    d.filename + " · page " + a.page,
    a.text,
  );
  await query(
    "UPDATE garden_documents SET saved=$3 WHERE owner=$1 AND id=$2",
    a.id,
    JSON.stringify({ ...d.saved, [a.page]: row.id }),
  );
  return row;
}
