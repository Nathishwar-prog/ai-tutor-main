import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { drizzle } from "drizzle-orm/pglite";
export async function serve(db, model) {
  const dir = resolve(".next-dev/garden-qa");
  process.env.NODE_ENV = "production";
  Object.assign(process.env, {
    DATABASE_URL: "postgres://demo:demo@127.0.0.1:1/isolated",
    NEXT_PUBLIC_DATABASE_URL: "",
    AUTH_SECRET: randomBytes(40).toString("hex"),
    GEMINI_API_KEY: "synthetic",
    OPENROUTER_API_KEY: "",
    RESEND_API_KEY: "",
    AUTH_LOCAL_MAIL: "false",
    AI_BRAIN_SERVICE_KEY: "",
    AI_BRAIN_BASE_URL: "",
    NEXT_TELEMETRY_DISABLED: "1",
  });
  process.gardenQA = db;
  process.gardenORM = drizzle(db);
  process.gardenModel = model;
  const next = (await import("next")).default;
  const app = next({ dev: false, dir, hostname: "127.0.0.1" });
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  await new Promise((ok, fail) =>
    server.once("error", fail).listen(0, "127.0.0.1", ok),
  );
  const origin = "http://127.0.0.1:" + server.address().port;
  process.env.AUTH_ORIGIN = origin;
  return {
    origin,
    async stop() {
      server.closeAllConnections();
      server.close();
      await app.close();
    },
  };
}
