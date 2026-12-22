import "dotenv/config";
import { readFile } from "node:fs/promises";
import { database } from "../lib/auth/database.mjs";
import { prune } from "../lib/file-courses/store.mjs";
const action = process.argv[2];
if (!["migrate", "prune"].includes(action))
  throw Error("Specify migrate or prune");
await database.transaction(async (tx) => {
  if (action === "migrate") {
    const sql = await readFile(
      new URL("../drizzle/0007_file_courses.sql", import.meta.url),
      "utf8",
    );
    for (const statement of sql.split(";").filter((s) => s.trim()))
      await tx.query(statement);
    for (const name of [
      "enrollments",
      "progress",
      "drafts",
      "attempts",
      "xp",
      "events",
    ])
      await tx.query("SELECT user_id,course_id FROM file_" + name + " LIMIT 0");
  } else await prune(tx);
});
console.log("File course database operation verified", action);
