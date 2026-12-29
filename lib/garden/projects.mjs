import { z } from "zod";
import { reserveJob } from "./ai.mjs";
export const steps = [
  [
    "Design",
    "Define a problem",
    "Describe a real situation where the concept matters. Identify a user and a measurable goal.",
    "Who needs this?",
    "State the input and the expected result.",
  ],
  [
    "Design",
    "Predict an outcome",
    "Give a worked example with a prediction and explain the rule you used.",
    "Choose a simple input.",
    "Show the steps leading to your prediction.",
  ],
  [
    "Build",
    "Create a solution",
    "Write a procedure, a code sample or a link to a prototype demonstrating your example.",
    "Start with the smallest useful version.",
    "Use your prediction as a test case.",
  ],
  [
    "Build",
    "Test a boundary",
    "Describe an edge case and compare its observed outcome against expectations.",
    "Try an empty or extreme input.",
    "Explain what you would change if the test fails.",
  ],
];
const id = z.string().uuid(),
  base = { concept: id, step: z.number().int().min(0).max(3) };
export const projectOps = {
  work: z
    .object({
      ...base,
      text: z.string().max(12000),
      submit: id.optional(),
      checks: z.array(z.boolean()).length(2).optional(),
    })
    .strict(),
  workHint: z
    .object({ ...base, level: z.number().int().min(1).max(2) })
    .strict(),
  critique: z
    .object({ ...base, submit: id, consent: z.literal(true) })
    .strict(),
};
export async function project({
  a,
  action,
  query,
  one,
  options,
  Problem,
  clock,
}) {
  const link = await one(
    "SELECT c.name,l.concept,l.source,l.version,l.excerpt FROM garden_concepts c JOIN garden_links l ON c.owner=l.owner AND c.id=l.concept JOIN garden_sources s ON l.owner=s.owner AND l.source=s.id AND l.version=s.version WHERE c.owner=$1 AND c.id=$2 AND c.confirmed AND NOT s.archived ORDER BY l.source LIMIT 1",
    a.concept,
  );
  const args = [a.concept, a.step];
  await query(
    "INSERT INTO garden_work(owner,concept,step) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
    ...args,
  );
  const { history, hints } = await one(
    "SELECT * FROM garden_work WHERE owner=$1 AND concept=$2 AND step=$3",
    ...args,
  );
  if (action === "workHint") {
    if (a.level > hints + 1) throw new Problem("Reveal the first hint first.");
    return one(
      "UPDATE garden_work SET hints=greatest(hints,$4) WHERE owner=$1 AND concept=$2 AND step=$3 RETURNING hints",
      ...args,
      a.level,
    );
  }
  const prior = history.find((x) => x.id === a.submit);
  if (action === "critique") {
    if (!prior || !options.model)
      throw new Problem("Feedback unavailable. Use self-review.");
    if (prior.ai) return prior;
    const job = await reserveJob(one, Problem, link, "project");
    return async (transaction) => {
      try {
        const { feedback } = z
          .object({ feedback: z.string().trim().min(1).max(1200) })
          .strict()
          .parse(
            await options.model(
              "Return JSON {feedback:string}. Compare the submission with the task and source. Suggest one concrete revision. Do not open links, run code or claim verification.",
              {
                task: steps[a.step][2],
                source: link.excerpt,
                submission: prior.text,
              },
              AbortSignal.timeout(20000),
            ),
          );
        return transaction(async ({ query }) => {
          await query(
            "UPDATE garden_jobs SET status='ready' WHERE owner=$1 AND id=$2",
            job.id,
          );
          await query(
            "UPDATE garden_work SET history=jsonb_set(history,$4::text[],to_jsonb($5::text)) WHERE owner=$1 AND concept=$2 AND step=$3",
            ...args,
            [String(history.indexOf(prior)), "ai"],
            feedback,
          );
          return { feedback };
        });
      } catch {
        await transaction(({ query }) =>
          query(
            "UPDATE garden_jobs SET status='failed' WHERE owner=$1 AND id=$2",
            job.id,
          ),
        );
        throw new Problem(
          "Feedback failed. Your submission is saved. Retry when ready.",
          502,
        );
      }
    };
  }
  if (a.submit) {
    if (prior) {
      if (prior.text !== a.text)
        throw new Problem("Submission already saved.", 409);
      return prior;
    }
    if (
      !a.checks ||
      a.text.trim().length < 12 ||
      (/^https?:/i.test(a.text) && !/^https?:\/\/[^\s]+$/i.test(a.text))
    )
      throw new Problem(
        "Enter a complete example or a single web address and review both criteria.",
      );
    if (history.at(-1)?.text === a.text)
      throw new Problem("Revise your answer before submitting again.");
    history.push({
      id: a.submit,
      text: a.text,
      hints,
      checks: a.checks,
      at: clock.at,
    });
    await query(
      "UPDATE garden_tasks SET finished=$3,evidence=$4 WHERE owner=$1 AND activity=$2 AND finished IS NULL AND day=$5",
      "work:" + a.concept + ":" + a.step,
      clock.at,
      JSON.stringify({ type: "submission", id: a.submit }),
      clock.day,
    );
  }
  await query(
    "UPDATE garden_work SET draft=$4,history=$5 WHERE owner=$1 AND concept=$2 AND step=$3",
    ...args,
    a.text,
    JSON.stringify(history),
  );
  return { saved: true };
}
