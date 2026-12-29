import { records } from "../../../lib/garden/export.mjs";
import { gemini } from "../../../lib/garden/ai.mjs";
import { sendConfidence, sendOutcome } from "@/lib/aiBrainClient";
import { pythonCourse } from "../../../lib/file-courses/service";
import { currentUser } from "@/lib/session";
import { database } from "../../../lib/auth/database.mjs";
import { garden, Problem } from "../../../lib/garden/service.mjs";
const respond = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(request) {
  try {
    const user = await currentUser();
    if (!user) return respond({ error: "Sign in to continue" }, 401);
    if (
      request.headers.get("content-type")?.split(";")[0] !== "application/json"
    )
      throw new Problem("Expected JSON", 415);
    const raw = await request.text();
    if (Buffer.byteLength(raw) > 1400000)
      throw new Problem("Request too large", 413);
    let input;
    try {
      input = JSON.parse(raw);
    } catch {
      throw new Problem("Invalid JSON");
    }
    let grade;
    const data = await garden(database, user, input, {
      course: pythonCourse,
      model: process.env.GEMINI_API_KEY ? gemini : null,
      signal: request.signal,
      onGrade: (value) => {
        grade = value;
      },
    });
    if (
      grade &&
      process.env.AI_BRAIN_BASE_URL &&
      process.env.AI_BRAIN_SERVICE_KEY
    ) {
      const ref = { sourceType: "LMS_QUIZ", externalRefId: grade.concept };
      await Promise.allSettled([
        sendConfidence({
          ...ref,
          confidenceScore: grade.confidence,
          quizScore: grade.correct ? 100 : 0,
        }),
        sendOutcome({
          ...ref,
          outcomeType: grade.correct ? "PASSED" : "FAILED",
          attempts: 1,
        }),
      ]);
    }
    return respond({ data });
  } catch (error) {
    return error instanceof Problem
      ? respond({ error: error.message }, error.status)
      : respond(
          { error: "Unable to save or load your work. Please retry." },
          500,
        );
  }
}

export async function GET(request) {
  const user = await currentUser();
  const owner = Number(user?.id);
  if (!Number.isSafeInteger(owner) || owner < 1)
    return respond({ error: "Sign in first" }, 401);
  const format = new URL(request.url).searchParams.get("export");
  if (!["csv", "json"].includes(format))
    return respond({ error: "Choose JSON or CSV" }, 400);
  const it = records(database, owner, format === "csv"),
    encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      async pull(controller) {
        const { value, done } = await it.next();
        if (done) controller.close();
        else controller.enqueue(encoder.encode(value));
      },
      cancel() {
        return it.return();
      },
    }),
    {
      headers: {
        "Content-Type":
          format === "csv" ? "text/csv;charset=utf-8" : "application/json",
        "Content-Disposition": "attachment; filename=knowgrow." + format,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
