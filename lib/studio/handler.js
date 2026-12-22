import { currentUser } from "@/lib/session";
import { generate, tools } from "./ai.mjs";
const windows = new Map();
export function studioHandler(kind) {
  return async function POST(request) {
    const user = await currentUser();
    const fail = (error, status) =>
      Response.json({ success: false, error }, { status });
    if (!user) return fail("Sign in to use this tool.", 401);
    const tool = tools[kind];
    const parsed = tool.input.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      return fail("Check your topic, question count or input length.", 400);
    const key = user.id + ":" + kind;
    const now = Date.now();
    for (const [k, w] of windows) if (w.until < now) windows.delete(k);
    const window = windows.get(key) || { until: now + 30000, count: 0 };
    windows.set(key, window);
    if (++window.count > (kind === "quiz" ? 2 : 8))
      return fail(
        "Please wait " +
          Math.ceil((window.until - now) / 1000) +
          " seconds and retry.",
        429,
      );
    try {
      const value = await generate(kind, parsed.data, request.signal);
      return Response.json({ success: true, [tool.output]: value });
    } catch (e) {
      if (e.message === "quota")
        return fail("The AI service is busy. Try again in a minute.", 429);
      return fail(
        e.message === "format"
          ? "The AI returned an incomplete answer. Try again with a more specific topic."
          : "The AI service is unavailable. Your input is still here. Please retry.",
        503,
      );
    }
  };
}
