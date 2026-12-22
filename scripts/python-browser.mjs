// Run after a production build against a migrated development database.
import "dotenv/config";
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { database as db } from "../lib/auth/database.mjs";
import { issueSession } from "../lib/auth/session.mjs";
import next from "next";
if (!process.argv.includes("--temporary-fixture"))
  throw Error("Pass --temporary-fixture to create and clean up a test learner");
const email = "lab-" + randomUUID() + "@example.invalid";

const dev = false;
process.env.NODE_ENV = dev ? "development" : "production";
const app = dev ? null : next({ dev: false, hostname: "localhost" });
await app?.prepare();
const server = app ? createServer(app.getRequestHandler()) : null;
if (server) await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = dev
  ? "http://localhost:3000"
  : "http://127.0.0.1:" + server.address().port;

let browser, id, page;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const token = await db.transaction(async (tx) => {
    const {
      rows: [user],
    } = await tx.query(
      'INSERT INTO users(name,email,age,"isOnboarded") VALUES ($1,$2,18,true) RETURNING id',
      ["Studio Test", email],
    );
    id = user.id;
    await tx.query(
      "INSERT INTO auth_accounts(user_id,email,password_hash) VALUES ($1,$2,$3)",
      [id, email, "disabled"],
    );
    return (await issueSession(tx, id, "Temporary course test", false)).token;
  });
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.context().addCookies([
    {
      name: dev ? "kg_session" : "__Host-kg_session",
      value: token,
      domain: new URL(origin).hostname,
      path: "/",
      secure: !dev,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  page.setDefaultTimeout(dev ? 90000 : 25000);

  page.on("pageerror", (e) => console.log(e.message.slice(0, 150)));
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url().split("?")[0]);
  });

  const course = JSON.parse(
    (await import("node:fs")).readFileSync(
      "content/courses/python.json",
      "utf8",
    ),
  ).course;
  const first = course.levels[0].chapters[0].lessons[0];
  const response = await browser.newContext();
  assert.equal(
    (await response.request.get(origin + "/api/learn/python")).status(),
    401,
  );
  await response.close();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(origin + "/course/python");
  await page.getByText("Enroll to start").click();
  await page.locator(".monaco-editor").first().waitFor();
  await page.locator(".monaco-editor").first().click();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText("print(42)");
  await page.getByText("Save draft", { exact: true }).first().click();
  await page.getByText("Draft saved").waitFor();
  await page.reload();
  await page.locator(".monaco-editor").first().waitFor();
  await page
    .locator(".monaco-editor")
    .first()
    .getByText("42", { exact: true })
    .first()
    .waitFor();
  for (const q of first.quiz.questions)
    for (const a of q.correctAnswers)
      await page
        .locator('input[name="' + q.id + '"]')
        .nth(q.options.findIndex((o) => o.letter === a))
        .check();
  await page.getByText("Submit answers").click();
  await page.getByText("100% · Passed").waitFor();
  await page.getByText("Next", { exact: true }).last().click();
  await page.waitForURL("**/py-chapter-01-assessment");
  await page.getByText("Submit answers").waitFor();
  await page.getByText("Next", { exact: true }).last().click();
  await page.waitForURL("**/py-lesson-002");
  await page.locator(".monaco-editor").first().waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(650);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
    0,
  );
  const overview = await (
    await page.request.get(origin + "/api/learn/python")
  ).json();
  assert.equal(overview.state.last_lesson, "py-lesson-002");
  assert.equal(overview.state.xp, first.quiz.experiencePoints);
  assert.equal(overview.course.outline.length, 87);
  const api = async (action, fields = {}) =>
    page.evaluate(
      async ({ action, fields, version }) => {
        const r = await fetch("/api/learn/python", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action,
            requestId: crypto.randomUUID(),
            version,
            ...fields,
          }),
        });
        return { status: r.status, data: await r.json() };
      },
      { action, fields, version: overview.course.version },
    );
  const task = { page: first.id, item: first.practicalTasks[0].id };
  assert.equal((await api("solution", task)).status, 400);
  if (!overview.runner)
    assert.equal(
      (await api("submit", { ...task, code: "print(1)" })).status,
      503,
    );
  assert.equal((await api("solution", task)).status, 400);
  for (const x of [
    course.miniProjects[0],
    course.finalProject,
    course.finalAssessment,
  ]) {
    const r = await api("open", { page: x.id });
    assert.equal(r.status, 200);
    assert.doesNotMatch(
      JSON.stringify(r.data),
      /correctAnswers|referenceImplementation|testCases|referenceSolution/,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Verified anonymous rejection, enrollment, Python Monaco draft reload, quiz score, XP, next lesson, resume and mobile layout",
  );
} catch (e) {
  console.log(
    page?.url(),
    (await page?.locator("body").innerText())?.slice(-550),
  );
  process.exitCode = 1;
  console.error(e.message || e.error?.message || e.type);
} finally {
  await browser?.close();
  server?.closeAllConnections();
  server?.close();

  if (id)
    await db.transaction(async (tx) => {
      await tx.query('DELETE FROM achievements WHERE "userId"=$1', [id]);
      await tx.query("DELETE FROM users WHERE id=$1 AND email=$2", [id, email]);
    });

  await app?.close();
}
