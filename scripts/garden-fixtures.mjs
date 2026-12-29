import { samplePDF } from "./garden-pdf.mjs";
import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { passwordHash } from "../lib/auth/credentials.mjs";
import { garden } from "../lib/garden/service.mjs";
import { shift } from "../lib/garden/schedule.mjs";
export const accounts = [
  "learner@knowgrow.example.invalid",
  "starter@knowgrow.example.invalid",
  ...["consistent", "returning", "exam", "limited"].map(
    (x) => x + "@knowgrow.example.invalid",
  ),
];
export async function isolated(path) {
  const db = new PGlite(path);
  if (
    !(
      await db.query(
        "SELECT to_regclass('public.garden_demo_identity') AS marker",
      )
    ).rows[0].marker
  ) {
    await db.transaction(async (tx) => {
      for (const file of (await readdir("drizzle"))
        .filter((f) => /^000[0-9]_.*sql$/.test(f))
        .sort()) {
        if (file.startsWith("0003"))
          await tx.exec(
            'CREATE TABLE IF NOT EXISTS user_activity(id serial PRIMARY KEY,"userEmail" varchar(255) NOT NULL,"actionType" varchar(100) NOT NULL,title varchar(500) NOT NULL,"entityId" varchar(255),"entityType" varchar(50),metadata json,"createdAt" timestamp NOT NULL DEFAULT now())',
          );
        await tx.exec(await readFile("drizzle/" + file, "utf8"));
      }
      await tx.exec(
        'ALTER TABLE "enrollCourse" ADD COLUMN IF NOT EXISTS "enrolledAt" timestamp DEFAULT now(), ADD COLUMN IF NOT EXISTS "lastActivityAt" timestamp DEFAULT now(); ALTER TABLE users ADD COLUMN IF NOT EXISTS "isOnboarded" boolean DEFAULT false; CREATE TABLE garden_demo_identity(owner integer PRIMARY KEY REFERENCES users ON DELETE CASCADE,email text UNIQUE NOT NULL);',
      );
    });
  }
  await db.exec(await readFile("drizzle/0009_study.sql", "utf8"));
  await db.exec(await readFile("drizzle/0010_tools.sql", "utf8"));
  return db;
}
const material = [
  [
    "JavaScript",
    "Array transformations",
    "map returns a new array containing the result of calling a function on each element. For example, [2, 3].map(n => n * 2) produces [4, 6]. The input still contains 2 and 3.",
    "What does [2,3].map(n => n * 2) return?",
    ["[4,6]", "[2,3]", "5"],
    "Each number is doubled independently and the results are collected in a new array.",
  ],
  [
    "Python",
    "List aliasing",
    "Assignment does not copy a Python list. If a = [1] and b = a, both names refer to the same object. After b.append(2), reading a gives [1, 2]. Use a.copy() to make a separate shallow copy.",
    "After b = a and b.append(2), what does a contain if it started as [1]?",
    ["[1, 2]", "[1]", "[2]"],
    "Both names point to one list, so the mutation is visible through either name.",
  ],
  [
    "JavaScript",
    "Block scope",
    "A variable declared with let inside a block belongs to that block. If the name is not defined anywhere else, reading it outside the block throws a ReferenceError.",
    "What happens after { let total = 4; } when an otherwise undeclared total is read outside?",
    ["ReferenceError", "4", "undefined"],
    "The binding ends at the closing brace. No outer binding exists.",
  ],
  [
    "Python",
    "Slice boundaries",
    "The end index of a slice is excluded. For example, 'mint'[1:3] includes positions 1 and 2, which gives 'in'.",
    "What is 'mint'[1:3]?",
    ["in", "int", "mi"],
    "Index 1 is i, index 2 is n, and index 3 is excluded.",
  ],
  [
    "Python",
    "Tuple immutability",
    "A tuple stores an ordered sequence. You can read an element by index, but you cannot replace an element with an assignment such as pair[0] = 3.",
    "Can tuple elements be reassigned by index?",
    ["No", "Yes"],
    "The tuple fixes its element references when it is created.",
  ],
];
export async function seed(db, password, now = new Date()) {
  return db.transaction(async (tx) => {
    const existing = await tx.query(
      "SELECT m.owner FROM garden_demo_identity m JOIN users u ON m.owner=u.id AND u.email=m.email JOIN auth_accounts a ON a.user_id=u.id AND a.email=m.email WHERE m.email =ANY($1::text[])",
      [accounts],
    );
    if (existing.rows.length === accounts.length) return "Already seeded";
    if (existing.rows.length)
      throw Error("Partial demo. Reset the isolated fixtures first.");
    const ids = [];
    for (const email of accounts) {
      const {
        rows: [{ id }],
      } = await tx.query(
        'INSERT INTO users(name,email,age,"isOnboarded") VALUES ($1,$2,20,true) RETURNING id',
        ["Demo " + email.split("@")[0], email],
      );
      ids.push(id);
      await tx.query(
        "INSERT INTO auth_accounts(user_id,email,password_hash) VALUES ($1,$2,$3)",
        [id, email, await passwordHash(password)],
      );
      await tx.query("INSERT INTO garden_demo_identity VALUES ($1,$2)", [
        id,
        email,
      ]);
    }
    for (const [i, owner] of ids.entries()) {
      if (i === 1) continue;
      const today = now.toISOString().slice(0, 10);
      let instant;
      const call = (action, values) =>
        garden(
          { transaction: (f) => f(tx) },
          { id: owner },
          { action, ...values },
          {
            now: () => instant || now,
            manual: (link, n) => {
              if (link.name === "Array transformations" && n > 0)
                return n === 1
                  ? {
                      prompt: "What does [3].map(n => n + 1) produce?",
                      options: ["[4]", "[3]"],
                      key: 0,
                      explanation: "The callback adds one to each entry.",
                    }
                  : {
                      prompt:
                        "After xs.map(n => n * 2), what remains in xs if it held [5]?",
                      options: ["[5]", "[10]"],
                      key: 0,
                      explanation:
                        "The new values are collected in a separate array.",
                    };
              const [, , , prompt, options, explanation] = material.find(
                (m) => m[1] === link.name,
              );
              return { prompt, options, explanation, key: 0 };
            },
          },
        );
      const topics = [];
      for (const [subject, name, body] of material) {
        const s = await call("subject", { name: subject });
        const note = await call("save", {
          subject: s.id,
          title: name + " · worked example",
          body,
        });
        const c = await call("confirm", {
          source: note.id,
          version: 1,
          name,
          excerpt: body,
        });
        topics.push({ concept: c.id, source: note.id });
      }
      const created = shift(today, -16) + "T08:00:00Z";
      await tx.query("UPDATE garden_versions SET created=$2 WHERE owner=$1", [
        owner,
        created,
      ]);
      await tx.query("UPDATE garden_sources SET updated=$2 WHERE owner=$1", [
        owner,
        created,
      ]);
      async function attempt(days, indices, answers, review = false) {
        const session = randomUUID();
        instant = new Date(shift(today, days) + "T09:00:00Z");
        let q = await call(
          review ? "review" : "start",
          review
            ? { session, short: true }
            : { session, concepts: indices.map((i) => topics[i].concept) },
        );
        const start = instant;
        for (const [choice, confidence] of answers) {
          instant = new Date(+instant + 60000);
          q = await call("answer", {
            session,
            question: q.current.id,
            choice,
            confidence,
          });
        }
        await tx.query(
          "UPDATE garden_sessions SET started=$3,finished=$4 WHERE owner=$1 AND id=$2",
          [owner, session, start, q.current ? null : instant],
        );
      }
      if (i === 5) {
        const [map, list, block, slice, tuple] = topics.map((x) => x.concept);
        await call("edge", {
          foundation: list,
          topic: slice,
          kind: "requires",
        });
        await call("edge", {
          foundation: slice,
          topic: tuple,
          kind: "requires",
        });
        await tx.query(
          "INSERT INTO garden_edges(owner,foundation,topic,kind,suggested) VALUES($1,$2,$3,'related',true)",
          [owner, map, block],
        );
        await attempt(-2, [1], [[1, 5]]);
        instant = now;
        await call("choose", { concept: block, feedback: "irrelevant" });
        for (const step of [0, 1])
          await call("work", {
            concept: list,
            step,
            submit: randomUUID(),
            text: step
              ? "Appending to the alias changes both views."
              : "A shared shopping list must show updates for both shoppers.",
            checks: [true, true],
          });
        await call("pdf", {
          name: "Functions.pdf",
          content: samplePDF().toString("base64"),
        });
      }
      if (i > 1) {
        const prefs = (await call("home", {})).prefs;
        await call("preferences", { ...prefs, minutes: i === 5 ? 2 : 6 });
        if (i === 2) {
          await attempt(-9, [0], [[0, 4]]);
          await attempt(-8, [0], [[0, 4]], true);
          await attempt(-6, [0], [[0, 5]], true);
          for (let n = -3; n < 0; n++) {
            instant = new Date(shift(today, n) + "T10:00Z");
            const p = await call("today", {});
            const task = await call("begin", { id: p.tasks[0].id });
            const q = await call("resume", { session: task.session });
            await call("answer", {
              session: q.id,
              question: q.current.id,
              choice: 0,
              confidence: 4,
            });
          }
        } else if (i === 3) {
          await attempt(-7, [1], [[1, 5]]);
          for (const n of [-5, -2]) {
            instant = new Date(shift(today, n) + "T10:00Z");
            await call("today", {});
          }
        } else
          await call("target", {
            id: randomUUID(),
            revision: 0,
            title: "Programming foundations exam",
            priority: 1,
            days: [0, 1, 2, 3, 4, 5, 6],
            deadline: shift(today, i === 5 ? 1 : 12),
            concepts: topics.map((t) => t.concept),
          });
        continue;
      }
      await attempt(-9, [0], [[0, 4]]);
      await attempt(-8, [0], [[0, 5]], true);
      await attempt(-6, [0], [[0, 4]], true);
      await attempt(
        -3,
        [1, 2],
        [
          [1, 5],
          [0, 2],
        ],
      );
      await attempt(-2, [2, 4], [[0, 4]]);
      await attempt(-1, [3], [[0, 3]]);
      await tx.query(
        "INSERT INTO garden_jobs(owner,source,version,concept,kind,status,created,result) VALUES($1,$2,1,$3,'tutor','ready',$4,$5)",
        [
          owner,
          topics[1].source,
          topics[1].concept,
          shift(today, -3) + "T10:00:00Z",
          JSON.stringify({
            fixture: true,
            mode: "explain",
            message: "Why did my first list change?",
            reply:
              "Think of two labels on the same box. Appending changes the contents. What changes if you assign b = a.copy() instead?",
          }),
        ],
      );
    }
    return "Seeded six synthetic learners";
  });
}
export async function reset(db) {
  return db.transaction(async (tx) => {
    const ids = (
      await tx.query(
        "SELECT m.owner FROM garden_demo_identity m JOIN users u ON u.id=m.owner AND m.email=u.email JOIN auth_accounts a ON a.user_id=u.id AND a.email=m.email WHERE m.email =ANY($1::text[])",
        [accounts],
      )
    ).rows;
    for (const { owner } of ids) {
      await tx.query('DELETE FROM achievements WHERE "userId"=$1', [owner]);
      await tx.query(
        "DELETE FROM users WHERE id=$1 AND email=ANY($2::text[])",
        [owner, accounts],
      );
    }
    return ids.length;
  });
}
