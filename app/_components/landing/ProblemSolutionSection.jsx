import { Route, MessagesSquare, ChartNoAxesCombined } from "lucide-react";

const benefits = [
  [Route, "A clear starting point", "Follow a syllabus built around your goal."],
  [MessagesSquare, "Help when you get stuck", "Ask your AI tutor about a tricky concept."],
  [ChartNoAxesCombined, "Progress you can see", "Check off chapters and revisit weak spots."],
];

export default function ProblemSolutionSection() {
  return (
    <section aria-label="Learning benefits" className="border-b bg-card">
      <div className="mx-auto grid max-w-7xl gap-7 px-5 py-10 sm:px-8 lg:grid-cols-3">
        {benefits.map(([Icon, title, description]) => (
          <div key={title} className="flex items-start gap-4">
            <Icon className="size-11 shrink-0 rounded-xl bg-primary/10 p-2.5 text-primary" />
            <div>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
