// Only the isolated QA copy substitutes a local database. No .env files copied.
import {
  cp,
  mkdir,
  writeFile,
  readFile,
  symlink,
  realpath,
} from "node:fs/promises";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
const dest = resolve(".next-dev/garden-qa");
await mkdir(dest, { recursive: true });
if ((await realpath(dest)) !== dest) throw Error("Invalid QA directory");
for (const name of [
  "@",
  "app",
  "config",
  "context",
  "lib",
  "content",
  "public",
  "scripts",
  "drizzle",
  "next.config.mjs",
  "proxy.js",
  "tsconfig.json",
  "postcss.config.mjs",
  "package.json",
]) {
  await cp(name, resolve(dest, name), {
    recursive: true,
    filter: (path) =>
      !path.includes("public/monaco") && !path.includes("public\\monaco"),
  });
}
try {
  await symlink(
    resolve("node_modules"),
    resolve(dest, "node_modules"),
    "junction",
  );
} catch (e) {
  if (e.code !== "EEXIST") throw e;
}
if (
  (await realpath(resolve(dest, "node_modules"))) !==
  (await realpath("node_modules"))
)
  throw Error("Unexpected dependencies");
const write = (path, text) => writeFile(resolve(dest, path), text);
await write(
  "lib/auth/database.mjs",
  "export const database={query:(...args)=>process.gardenQA.query(...args),transaction:fn=>process.gardenQA.transaction(fn)};",
);
await write(
  "config/db.jsx",
  "export const db=new Proxy({},{get:(_,k)=>process.gardenORM[k]});",
);
const api = "app/api/garden/route.js";
const config = await readFile("next.config.mjs", "utf8");
await write(
  "next.config.mjs",
  config.replace(
    "const nextConfig = {",
    "const nextConfig = {outputFileTracingRoot:process.cwd(),",
  ),
);
await write(
  api,
  (await readFile(api, "utf8")).replace(
    "process.env.GEMINI_API_KEY ? gemini : null",
    "process.gardenModel",
  ),
);
const result = spawnSync(
  process.platform === "win32" ? "npm.cmd" : "npm",
  ["run", "build"],
  {
    cwd: dest,
    shell: process.platform === "win32",
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_TELEMETRY_DISABLED: "1",
      DATABASE_URL: "postgres://demo:demo@127.0.0.1:1/isolated",
      NEXT_PUBLIC_DATABASE_URL: "",
      GEMINI_API_KEY: "synthetic",
      OPENROUTER_API_KEY: "",
      RESEND_API_KEY: "",
    },
  },
);
process.exitCode = result.status ?? 1;
