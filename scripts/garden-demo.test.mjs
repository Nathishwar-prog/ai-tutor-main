import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { isolated, seed, reset, accounts } from "./garden-fixtures.mjs";
import { garden } from "../lib/garden/service.mjs";
import { checkPassword } from "../lib/auth/credentials.mjs";

test("demo replay, real hashes, linked history, cold start and scoped reset", async (t) => {
  const db = await isolated();
  t.after(() => db.close());
  const now = () => new Date("2026-04-21T12:00Z"),
    password = randomUUID();
  await db.exec(
    "INSERT INTO users(name,email,age) VALUES ('Unrelated','reserved@example.invalid',32)",
  );
  await seed(db, password, now());
  const users = (
    await db.query(
      "SELECT user_id AS id,email,password_hash FROM auth_accounts ORDER BY user_id",
    )
  ).rows;
  assert.deepEqual(
    users.map((x) => x.email),
    accounts,
  );
  await checkPassword(password, users[0].password_hash);
  const home = (i) =>
    garden(db, users[i], { action: "home", days: 28 }, { now });
  const original = await home(0);
  assert.equal(original.demo, true);
  assert.equal(original.stats.total, 7);
  assert.equal(original.stats.reviews, 2);
  assert.equal(original.stats.mismatches, 1);
  assert.ok(original.concepts.some((c) => c.growth === "Growing"));
  assert.ok(original.concepts.some((c) => c.growth === "Seed"));
  assert.ok(original.plan.due.some((c) => c.state.due === original.plan.day));
  assert.ok(original.plan.due.some((c) => c.state.due < original.plan.day));
  assert.equal(original.sessions.filter((s) => !s.finished).length, 1);
  assert.equal((await home(1)).stats.total, 0);
  assert.equal(
    (
      await db.query(
        "SELECT count(*)::int n FROM garden_answers a JOIN garden_sessions s ON s.owner=a.owner AND s.id=a.session WHERE answered<started OR answered>finished",
      )
    ).rows[0].n,
    0,
  );
  await seed(db, password, now());
  assert.deepEqual(await home(0), original);
  const read = (i, action) => garden(db, users[i], { action }, { now });
  assert.ok((await read(2, "today")).calendar.some((d) => d.count));
  assert.equal((await read(3, "today")).policy.missed, 2);
  assert.equal((await read(4, "targets"))[0].shortfall, 0);
  assert.ok((await read(5, "targets"))[0].shortfall > 0);
  const extended = await home(5);
  assert.equal(extended.edges.length, 3);
  assert.equal(extended.documents.length, 1);
  assert.equal(extended.work.length, 2);
  assert.equal(extended.choices.length, 1);
  assert.equal(await reset(db), 6);
  assert.equal(await reset(db), 0);
  assert.deepEqual((await db.query("SELECT name FROM users")).rows, [
    { name: "Unrelated" },
  ]);
  assert.equal((await db.query("SELECT * FROM garden_answers")).rows.length, 0);
});
