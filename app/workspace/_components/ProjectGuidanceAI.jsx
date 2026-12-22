"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Route,
  LayoutDashboard,
  CalendarDays,
  Wallet,
  Layers3,
  Target,
  Flag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useRecommendationGate,
  RecommendationGateDialog,
} from "@/components/RecommendationGate";
import { StudioFrame, Choices, Status, post } from "./StudioFrame";
import ProjectGuidanceRenderer from "./ProjectGuidanceRenderer";
const ideas = [
  [
    CalendarDays,
    "Study planner",
    "Help students plan a week of study, track assignments and see overdue tasks.",
  ],
  [
    Wallet,
    "Expense tracker",
    "Help roommates split bills and see who owes whom at the end of each month.",
  ],
  [
    LayoutDashboard,
    "Portfolio",
    "Build a portfolio with case studies, a contact form and a filterable gallery.",
  ],
];
export default function ProjectGuidanceAI(props) {
  const router = useRouter(),
    gate = useRecommendationGate();
  const [description, setDescription] = useState(""),
    [technologies, setTechnologies] = useState(""),
    [skillLevel, setLevel] = useState("beginner"),
    [timeline, setTimeline] = useState("One week");
  const [result, setResult] = useState(null),
    [editing, setEditing] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function generate(level) {
    setError("");
    setBusy(true);
    try {
      const { guidance } = await post("project-guidance-ai", {
        description,
        technologies,
        skillLevel: level,
        timeline,
      });
      setResult(guidance);
      setEditing(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    if (busy || gate.isChecking || !description.trim()) return;
    const key = crypto.randomUUID();
    gate.checkGate({
      context: "PROJECT_GUIDANCE",
      currentContentId: key,
      targetContentId: key,
      onAllow: () => generate(skillLevel),
      onSimplify: () => {
        setLevel("beginner");
        generate("beginner");
      },
      onRevise: (topics) =>
        router.push(
          "/workspace/resources?revision=true&topics=" +
            encodeURIComponent(JSON.stringify(topics)),
        ),
    });
  }
  return (
    <StudioFrame
      {...props}
      title="Project guidance"
      subtitle="Turn an idea into a build plan you can test."
      icon={Route}
    >
      <div className="bg-gradient-to-br from-primary/[.045] to-background p-4 sm:p-7">
        <form
          onSubmit={submit}
          className={
            editing
              ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]"
              : "hidden"
          }
        >
          <fieldset
            className="min-w-0 space-y-6 rounded-2xl border bg-card p-4 shadow-xs sm:p-6"
            disabled={busy || gate.isChecking}
          >
            <div className="space-y-2">
              <label
                htmlFor="idea"
                className="text-xl font-semibold tracking-tight"
              >
                What are you building?
              </label>
              <p className="text-sm text-muted-foreground">
                Describe who will use it, their main problem and what success
                looks like.
              </p>
              <textarea
                required
                id="idea"
                className="min-h-36 w-full resize-y rounded-xl border bg-background p-4 text-sm leading-6"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={2000}
                placeholder="I want to help students organize assignments and see what’s due this week…"
              />
              <div className="flex flex-wrap gap-2">
                {ideas.map(([Icon, label, text]) => (
                  <Button
                    key={label}
                    variant="outline"
                    size="sm"
                    type="button"
                    className="rounded-full text-xs"
                    onClick={() => setDescription(text)}
                  >
                    <Icon />
                    {label}
                  </Button>
                ))}
              </div>
            </div>
            <Choices
              label="Your experience"
              values={{
                beginner: "Beginner",
                intermediate: "Intermediate",
                advanced: "Advanced",
              }}
              value={skillLevel}
              onChange={setLevel}
            />
            <Choices
              label="Time available"
              values={{
                "One weekend": "2 days",
                "One week": "1 week",
                "One month": "1 month",
                Flexible: "Flexible",
              }}
              value={timeline}
              onChange={setTimeline}
            />
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="stack">
                Preferred tools (optional)
              </label>
              <Input
                id="stack"
                className="h-11"
                value={technologies}
                onChange={(e) => setTechnologies(e.target.value)}
                maxLength={240}
                placeholder="React, Python, PostgreSQL"
              />
            </div>
          </fieldset>
          <aside className="space-y-4">
            <div className="lesson-grid space-y-6 rounded-2xl bg-[#092e29] p-6 text-white">
              <h2 className="text-xl font-semibold">Your project plan</h2>
              {[
                [Target, "First release", "Choose what to build first."],
                [
                  Layers3,
                  "Architecture",
                  "Understand how the tools fit together.",
                ],
                [Flag, "Milestones", "Track tasks and test each result."],
              ].map(([Icon, title, body]) => (
                <div key={title} className="flex items-start gap-3">
                  <Icon className="mt-1 size-5 shrink-0 text-teal-200" />
                  <div>
                    <strong className="text-sm">{title}</strong>
                    <p className="text-sm text-teal-100">{body}</p>
                  </div>
                </div>
              ))}
              <Button
                className="w-full bg-teal-200 text-teal-950 hover:bg-teal-100"
                disabled={gate.isChecking || busy || !description.trim()}
              >
                Build my plan
                <ArrowRight />
              </Button>
            </div>
            <Status
              error={error}
              busy={
                busy
                  ? "Planning milestones and tests…"
                  : gate.isChecking && "Checking recommendations…"
              }
            />
            {result && (
              <Button
                type="button"
                disabled={busy}
                variant="outline"
                onClick={() => setEditing(false)}
              >
                Return to plan
              </Button>
            )}
          </aside>
        </form>
        <RecommendationGateDialog
          open={gate.showGateDialog}
          onOpenChange={gate.closeGate}
          gateResult={gate.gateResult}
          onProceedAnyway={gate.handleProceedAnyway}
          onRevise={gate.handleRevise}
          onSimplify={gate.handleSimplify}
        />
        {result && (
          <div hidden={editing}>
            <ProjectGuidanceRenderer
              key={JSON.stringify(result)}
              guidance={result}
              edit={() => setEditing(true)}
            />
          </div>
        )}
      </div>
    </StudioFrame>
  );
}
