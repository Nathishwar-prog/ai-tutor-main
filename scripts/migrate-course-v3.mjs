import "dotenv/config";
import { database } from "../lib/auth/database.mjs";
import { readFile } from "node:fs/promises";
const sql = await readFile(
  new URL("../drizzle/0006_course_v3.sql", import.meta.url),
  "utf8",
);
await database.transaction(async (tx) => {
  for (const statement of sql.split(";").filter((x) => x.trim()))
    await tx.query(statement);
  await tx.query("SELECT cid,slug,document FROM course_documents LIMIT 0");
  await tx.query("SELECT enrollment_id,state FROM course_progress_v3 LIMIT 0");
});
console.log("Verified course documents and learner progress tables");
