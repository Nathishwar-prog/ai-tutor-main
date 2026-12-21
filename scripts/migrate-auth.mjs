import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";
import "dotenv/config";

const sql = neon(process.env.DATABASE_URL);
const migration = await readFile(new URL("../drizzle/0002_auth.sql", import.meta.url), "utf8");
const statements = migration.split(";").map(s => s.trim()).filter(Boolean);
await sql.transaction(statements.map(s => sql.query(s)));
const tables = await sql.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name LIKE 'auth_%'");
console.log("Authentication tables:", tables.map(row => row.table_name).join(", "));
