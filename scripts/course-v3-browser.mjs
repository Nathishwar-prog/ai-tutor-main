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
  throw Error(
    "Pass --temporary-fixture to create and clean up a test course and learner",
  );
const email = "lab-" + randomUUID() + "@example.invalid";
process.env.ADMIN_EMAILS = email;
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
  const doc = JSON.parse(
    (await import("node:fs"))
      .readFileSync("public/course-v3-example.json", "utf8")
      .trim(),
  );
  const cid = (doc.course.id = doc.course.slug = randomUUID());
  await page.goto(origin + "/admin/dashboard/courses");
  await page.getByText("Import course JSON").first().click();
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "test.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(doc)),
    });
  await page.getByText("Validate and save").click();
  await page.getByText("Course imported", { exact: true }).first().waitFor();
  const post = (url, data) =>
    page.evaluate(
      async ([url, data]) =>
        (
          await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(data),
          })
        ).status,
      [url, data],
    );
  assert.equal(await post("/api/admin/courses/import", doc), 409);
  assert.equal(await post("/api/admin/courses/import", {}), 400);
  assert.equal(await post("/api/enroll-course", { courseId: cid }), 200);
  await page.goto(origin + "/course/" + cid + "?chapter=0&topic=0");
  await page.locator(".monaco-editor").nth(1).waitFor();
  await page.locator(".monaco-editor").nth(1).click();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText("<h1>Hill</h1>");
  await page.getByText("Check my code").click();
  await page.getByText(/Task passed/).waitFor();
  await page.getByText("Mark complete").click();
  await page.getByText("Continue", { exact: true }).first().waitFor();
  await page.reload();
  await page.getByText(/Task passed/).waitFor();
  const result = await db.query(
    'SELECT state FROM course_progress_v3 JOIN "enrollCourse" e ON e.id=enrollment_id WHERE e.cid=$1 AND e."userEmail"=$2',
    [cid, email],
  );
  assert.deepEqual(result.rows[0].state.done, ["lesson-h1"]);
  assert.equal(
    result.rows[0].state.tasks["task-h1"].code.trim(),
    "<h1>Hill</h1>",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
    0,
  );
  console.log(
    "Verified import, duplicate rejection, validation, enrollment, Monaco, progress and reload",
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
      for (const table of ['"enrollCourse"', "user_activity"])
        await tx.query("DELETE FROM " + table + ' WHERE "userEmail"=$1', [
          email,
        ]);
      await tx.query('DELETE FROM courses WHERE "userEmail"=$1', [email]);
      await tx.query('DELETE FROM achievements WHERE "userId"=$1', [id]);
      await tx.query("DELETE FROM users WHERE id=$1 AND email=$2", [id, email]);
    });

  await app?.close();
}
