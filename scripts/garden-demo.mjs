import { isolated, seed, reset } from "./garden-fixtures.mjs";
import { serve } from "./garden-local.mjs";
import { mkdir, realpath } from "node:fs/promises";
import { resolve } from "node:path";
const action = process.argv[2];
if (
  process.env.NODE_ENV === "production" ||
  process.env.VERCEL ||
  !["seed", "reset", "start"].includes(action)
)
  throw Error("Development only. Choose seed, reset or start.");
const path = resolve(".next-dev/garden-demo-data");
await mkdir(path, { recursive: true });
if ((await realpath(path)) !== path) throw Error("Unexpected demo location");
const db = await isolated(path);
if (action === "start") {
  const server = await serve(db, null);
  console.log("Local synthetic demo only", server.origin + "/sign-in");
  process.once("SIGINT", async () => {
    await server.stop();
    await db.close();
    process.exit();
  });
} else
  try {
    console.log(
      action === "seed"
        ? await seed(db, process.env.KG_DEMO_PASSWORD)
        : "Synthetic learners removed: " + (await reset(db)),
    );
  } finally {
    await db.close();
  }
