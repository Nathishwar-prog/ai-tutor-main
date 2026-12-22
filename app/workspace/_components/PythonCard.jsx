"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FileCode2 } from "lucide-react";
export default function PythonCard({ enrolled, search = "" }) {
  const [card, set] = useState();
  useEffect(() => {
    fetch("/api/learn/python?card")
      .then((r) => (r.ok ? r.json() : null))
      .then(set)
      .catch(() => set(null));
  }, []);
  if (
    (enrolled && !card?.enrolled) ||
    !("python " + (card?.title || ""))
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  )
    return null;
  return (
    <Link
      href="/course/python"
      className="my-5 flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm hover:border-primary"
    >
      <FileCode2 className="size-10 shrink-0 rounded-xl bg-teal-100 p-2 text-teal-900" />
      <div className="flex-1">
        <span className="text-xs font-medium text-muted-foreground">
          {card?.enrolled
            ? "Resume · " + card.xp + " XP"
            : "Interactive course"}
        </span>
        <h2 className="font-semibold">{card?.title || "Python"}</h2>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {card?.description}
        </p>
      </div>
      <ArrowUpRight />
    </Link>
  );
}
