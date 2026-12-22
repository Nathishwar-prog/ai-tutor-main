import { z } from "zod";
export const configured = () =>
  !!(
    process.env.PYTHON_RUNNER_URL?.startsWith("https://") &&
    process.env.PYTHON_RUNNER_TOKEN
  );
export class RunnerError extends Error {}
const missing =
  "Python execution is unavailable. An administrator must configure the isolated Python runner. You can still save drafts.";
export async function run(payload) {
  if (!configured()) throw new RunnerError(missing);
  try {
    const response = await fetch(process.env.PYTHON_RUNNER_URL, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(45000),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + process.env.PYTHON_RUNNER_TOKEN,
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw Error();
    return await response.json();
  } catch {
    throw new RunnerError(
      "Python execution failed to connect. No attempt was recorded.",
    );
  }
}
const output = z.object({
  stdout: z.string().max(65536),
  stderr: z.string().max(65536),
  exitCode: z.number().int(),
  category: z
    .enum(["syntax", "runtime", "timeout", "memory", "output"])
    .nullable(),
});
function checked(schema, value) {
  const r = schema.safeParse(value);
  if (!r.success)
    throw new RunnerError(
      "Invalid execution response. No attempt was recorded.",
    );
  return r.data;
}
export async function exercise(runtime, t, code, execute = run) {
  const tests = t.testCases;
  const raw = await execute({
    mode: "stdio",
    runtime,
    files: { "main.py": code },
    cases: tests.map(({ id, stdin }) => ({ id, stdin })),
  });
  const results = checked(
    z.array(output.extend({ id: z.string() })).length(tests.length),
    raw,
  );
  const norm = (s) => s.replace(/\r\n/g, "\n");
  let category = null,
    correct = 0;
  const visible = [];
  tests.forEach((test, i) => {
    const r = results[i];
    if (test.id !== r.id) throw new RunnerError("Mismatched execution results");
    const ok =
      !r.category &&
      r.exitCode === test.expectedExitCode &&
      norm(r.stdout) === norm(test.expectedStdout) &&
      norm(r.stderr) === norm(test.expectedStderr);
    if (ok) correct++;
    else category ??= r.category || "output";
    if (test.visibility === "visible")
      visible.push({
        name: test.name,
        passed: ok,
        stdout: r.stdout,
        stderr: r.stderr,
      });
  });
  return {
    score: Math.floor((correct * 100) / tests.length),
    passed: correct === tests.length,
    result: { category, visible },
  };
}
export async function project(c, files, execute = run) {
  const p = c.finalProject,
    rules = p.validationRules;
  if (
    Object.keys(files).length !== rules.requiredPaths.length ||
    !rules.requiredPaths.every((x) => typeof files[x] === "string")
  )
    throw Error("Submit all required project files");
  const response = await execute({
    mode: "project",
    runtime: c.runtime,
    files,
    rules,
    criteria: p.acceptanceCriteria,
    rubric: p.rubric,
    trustedTests: p.referenceImplementation.files.filter((x) =>
      x.path.startsWith("tests/"),
    ),
  });
  const r = checked(
    z.object({
      tests: z.number().int().nonnegative(),
      failures: z.number().int().nonnegative(),
      errors: z.number().int().nonnegative(),
      checks: z.record(z.string(), z.boolean()),
      points: z.array(z.number().int().nonnegative()).length(p.rubric.length),
    }),
    response,
  );
  if (
    r.points.some((n, i) => n > p.rubric[i].points) ||
    p.acceptanceCriteria.some((x) => typeof r.checks[x.id] !== "boolean")
  )
    throw new RunnerError("Incomplete project evaluation");
  const score = r.points.reduce((a, b) => a + b, 0);
  const passed =
    r.tests >= rules.unitTestDiscovery.minimumTests &&
    !r.failures &&
    !r.errors &&
    score >= c.completionCriteria.finalProjectMinimumRubricScore &&
    p.acceptanceCriteria.every((x) => !x.mandatory || r.checks[x.id]);
  return {
    score,
    passed,
    result: {
      category: passed ? null : "project",
      tests: r.tests,
      failures: r.failures,
      errors: r.errors,
      points: r.points,
      criteria: p.acceptanceCriteria.map((x) => ({
        id: x.id,
        passed: r.checks[x.id],
      })),
    },
  };
}
