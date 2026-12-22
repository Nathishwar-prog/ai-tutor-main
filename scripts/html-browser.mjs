// Run after npm run build with HTML_SMOKE=1 against a seeded development DB.
import "dotenv/config";
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { database as db } from "../lib/auth/database.mjs";
import { issueSession } from "../lib/auth/session.mjs";
import next from "next";
if (process.env.HTML_SMOKE !== "1")
  throw Error("Opt in to the temporary learner fixture with HTML_SMOKE=1");
const dev = process.env.MONACO_DEV === "1";
const editorOnly = dev || process.env.MONACO_ONLY === "1";
process.env.NODE_ENV = dev ? "development" : "production";
const app = dev ? null : next({ dev: false, hostname: "localhost" });
await app?.prepare();
const server = app ? createServer(app.getRequestHandler()) : null;
if (server) await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = dev
  ? "http://localhost:3000"
  : "http://127.0.0.1:" + server.address().port;
const email = "lab-" + randomUUID() + "@example.invalid";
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
  const errors = [];
  page.on("console", (message) => {
    if (/Failed to parse URL|htmlWorker.js.*failed/i.test(message.text()))
      errors.push(message.text());
  });
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.log(err.message.slice(0, 130));
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && !r.url().endsWith("/api/html-lab"))
      console.log(r.status(), new URL(r.url()).pathname);
  });

  const button = (name) => page.getByRole("button", { name, exact: true });
  if (editorOnly) {
    const { default: courseContent } = await import("../lib/html/course.mjs");
    await page.route("**/api/enroll-course?courseId=html-studio", (route) =>
      route.fulfill({
        json: {
          success: true,
          data: {
            courses: { cid: "html-studio", name: "Test lab", courseContent },
            enrollCourse: { completedChapters: [] },
          },
        },
      }),
    );
    await page.route("**/api/html-lab?chapter=*", (route) =>
      route.fulfill({ json: { success: true, data: { code: null } } }),
    );
    await page.goto(origin + "/course/html-studio");
  } else {
    await page.goto(origin + "/course/html-studio/roadmap");
    await button("Enroll to start").click();
    await page.getByRole("link", { name: "Start course" }).click();
  }
  await page.locator(".monaco-editor").first().waitFor();
  await page.getByText("How it works", { exact: true }).waitFor();
  const theme = page.getByRole("combobox", { name: "Theme" });
  await theme.selectOption("vs");
  await theme.selectOption("monokai");
  await page.waitForFunction(
    () =>
      getComputedStyle(
        document.querySelector(".monaco-editor .monaco-editor-background"),
      ).backgroundColor === "rgb(39, 40, 34)",
  );
  const widths = async () => {
    for (const width of [1440, 1024, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(400);
      const metrics = await page.evaluate(() => [
        document.body.scrollWidth,
        ...[
          ...document.querySelectorAll("main,article,section[data-topic]"),
        ].map((el) => el.scrollWidth - el.clientWidth),
      ]);
      console.log(width, metrics);
      assert(metrics[0] <= width && metrics.slice(1).every((x) => x < 2));
    }
  };
  await page.screenshot({ path: ".next/setup.png" });
  await page.locator('pre[aria-label="Example HTML"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".next/example.png" });
  await widths();
  const replace = async (code) => {
    await page
      .locator(".monaco-editor .view-lines")
      .first()
      .click({ position: { x: 10, y: 10 } });
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Backspace");
    await page.keyboard.insertText(code);
    assert.equal(
      await page.evaluate(() =>
        window.StudioMonaco.editor.getModels()[0].getValue(),
      ),
      code,
    );
  };
  await replace("<");
  await page.keyboard.press("Control+Space");
  await page
    .locator(".suggest-widget.visible")
    .getByText("a", { exact: true })
    .first()
    .waitFor();
  assert(
    page
      .workers()
      .some((w) => w.url() === origin + "/monaco/studio/html.worker.js"),
    "Expected a standalone same-origin HTML worker",
  );
  await page.keyboard.press("Escape");
  console.log(
    "Verified Monokai background and worker-provided HTML tag suggestions",
  );
  if (editorOnly) {
    await replace("<h1>Live preview</h1>");
    await page.getByRole("heading", { name: "Live preview" }).waitFor();
    await button("Next lesson").click();
    await page.getByRole("heading", { name: "Tags and nesting" }).waitFor();
    await page.locator(".monaco-editor").first().waitFor();
    await replace("<");
    await page.keyboard.press("Control+Space");
    await page
      .locator(".suggest-widget.visible")
      .getByText("a", { exact: true })
      .first()
      .waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Verified preview and suggestions after remount",
      dev ? "development" : "production",
    );
  } else {
    await replace("<script></script>");
    await page.getByText("This lab does not support <script>.").waitFor();
    await button("Check & save").click();
    await page
      .getByText("Not saved. This lab does not support <script>.")
      .waitFor();
    await replace("<h1>My field guide</h1>");
    await button("Check & save").click();
    await page.getByText("Passed!", { exact: false }).first().waitFor();
    await page.reload();
    await page.getByText("Restored your last checked attempt.").waitFor();
    await page.locator(".monaco-editor .view-lines").first().waitFor();
    assert.match(
      await page.locator(".monaco-editor .view-lines").first().innerText(),
      /My\s+field\s+guide/,
    );
    await button("Next lesson").click();
    await page.getByText("Tags and nesting", { exact: true }).last().waitFor();
    await page.locator(".monaco-editor").first().waitFor();
    await replace("<p>Bring your map.</p>");
    await button("Check & save").click();
    await page.getByText("Attempt saved.", { exact: false }).waitFor();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(origin + "/course/html-studio?chapter=13");
    await page.locator(".monaco-editor").first().waitFor();
    await button("<section>").click();
    assert.equal(
      await button("<section>").getAttribute("aria-pressed"),
      "true",
    );
    await page.locator("section[data-topic]").scrollIntoViewIfNeeded();
    await page.screenshot({ path: ".next/practice.png" });
    await widths();
    await page
      .getByRole("link", { name: "Roadmap", exact: true })
      .last()
      .click();
    await page.getByText("1 of 14 chapters complete").waitFor();
    const stored = (
      await db.query(
        "SELECT chapter,code,passed_at FROM html_attempts WHERE user_id=$1 ORDER BY chapter",
        [id],
      )
    ).rows;
    assert.equal(stored.length, 2);
    assert(stored[0].passed_at);
    assert.equal(stored[0].code, "<h1>My field guide</h1>");
    assert.equal(stored[1].passed_at, null);
    assert.equal(stored[1].code, "<p>Bring your map.</p>");
    assert.deepEqual(errors, []);
    console.log(
      "Verified enrollment, Monaco editing, saved progress, draft, project layout and roadmap",
    );
  }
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
      await tx.query('DELETE FROM achievements WHERE "userId"=$1', [id]);
      await tx.query("DELETE FROM users WHERE id=$1 AND email=$2", [id, email]);
    });

  await app?.close();
}
