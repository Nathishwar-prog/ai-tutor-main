import "server-only";
import { database } from "../auth/database.mjs";
import { progress } from "./store.mjs";
import { pythonCourseInfo } from "../learning/progress.mjs";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { schema } from "./python";
import { indexCourse } from "./index.mjs";
async function load() {
  const bytes = await readFile(
    join(process.cwd(), "content/courses/python.json"),
  );
  const version = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
  return indexCourse(
    schema.parse(JSON.parse(bytes.toString("utf8"))).course,
    version,
  );
}
let cached: ReturnType<typeof load>;
export function pythonCourse() {
  return (cached ??= load().catch((e) => {
    cached = undefined;
    throw e;
  }));
}

export async function pythonEnrollment(userId: string) {
  const { overview } = await pythonCourse();
  const state = await progress(database, { user: userId, course: overview.id });
  return state ? pythonCourseInfo(overview, state) : null;
}
