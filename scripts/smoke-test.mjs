import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import activity from "../lib/activity.json" with { type: "json" };

const base = "http://127.0.0.1:4174";
const liveUrl = "https://gokularumugam.github.io/data/contributions.json";
const server = spawn(process.execPath, ["node_modules/serve/build/main.js", "out", "-l", "tcp://127.0.0.1:4174", "--no-clipboard"], { stdio: "ignore" });
let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch(base)).ok) return;
    } catch { /* Not up yet. */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.fail("Run npm run build before npm test");
}

const errors = [];
async function open(path, { width = 1440, live = "offline", motion = "reduce" } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: motion });
  page.on("pageerror", (error) => errors.push(`${path}: ${error.message}`));
  page.on("response", (response) => {
    if (response.url().startsWith(base) && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  await page.route(liveUrl, (route) => (live === "offline" ? route.abort() : route.fulfill({ json: live })));
  assert.equal((await page.goto(base + path)).status(), 200, path);
  return page;
}
const overflows = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

async function checkActivity() {
  const newer = structuredClone(activity);
  newer.generatedAt = new Date(Date.parse(activity.generatedAt) + 60000).toISOString();
  newer.days.at(-1).count += 1;
  newer.total += 1;
  newer.max = Math.max(newer.max, newer.days.at(-1).count);
  newer.pulls.unshift({ url: "https://github.com/apache/iceberg/pull/1", repo: "apache/iceberg", title: "A pull request without a note", created: "2026-12-24", merged: null });
  const pulls = activity.pulls.length;

  let page = await open("/", { live: newer });
  await page.getByText(`${newer.total} contributions`).waitFor();
  assert.equal(await page.locator("#open-source ol > li").count(), pulls + 1);
  assert.equal(await page.locator("#open-source li img").count(), pulls, "Every known project has a logo");
  assert(await page.getByText("A pull request without a note").isVisible());
  const cells = await page.locator("#open-source rect").evaluateAll((rects) => rects.map((rect) => [rect.textContent.slice(0, 10), Number(rect.getAttribute("y"))]));
  assert.equal(cells.length, activity.days.length);
  for (const [date, y] of cells) assert.equal(y, 18 + new Date(`${date}T00:00:00Z`).getUTCDay() * 14, "Calendar rows match weekdays");
  await page.close();

  for (const live of ["offline", { ...newer, days: [] }, { ...newer, total: newer.total + 1 }, null]) {
    page = await open("/", { live });
    await page.waitForTimeout(200);
    assert(await page.getByText(`${activity.total} contributions`).isVisible(), "Bad data keeps the bundled snapshot");
    assert.equal(await page.locator("#open-source ol > li").count(), pulls);
    await page.close();
  }
  console.log("Activity: live refresh, new pull request, malformed data and offline fallback passed");
}

async function checkHome(width) {
  const page = await open("/", { width });
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator("h1").count(), 1);
  assert.deepEqual(
    await page.locator("section[id]").evaluateAll((sections) => sections.map((section) => section.id)),
    ["top", "work", "open-source", "career", "skills", "projects", "writing", "off-the-clock", "contact"],
  );
  assert(!(await overflows(page)), `Home overflows at ${width}px`);
  assert.equal(await page.locator("#skills dd span").count() - await page.locator("#skills dd img").count(), 8, "Every product has a logo; only ideas and practices go without");
  for (const image of await page.locator("img:visible").all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((element) => element.decode());
  }
  const video = await page.locator("video").boundingBox();
  assert(video.height < video.width, "Video keeps its shape");
  await page.screenshot({ path: `test-results/home-${width}.png`, fullPage: true });
  await page.close();
  console.log(`Home ${width}px passed`);
}

async function checkInteractions() {
  const page = await open("/", { motion: "no-preference" });
  const failed = page.locator('#work i[data-state="failed"]');
  await page.getByRole("button", { name: "Kill 25" }).click();
  assert.equal(await failed.count(), 25);
  await page.waitForFunction(() => document.querySelectorAll('#work i[data-state="running"]').length === 200, null, { timeout: 8000 });
  assert(await page.getByText("25 killed, 0 people woken up.").isVisible());

  // The pipeline canvas moves, and the counter counts.
  await page.evaluate(() => scrollTo(0, 0));
  const pixels = () => page.locator("#top canvas").evaluate((canvas) => canvas.toDataURL());
  const before = await pixels();
  await page.waitForTimeout(300);
  assert.notEqual(await pixels(), before);
  assert.match(await page.locator("figcaption strong").first().textContent(), /^[1-9]\d* MB$|GB$/);

  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "say_hi" }).click();
  await page.getByText("All tasks done").waitFor();

  // Light for everyone, including people with an old saved preference or a dark system.
  await page.evaluate(() => localStorage.setItem("theme", "dark"));
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");

  const links = await page.locator("a[href]").evaluateAll((anchors) => anchors.map((anchor) => anchor.href));
  for (const href of new Set(links)) {
    const url = new URL(href);
    if (url.origin !== base) continue;
    assert((await page.request.get(url.href)).ok(), `Broken link: ${href}`);
    if (url.pathname === "/" && url.hash) assert(await page.locator(`[id="${url.hash.slice(1)}"]`).count(), `Missing anchor: ${href}`);
  }
  await page.close();
  console.log("Job grid, pipeline, section graph, theme and links passed");
}

