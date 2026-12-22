import { currentUser } from "@/lib/session";
import { database } from "../../../../lib/auth/database.mjs";
import { pythonCourse } from "../../../../lib/file-courses/service";
import {
  act,
  context,
  Invalid,
} from "../../../../lib/file-courses/actions.mjs";
import {
  configured,
  RunnerError,
} from "../../../../lib/file-courses/runner.mjs";
import { progress, insights } from "../../../../lib/file-courses/store.mjs";
const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function handle(req) {
  const user = await currentUser();
  if (!user) return json({ error: "Sign in to study this course." }, 401);
  try {
    const index = await pythonCourse(),
      ctx = context(user, index);
    if (req.method === "GET") {
      const state = await progress(database, ctx);
      if (new URL(req.url).searchParams.has("card"))
        return json({
          enrolled: !!state,
          title: index.c.title,
          description: index.c.description,
          xp: state?.xp,
        });
      return json({
        course: index.overview,
        state,
        runner: configured(),
        analytics: state ? await insights(database, ctx, index) : [],
      });
    }
    const raw = await req.text();
    if (raw.length > 600000)
      return json({ error: "Submission too large" }, 413);
    const body = JSON.parse(raw);
    return json(await act(database, user, index, body));
  } catch (e) {
    if (e instanceof Invalid) return json({ error: e.message }, 400);
    if (e instanceof RunnerError) return json({ error: e.message }, 503);
    if (e instanceof SyntaxError)
      return json({ error: "Invalid request" }, 400);
    return json({ error: "Course service unavailable. Please retry." }, 500);
  }
}
export const GET = handle,
  POST = handle;
