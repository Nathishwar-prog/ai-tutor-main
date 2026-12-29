"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Target,
  Sprout,
  CalendarDays,
  NotebookPen,
  Network,
  ListChecks,
  BookOpenCheck,
  Settings2,
  ChartColumn,
  MessagesSquare,
  ChevronRight,
} from "lucide-react";
export const root = "/workspace/garden";
const groups = [
  [
    "Plan",
    [
      ["today", "Today", CalendarDays],
      ["goals", "Goals", Target],
    ],
  ],
  [
    "Collect",
    [
      ["search", "Search", Search],
      ["knowledge", "Library", NotebookPen],
      ["concepts", "Concepts", Network],
    ],
  ],
  [
    "Learn",
    [
      ["projects", "Projects", NotebookPen],
      ["quizzes", "Practice", ListChecks],
      ["mistakes", "Mistakes", BookOpenCheck],
      ["revision", "Revision", CalendarDays],
      ["tutor", "Tutor", MessagesSquare],
    ],
  ],
  [
    "Reflect",
    [
      ["", "Garden", Sprout],
      ["progress", "Progress", ChartColumn],
      ["settings", "Preferences", Settings2],
    ],
  ],
];
const intros = {
  projects: "Apply a concept in four small challenges.",
  search: "Find notes, mistakes, topics, Python lessons and projects.",
  goals: "Choose a target date and see what fits into your study week.",
  today: "A short plan built around your available time.",
  knowledge: "Organize notes by subject and turn saved passages into practice.",
  concepts: "Connect ideas to the passages that explain them.",
  quizzes: "Recall a passage, rate your confidence, then check your reasoning.",
  mistakes: "Revisit your answers and choose what to practice next.",
  revision: "Work through today’s priority concepts at your own pace.",
  tutor: "Explore one saved passage in an ungraded conversation.",
  progress: "See how practice and scheduled reviews add up.",
  settings: "Set your study rhythm and choose when to receive reminders.",
  "": "Explore your concepts and see which ones need attention.",
};
export function Shell({ section, id, results, children }) {
  const router = useRouter();
  const [, name, Icon] = groups
    .flatMap((g) => g[1])
    .find(([key]) => key === section);
  const title = results
    ? "Quiz results"
    : id
      ? {
          concepts: "Concept details",
          quizzes: "Practice session",
          knowledge: "Study note",
        }[section]
      : section
        ? name
        : "Knowledge Garden";
  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-9">
      <aside className="lg:sticky lg:top-24">
        <label className="flex items-center gap-3 lg:hidden text-sm font-medium">
          <Sprout aria-hidden />
          Study
          <select
            className="min-w-0 grow rounded-xl bg-card border p-3"
            aria-label="Study navigation"
            value={section}
            onChange={(e) => router.push(root + "/" + e.target.value)}
          >
            {groups.map(([group, items]) => (
              <optgroup label={group} key={group}>
                {items.map(([key, title]) => (
                  <option value={key} key={key}>
                    {title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <nav
          aria-label="Study navigation"
          className="hidden lg:block space-y-5 rounded-2xl bg-card border p-3"
        >
          {groups.map(([group, items]) => (
            <section key={group}>
              <h2 className="px-3 mb-1 text-xs tracking-widest uppercase font-semibold text-muted-foreground">
                {group}
              </h2>
              {items.map(([key, label, I]) => (
                <Link
                  key={key}
                  href={root + (key ? "/" + key : "")}
                  aria-current={section === key ? "page" : undefined}
                  className="flex gap-3 items-center rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-accent aria-[current=page]:bg-teal-900 aria-[current=page]:text-white motion-safe:transition-colors"
                >
                  <I size={17} />
                  {label}
                </Link>
              ))}
            </section>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 space-y-5 [overflow-wrap:anywhere] [&_a:focus-visible]:outline-2 [&_label]:text-sm [&_label]:font-medium [&_label]:space-y-1.5 [&_input]:accent-teal-700 [&_summary]:font-medium [&_select]:max-w-full [&_fieldset]:min-w-0">
        <nav
          aria-label="Breadcrumb"
          className="flex gap-2 items-center text-sm text-muted-foreground"
        >
          <Link href="/workspace">Dashboard</Link>
          <ChevronRight size={14} />
          <Link href={root + (section ? "/" + section : "")}>{name}</Link>
        </nav>
        <header className="flex items-start gap-4">
          <span className="rounded-2xl bg-teal-100 text-teal-900 p-3">
            <Icon />
          </span>
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              {title}
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              {results
                ? "Review your answers, explanations and next steps."
                : intros[section]}
            </p>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