async function checkAsk() {
  const page = await open("/", { width: 390 });
  const box = page.getByRole("textbox", { name: "Ask about Gokul" });
  const result = page.locator("[data-found]:not([aria-hidden])").first();
  for (const [question, answer] of [
    ["What are you working on?", "Context and knowledge graphs"], ["have you ever used kafka", "Kafka shows up in 2 places"], ["do you know airfow", "Airflow shows up in"],
    ["What have you built with LLMs?", "without letting it make things up"], ["tell me about note taker", "free macOS app"], ["Any open source?", "Merged fixes in DuckDB"],
    ["what's your salary", "I’d rather not guess"], ["who are you", "5+ years"], ["how can I hire you", "Email is best"],
  ]) {
    await box.fill(question);
    await box.press("Enter");
    await result.getByText(answer).waitFor({ timeout: 3000 }).catch(() => assert.fail(`${question}: ${answer}`));
    assert(!(await overflows(page)), `${question} overflows`);
  }
  const text = await (await page.request.get(`${base}/llms.txt`)).text();
  assert.match(text, /MCP server for Hive \| queries \| Hive/);
  assert(!text.includes("undefined"));
  await page.close();
  console.log("Ask box and llms.txt passed");
}

/** The scripted visuals: right outcomes, and no panel changes height while it plays. */
async function checkVisuals(width) {
  const page = await browser.newPage({ viewport: { width, height: 1000 } });
  page.on("pageerror", (error) => errors.push(`visuals: ${error.message}`));
  await page.route(liveUrl, (route) => route.abort());
  await page.clock.install();
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  const stories = [
    ["Drop the tables nobody uses", "Never heard about it.", "I can’t drop anything."],
    ["Show me customer phone numbers", "not your table", "so neither can I."],
    ["Which tables grew the most this week?", "Reads what it needs.", "payment_events, by a distance."],
    ["How do I backfill?", "Confluence, backfill runbook", "Clear the partition"],
    ["Why is the number low?", "Grafana, rows loaded", "Give it an hour"],
    ["Is the pipeline stuck?", "Grafana, consumer lag", "Not just you."],
    ["Table names only", "Good luck.", "zero failed refunds"],
    ["With the graph", "rfnd_log_new", "Three tables, two joins"],
  ];
  const panels = {};
  for (const [name, ...outcomes] of stories) {
    const button = page.getByRole("button", { name, exact: true });
    const panel = page.locator("#work article").filter({ has: button });
    await button.click();
    await page.waitForTimeout(150); // Let the observer notice it is on screen.
    const heights = (panels[await panel.locator("h3").textContent()] ??= new Set());
    for (let tick = 0; tick < 130; tick++) { // The longest scene is 9 seconds, plus render time between steps.
      await page.clock.runFor(100);
      heights.add(Math.round((await panel.boundingBox()).height));
    }
    for (const text of outcomes) assert(await panel.getByText(text).first().isVisible(), `${name}: ${text}`);
  }
  for (const [title, heights] of Object.entries(panels)) assert.equal(heights.size, 1, `"${title}" changes height at ${width}px: ${[...heights]}`);
  await page.close();
  console.log(`Visuals at ${width}px passed`);
}

async function checkRoute(path) {
  for (const width of [390, 1440]) {
    const page = await open(path, { width });
    assert.equal(await page.locator("h1").count(), 1, path);
    assert(!(await overflows(page)), `${path} overflows at ${width}px`);
    await page.close();
  }
  console.log(`${path} passed`);
}

async function checkDuckDB() {
  let page = await open("/projects/payments-reconciliation-engine/");
  await page.getByRole("button", { name: "Reconcile" }).click();
  const rows = page.getByLabel("Exceptions by class").locator("tbody tr");
  await rows.first().waitFor({ timeout: 30000 });
  for (const row of await rows.allInnerTexts()) {
    const [name, expected, found] = row.split("\t");
    assert.equal(found, expected, `${name}: every injected defect is found`);
  }
  await page.close();

  page = await open("/projects/real-time-wikipedia-edits-pipeline/");
  // The presets fetch DuckDB's parquet extension from the internet, so test with plain SQL.
  await page.locator("#duckdb-sql").fill("SELECT 40 + 2 AS answer");
  await page.getByRole("button", { name: "Run query" }).click({ timeout: 30000 });
  await page.getByLabel("Query results").getByText("42").waitFor({ timeout: 30000 });
  await page.close();
  console.log("DuckDB demos passed");
}

try {
  await waitForServer();
  await mkdir("test-results", { recursive: true });
  // Set CHROMIUM_PATH to use a browser that is already installed.
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const routes = [
    "/projects/", "/projects/note-taker/", "/projects/atlas/", "/projects/real-time-wikipedia-edits-pipeline/",
    "/projects/payments-reconciliation-engine/", "/blog/", "/blog/building-wiki-stream-pipeline/", "/blog/duckdb-spark-polars-benchmark/",
  ];
  // Independent checks share a batch; batches keep the browser from being overloaded.
  await Promise.all([checkInteractions(), checkAsk(), ...[360, 820, 1440].map(checkVisuals)]);
  await Promise.all([checkActivity(), ...[360, 390, 768, 1440].map(checkHome)]);
  await Promise.all([checkDuckDB(), ...routes.map(checkRoute)]);
  assert.deepEqual(errors, [], "No browser errors or failed local requests");
  console.log("All smoke checks passed");
} finally {
  await browser?.close();
  server.kill();
}
