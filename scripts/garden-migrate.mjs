import "dotenv/config";
import { readFile } from "node:fs/promises";
import { database } from "../lib/auth/database.mjs";
const sql =
  (await readFile(
    new URL("../drizzle/0008_garden.sql", import.meta.url),
    "utf8",
  )) +
  "\n" +
  (await readFile(
    new URL("../drizzle/0009_study.sql", import.meta.url),
    "utf8",
  )) +
  "\n" +
  (await readFile(
    new URL("../drizzle/0010_tools.sql", import.meta.url),
    "utf8",
  ));
await database.transaction(async (tx) => {
  for (const stmt of sql.split(";").filter((x) => x.trim()))
    await tx.query(stmt);
  for (const [, name] of sql.matchAll(
    /CREATE TABLE IF NOT EXISTS (garden_\w+)/g,
  ))
    await tx.query("SELECT owner FROM " + name + " LIMIT 0");
});
console.log("Garden migration verified");
