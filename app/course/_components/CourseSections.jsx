import { useContext } from "react";
import { SelectedChapterIndexContext } from "../../../context/SelectedChapterIndexContext";
const card = "space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-7";
export function Section({ title, children }) {
  const embedded = useContext(SelectedChapterIndexContext)?.fileCourse?.page;
  return (
    <section
      className={
        embedded
          ? "space-y-4 border-t border-border/60 pt-5 first:border-0 first:pt-0"
          : card
      }
    >
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}
export function Code({ children }) {
  return (
    <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm leading-6 text-slate-100">
      {children}
    </pre>
  );
}
export function Details({ value }) {
  if (value == null) return null;
  if (Array.isArray(value))
    return (
      <ul className="list-disc space-y-2 pl-5">
        {value.map((x, i) => (
          <li key={i}>
            <Details value={x} />
          </li>
        ))}
      </ul>
    );
  if (typeof value === "object")
    return (
      <div className="space-y-2">
        {Object.entries(value)
          .filter(([k]) => !["id", "order"].includes(k))
          .map(([k, x]) => (
            <div key={k}>
              <span className="text-sm font-semibold capitalize">
                {k.replace(/[A-Z]/g, (m) => " " + m.toLowerCase())}{" "}
              </span>
              <Details value={x} />
            </div>
          ))}
      </div>
    );
  if (/^https?:\/\//i.test(String(value)))
    return (
      <a
        href={value}
        className="text-primary underline"
        target="_blank"
        rel="noreferrer"
      >
        {value}
      </a>
    );
  return (
    <span className="whitespace-pre-wrap">
      {typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)}
    </span>
  );
}
export function Fields({ data, omit = [] }) {
  return Object.entries(data)
    .filter(
      ([k, v]) =>
        !omit.includes(k) && v != null && (!Array.isArray(v) || v.length),
    )
    .map(([k, v]) => (
      <Section
        key={k}
        title={
          <span className="capitalize">
            {k.replace(/[A-Z]/g, (m) => " " + m.toLowerCase())}
          </span>
        }
      >
        <Details value={v} />
      </Section>
    ));
}
