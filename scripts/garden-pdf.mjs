export function samplePDF(
  lines = [
    "JavaScript functions accept arguments.",
    "A closure remembers its enclosing scope.",
  ],
) {
  let s = "%PDF-1.4\n";
  const offsets = [];
  function obj(body) {
    offsets.push(s.length);
    s += offsets.length + " 0 obj\n" + body + "\nendobj\n";
  }
  obj("<< /Type /Catalog /Pages 2 0 R >>");
  obj(
    "<< /Type /Pages /Count " +
      lines.length +
      " /Kids [" +
      lines.map((_, i) => 4 + i * 2 + " 0 R").join(" ") +
      "] >>",
  );
  obj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  lines.forEach((line, i) => {
    obj(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents " +
        (5 + i * 2) +
        " 0 R >>",
    );
    const text = line
      ? "BT /F1 12 Tf 60 700 Td (" + line + ") Tj ET"
      : "0 0 100 100 re f";
    obj("<< /Length " + text.length + " >>\nstream\n" + text + "\nendstream");
  });
  const pos = s.length;
  s +=
    "xref\n0 " +
    (offsets.length + 1) +
    "\n0000000000 65535 f \n" +
    offsets.map((n) => String(n).padStart(10, "0") + " 00000 n \n").join("") +
    "trailer\n<< /Root 1 0 R /Size " +
    (offsets.length + 1) +
    " >>\nstartxref\n" +
    pos +
    "\n%%EOF";
  return Buffer.from(s);
}
