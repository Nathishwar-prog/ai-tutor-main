import { notFound } from "next/navigation";
import Study from "../Study";
export default async function StudyRoute({ params, searchParams }) {
  const { path } = await params;
  const [section, id, sub] = path;
  if (
    ![
      "search",
      "today",
      "goals",
      "projects",
      "knowledge",
      "concepts",
      "quizzes",
      "revision",
      "mistakes",
      "progress",
      "settings",
      "tutor",
    ].includes(section) ||
    path.length > 3 ||
    (id && !["knowledge", "concepts", "quizzes"].includes(section)) ||
    (sub && (section !== "quizzes" || sub !== "results"))
  )
    notFound();
  return (
    <Study
      section={section}
      id={id}
      results={!!sub}
      key={path.join("/") + JSON.stringify(await searchParams)}
    />
  );
}
