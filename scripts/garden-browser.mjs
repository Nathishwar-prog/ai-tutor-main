import { samplePDF } from "./garden-pdf.mjs";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { isolated, seed, accounts } from "./garden-fixtures.mjs";
import { serve } from "./garden-local.mjs";
const db = await isolated();
const password = randomUUID();
await seed(db, password);
let fail = !process.env.KG_PHASE_ONLY;
const contexts = [];
const server = await serve(db, async (_, data) => {
  if (fail) {
    fail = false;
    throw Error("Synthetic outage");
  }
  contexts.push(data);
  if (data.submission) return { feedback: "Explain the observed output." };
  if (data.response)
    return {
      covered: [],
      missing: data.points.map((_, i) => i),
      concerns: [],
      uncertain: false,
    };
  if (data.mode) return { reply: "Synthetic tutor response for " + data.name };
  if (data.name)
    return {
      prompt: "Which planet has two moons?",
      options: ["Mars", "Venus"],
      key: 0,
      excerpt: "Mars has two moons",
      explanation: "Mars has two moons, Phobos and Deimos.",
    };
  return { name: "Martian moons", excerpt: "Mars has two moons" };
});
let browser, page;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const { origin } = server;
  async function login(i, width) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    await p.route("**/*", (r) =>
      r.request().url().startsWith(origin) ? r.continue() : r.abort(),
    );
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) =>
      console.log("Page error", e.message.slice(0, 150)),
    );
    const auth = await p.request.post(origin + "/api/auth", {
      headers: { origin },
      data: { action: "login", email: accounts[i], password },
    });
    assert.equal(auth.status(), 200, "login");
    return p;
  }
  page = await login(1, 1440);
  const base = origin + "/workspace/garden";
  const visit = async (path = "") => {
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    await page.locator("main fieldset").first().waitFor();
  };
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  const click = (name) => button(name).click();
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const fill = (label, value) =>
    page
      .getByLabel(label, { exact: label !== "Note content" })
      .first()
      .fill(value);
  const shot = async (name) => {
    await page.screenshot({
      path: ".next-dev/" + name + ".png",
      fullPage: true,
    });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      true,
      "overflow " + name,
    );
  };
  await visit("/knowledge");
  await see("Add a subject to start writing.");
  await shot("library-empty");
  const enable = () => page.getByLabel(/Enable Gemini/).check();
  const json = async (who, data) => {
    const res = await who.request.post(origin + "/api/garden", {
      headers: { origin },
      data,
    });
    return { status: res.status(), data: (await res.json()).data };
  };
  const home = async () => (await json(page, { action: "home" })).data;
  const answer = async (choice, confidence) => {
    await page.locator('input[name="choice"]').nth(choice).check();
    await page
      .locator('input[name="confidence"]')
      .nth(confidence - 1)
      .check();
    await click("Submit answer");
  };
  let source = randomUUID();
  if (!process.env.KG_PHASE_ONLY) {
    await fill("New subject", "Astronomy");
    await click("Add subject");
    await click("New note");
    await fill("Title", "Mars field notes");
    await fill("Note content", "Mars has two moons.");
    await click("Save note");
    await see("Version 1");
    await fill("Title", "Martian satellites");
    await fill("Note content", "Mars has two moons, Phobos and Deimos.");
    await click("Save note");
    await see("Version 2");
    await page.reload();
    assert.equal(
      await page.getByLabel("Note content").inputValue(),
      "Mars has two moons, Phobos and Deimos.",
    );
    source = page.url().split("/").at(-1);
    await click("Close");
    await fill("Search notes", "Deimos");
    await click("Search notes");
    await see("Search results");
    await click("Archive note");
    await see("Library updated");
    assert.equal((await home()).recent.length, 0);
    await page.locator('[name="archived"]').check();
    await click("Search notes");
    await click("Restore note");
    await see("Library updated");
    await click("Martian satellites");
    console.log("A save edit refresh search archive restore passed");
    await enable();
    await click("Suggest concept");
    await page.getByText(/AI could not return/).waitFor();
    await click("Retry");
    await page.getByLabel("Suggested concept").waitFor();
    await click("Confirm and link");
    await see("Supporting sources");
    const concept = page.url().split("/").at(-1);
    assert.equal(
      (await json(page, { action: "read", id: source })).data.related[0].id,
      concept,
    );
    await enable();
    await click("Generate question");
    await click("Start AI question");
    await see("Which planet has two moons?");
    const session = page.url().split("/").at(-1);
    const state = (await json(page, { action: "resume", session })).data;
    assert.equal(state.current.key, undefined);
    await answer(1, 5);
    await see("Quiz complete · 0/1");
    assert.ok(page.url().endsWith("/results"));
    await page.reload();
    await see("Correct answer · Mars");
    await visit("/mistakes");
    await see("Possible misconception · high confidence");
    await shot("mistakes");
    const duplicate = {
      action: "answer",
      session,
      question: state.current.id,
      choice: 1,
      confidence: 5,
    };
    assert.equal((await json(page, duplicate)).status, 200);
    assert.equal((await home()).stats.total, 1);
    await click("Review with tutor");
    await enable();
    await click("Explain my mistake");
    await see("Synthetic tutor response for Martian moons");
    assert.equal(contexts.at(-1).mistake.chosen, "Venus");
    assert.equal(contexts.at(-1).name, "Martian moons");
    await click("Start viva");
    await page
      .getByText("Synthetic tutor response for Martian moons", { exact: true })
      .nth(1)
      .waitFor();
    await page.reload();
    await see("viva");
    assert.equal((await home()).stats.total, 1);
    await visit("/mistakes");
    await click("Practice again");
    await answer(0, 2);
    await page.getByText(/Quiz complete/).waitFor();
    assert.ok(
      (await json(page, { action: "history" })).data.some(
        (q) => q.session === session,
      ),
    );
    console.log(
      "B/D/F concept, mocked generation recovery, grading, duplicate, notebook, viva and retry passed",
    );

    page = await login(0, 390);
    assert.equal(
      (await json(page, { action: "read", id: source })).status,
      404,
    );
    assert.equal(
      (await json(page, { action: "archive", id: source, archived: true }))
        .status,
      404,
    );
    assert.equal((await json(page, { action: "resume", session })).status, 404);
    await visit();
    await see("Tuple immutability");
    const planted = await home();
    for (const c of planted.concepts) {
      const plant = page
        .getByRole("button")
        .filter({ hasText: c.name })
        .first();
      assert.ok((await plant.textContent()).includes(c.growth));
    }
    await shot("garden-mobile");
    await button("3D garden").press("Enter");
    await see("List view");
    await shot("plot-mobile");
    await page
      .getByRole("combobox", { name: "Study navigation" })
      .selectOption("quizzes");
    await page
      .getByRole("button", { name: /^Resume/ })
      .first()
      .click();
    await page.getByText(/Can tuple/).waitFor();
    await page.reload();
    await answer(0, 4);
    await see("Quiz complete · 2/2");
    await shot("results-mobile");
    await visit("/quizzes");
    await page.locator('input[name="concept"]').nth(0).check();
    await page.locator('input[name="concept"]').nth(1).check();
    await click("Start quiz");
    await answer(1, 4);
    await click("Next question");
    await page.reload();
    await page.getByText(/1 of 2 answered/).waitFor();
    await answer(0, 3);
    await page.getByText(/Quiz complete/).waitFor();
    console.log(
      "C/H multi-question refresh, resume, results and two-owner checks passed",
    );

    await see("By concept");
    await visit("/quizzes");
    await page.getByLabel("Exercise type").selectOption("teach");
    await click("Start written practice");
    await click("Reveal hint");
    await see("1 hint used · Ungraded");
    await page.reload();
    await fill("Your explanation", "I need to revisit this example.");
    await click("Compare answer");
    await see("Expected points");
    await page.getByLabel(/Share my response/).check();
    await click("Get AI feedback");
    await see("Possibly missing");
    await shot("teach-mobile");
    console.log("Teach-back and concept summary passed");
    await visit("/revision");
    await shot("revision-mobile");
    const before = await home();
    assert.ok(before.plan.due.length > 0);
    await click("Restart with one question");
    await answer(0, 4);
    await page.getByText(/Quiz complete/).waitFor();
    const after = await home(),
      reviewed = after.concepts.find(
        (c) => c.id === before.plan.due[0].concept,
      );
    assert.ok(reviewed.state.due > before.plan.day);
    assert.ok(reviewed.state.reason);
    assert.equal(after.stats.reviews, before.stats.reviews + 1);
    await see("Next review · " + reviewed.state.due);
    const evidence = await db.query(
      "SELECT state FROM garden_events WHERE concept=$1 ORDER BY seq DESC LIMIT 1",
      [reviewed.id],
    );
    assert.equal(evidence.rows[0].state.reason, reviewed.state.reason);
    assert.equal(evidence.rows[0].state.due, reviewed.state.due);
    await visit("/concepts/" + reviewed.id);
    await page
      .getByText(reviewed.state.reason, { exact: false })
      .first()
      .waitFor();
    await visit("/progress");
    await see(after.stats.right_count + "/" + after.stats.total);
    await shot("progress-mobile");
    await click("Show 28 days");
    await page.getByText(/last 28 days/).waitFor();
    await visit("/settings");
    await page.locator('[name="zone"]').selectOption("Asia/Kolkata");
    await page.getByLabel("In-app reminders").check();
    await click("Save preferences");
    await see("Preferences saved");
    await page.reload();
    assert.equal(
      await page.locator('[name="zone"]').inputValue(),
      "Asia/Kolkata",
    );
    await page.getByLabel("In-app reminders").uncheck();
    await click("Save preferences");
    await see("Preferences saved");
    assert.equal((await home()).prefs.reminders, false);
    await shot("settings-mobile");
    await page.setViewportSize({ width: 1440, height: 900 });
    await visit();
    await shot("garden-desktop");
    await page
      .getByRole("button")
      .filter({ hasText: "List aliasing" })
      .first()
      .click();
    await click("Open tutor");
    await page.getByText(/Example conversation/).waitFor();
    await shot("tutor-demo");
    const dashboard = await page.request.get(origin + "/api/dashboard");
    assert.equal(dashboard.status(), 200);
    assert.deepEqual(
      (await dashboard.json()).data.garden.stats,
      (await home()).stats,
    );
    await page.goto(origin + "/workspace");
    await page
      .getByText("Knowledge Garden →", { exact: true })
      .first()
      .waitFor();
    await page.getByRole("link", { name: "View progress" }).first().waitFor();
    await page.screenshot({ path: ".next-dev/dashboard.png" });
    console.log(
      "E/G/I due review, progress, dashboard, mobile, preference and opt-out checks passed",
    );

    page = await login(3, 390);
    await visit("/today");
    await page
      .getByText(/Welcome back/)
      .first()
      .waitFor();
    await click("Restart with 5 minutes");
    await see("Restore daily budget");
    await shot("restart-mobile");
    await click("Start");
    await answer(0, 4);
    await page.getByText(/Quiz complete/).waitFor();
    await visit("/today");
    assert.equal((await json(page, { action: "today" })).data.completed, 1);
    await visit("/progress");
    await see("Weekly report");
    await page
      .getByText(/^1 of [0-9]+$/)
      .first()
      .waitFor();
    console.log("Recovery and weekly evidence passed");
    page = await login(4, 1440);
    await visit("/settings");
    await fill("Daily minutes", "3");
    await click("Save preferences");
    await see("Preferences saved");
    await visit("/goals");
    await click("New goal");
    await fill("Goal title", "Weekend checkpoint");
    const day = (await home()).plan.day;
    const deadline = (n) =>
      new Date(Date.parse(day) + 86400000 * n).toISOString().slice(0, 10);
    await fill("Target date", deadline(4));
    await page.locator('input[name="topic"]').first().check();
    await click("Save goal");
    await see("Weekend checkpoint");
    await visit("/today");
    await shot("today-desktop");
    const plan = (await json(page, { action: "today" })).data;
    assert.equal(plan.tasks.length, 1);
    assert.match(plan.tasks[0].item.reason, /Goal/);
    await visit("/goals");
    await page
      .locator("div")
      .filter({ has: page.getByText("Weekend checkpoint", { exact: true }) })
      .filter({
        has: button("Edit goal").or(
          page.getByRole("button", { name: "Edit goal" }),
        ),
      })
      .last()
      .getByRole("button", { name: "Edit goal" })
      .click();
    await fill("Target date", deadline(7));
    await click("Save goal");
    await page
      .getByText(new RegExp(deadline(7)))
      .first()
      .waitFor();
    await shot("goals-desktop");
    await page.setViewportSize({ width: 390, height: 900 });
    await shot("goals-mobile");
    await visit("/today");
    assert.equal(
      (await json(page, { action: "today" })).data.tasks[0].id,
      plan.tasks[0].id,
    );
    await click("Start");
    await answer(0, 4);
    await page.getByText(/Quiz complete/).waitFor();
    await visit("/today");
    await see("1 of 1 activities complete");
    await visit("/progress");
    await see("1 of 1");
    await shot("weekly-mobile");
    console.log(
      "Preferences, target creation, deadline edit, daily evidence and weekly totals passed",
    );
  }
  page = await login(5, 390);
  const ext = await home(),
    topic = (name) => ext.concepts.find((c) => c.name === name).id;
  const list = topic("List aliasing");
  await visit("/concepts/" + topic("Slice boundaries"));
  await page.getByText("Connection map", { exact: true }).press("Enter");
  await shot("connections-mobile");
  await click("Check List aliasing");
  await page.locator("input[name=choice]").first().waitFor();
  const checked = page.url().split("/").at(-1);
  const key = (
    await db.query("SELECT snapshot FROM garden_questions WHERE session=$1", [
      checked,
    ])
  ).rows[0].snapshot.key;
  await answer(key === 0 ? 1 : 0, 5);
  await see("Quiz complete · 0/1");
  await visit("/concepts/" + topic("Slice boundaries"));
  await click("Prioritize missed foundation in Today");
  await page
    .getByText(/Foundation check missed/)
    .first()
    .waitFor();
  console.log("Foundation assessment and Today passed");
  await visit("/knowledge");
  await page.getByText("Import PDF", { exact: true }).click();
  const upload = async (lines) =>
    page
      .getByLabel("PDF file")
      .setInputFiles({
        name: "Planets.pdf",
        mimeType: "application/pdf",
        buffer: samplePDF(lines),
      });
  await upload([""]);
  await click("Extract pages");
  await page
    .getByText(/Scans need OCR/)
    .first()
    .waitFor();
  await upload(["Astronomy", "Mars has two moons, Phobos and Deimos."]);
  await click("Extract pages");
  await page.getByLabel("PDF page").selectOption("2");
  await page.getByLabel("PDF subject").selectOption({ index: 1 });
  await shot("pdf-mobile");
  await click("Save selected page");
  await enable();
  await click("Suggest concept");
  await click("Confirm and link");
  await see("Supporting sources");
  await enable();
  await click("Generate question");
  await click("Start AI question");
  await answer(1, 5);
  await see("Quiz complete · 0/1");
  await page
    .getByText(/Review source · Planets.pdf · page 2/)
    .first()
    .waitFor();
  console.log("Scan rejection, PDF preview, page attribution and quiz passed");
  await visit("/projects?concept=" + list + "&step=2");
  await click("Show project hint");
  await see("Hint revealed");
  await page.locator("textarea").fill("<script>alert(1)</script> shared list");
  await click("Save draft");
  await see("Draft saved");
  await page.reload();
  assert.match(await page.locator("textarea").inputValue(), /script/);
  await page.locator("[name=apply]").selectOption("yes");
  await page.locator("[name=result]").selectOption("no");
  await click("Submit work");
  await see("Submission recorded");
  await click("Share submission and source with Gemini");
  await see("Feedback saved");
  await page
    .locator("textarea")
    .fill("Revised list with shared references and output.");
  await click("Submit work");
  await see("Submission recorded");
  await see("Build · 1 of 2 submitted");
  await shot("projects-mobile");
  console.log(
    "Project draft, hints, self-review, feedback and revision passed",
  );
  await visit("/search");
  await page.locator("input[name=term]").fill("moons");
  await page.getByLabel("Result type").selectOption("mistake");
  await click("Search learning");
  await shot("search-mobile");
  await page.locator('a[href*="/results#answer-"]').first().click();
  await click("Practice again");
  await page.locator("input[name=choice]").first().waitFor();
  console.log("Mistake search and related practice passed");
  await visit("/settings");
  const form = page.locator("form").filter({ hasText: "List aliasing" }).last();
  await form.locator("select").selectOption("irrelevant");
  await form.getByRole("button", { name: "Apply choice" }).click();
  await see("Choice saved. Open Today for your updated plan.");
  const today = async () =>
    (await json(page, { action: "today" })).data.tasks.some(
      (t) => t.item.concept === list,
    );
  assert.equal(await today(), false);
  await form.getByRole("button", { name: "Restore topic" }).click();
  await see("Standard priority restored");
  assert.equal(await today(), true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot("controls-desktop");
  for (const format of ["JSON", "notes CSV"]) {
    const download = page.waitForEvent("download");
    await page.getByText("Download " + format, { exact: true }).click();
    const raw = await readFile(await (await download).path(), "utf8");
    assert.ok(raw.includes("Planets.pdf"));
    assert.ok(!raw.includes(source));
    if (format === "JSON") {
      const obj = JSON.parse(raw);
      assert.equal(obj.version, 1);
      assert.ok(obj.projects.length >= 3);
      assert.ok(obj.answers.every((a) => !("key" in a)));
    }
  }
  console.log("Exclusion, restore and both owner downloads passed");
} catch (e) {
  console.error(e.message.slice(0, 520));
  if (page) {
    console.log(
      page.url(),
      (
        await page
          .locator("main")
          .innerText({ timeout: 1000 })
          .catch(() => "")
      ).slice(-620),
    );
    await page.screenshot({ path: ".next-dev/failure.png" }).catch(() => {});
  }
  process.exitCode = 1;
} finally {
  await browser?.close();
  await server.stop();
  await db.close();
}
process.exit(process.exitCode || 0);
