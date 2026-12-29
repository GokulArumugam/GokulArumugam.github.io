import assert from "node:assert/strict";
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
/** 3D is drawn in software here, so pages only get it when it is what's being tested. */
const noGl = () => {
  const real = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); };
};
async function open(path, { width = 1440, height = 1000, live = "offline", motion = "reduce", gl = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: motion });
  if (!gl) await page.addInitScript(noGl);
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

const words = ["everyday payments", "one question", "never stops filling up", "Everything has a label", "They get back up", "turning the lights on", "follows the tape", "Seven chais"];
const goTo = (page, at) => page.evaluate((to) => {
  const section = document.querySelector(`[data-set="${typeof to === "number" ? "story" : to}"]`);
  const travel = section.offsetHeight - section.firstElementChild.offsetHeight;
  scrollTo({ top: section.getBoundingClientRect().top + scrollY + (typeof to === "number" ? travel * to : 0), behavior: "instant" });
}, at);
const ready = (page) => page.locator('[data-state="ready"]').waitFor({ timeout: 45000 });
const tick = (page, frames) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.lost.step(1 / 60); }, frames);

async function checkHome(width) {
  const page = await open("/", { width, height: 800, gl: true });
  await ready(page);
  assert.equal(await page.locator("h1").count(), 1);
  assert(!(await overflows(page)), `Home overflows at ${width}px`);
  const text = await page.locator("main").textContent();
  for (const line of words) assert(text.includes(line), line);
  assert(!/resume/i.test(text));
  for (const [at, name] of [[0, "Send the agent in"], [0.47, "Let it guess"], [0.64, "Push the first one"], [0.8, "Pull the cord"], ["tools", "Shake the shelf"]]) {
    await goTo(page, at);
    await page.waitForTimeout(700);
    const top = await page.getByRole("button", { name }).evaluate((button) => {
      const { left, top, width: w, height: h } = button.getBoundingClientRect();
      return top >= 0 && left >= 0 && top + h <= innerHeight && document.elementFromPoint(left + w / 2, top + h / 2)?.closest("button") === button;
    });
    assert(top, `${name} can be pressed at ${width}px`);
  }
  await page.close();
  console.log(`Home ${width}px passed`);
}

/** Real pointer, real scrolling, and everything goes sideways. */
async function checkStory() {
  const page = await open("/", { motion: "no-preference", gl: true });
  await ready(page);
  const where = () => page.evaluate(() => ({ x: window.lost.cam.x, robot: window.lost.robot.group.position.x, y: window.lost.cam.y }));
  const start = await where();
  await page.getByRole("button", { name: "Send the agent in" }).click();
  await page.waitForFunction((x) => window.lost.cam.x > x + 12, start.x, { timeout: 25000 });
  const next = await where();
  assert(next.robot > start.robot + 8, "The robot travels to the right");

  // Sideways wheel and arrow keys drive it too.
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(700, 500);
  await page.mouse.wheel(500, 0);
  await page.waitForFunction((y) => scrollY > y + 300, before, { timeout: 10000 });
  const wheeled = await page.evaluate(() => scrollY);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction((y) => scrollY > y + 300, wheeled, { timeout: 10000 });

  // The torch follows the hand.
  await goTo(page, 0.13);
  await tick(page, 60);
  await page.mouse.move(1300, 200);
  await tick(page, 60);
  const high = await page.evaluate(() => window.lost.torch.target.position.y);
  await page.mouse.move(1300, 850);
  await tick(page, 60);
  assert(high > (await page.evaluate(() => window.lost.torch.target.position.y)) + 3, "The torch follows the pointer");

  // Knock a stack over.
  await goTo(page, 0.47);
  await tick(page, 80);
  const tilt = () => page.evaluate(() => window.lost.back.bodies.filter((body) => body.kind === "dynamic" && Math.abs(body.a) > 0.3 && Math.abs(body.x - window.lost.cam.x) < 9).length);
  const tidy = await tilt();
  for (let i = 0; i < 4; i++) {
    await page.mouse.move(880, 480);
    await tick(page, 2);
    for (let x = 920; x <= 1400; x += 60) { await page.mouse.move(x, 480); await tick(page, 1); }
  }
  await tick(page, 60);
  assert((await tilt()) > tidy, "Stacks can be knocked over");

  await goTo(page, 0.64);
  await tick(page, 200);
  await page.getByText(/[1-9]\d* fallen, 0 phone calls/).waitFor({ timeout: 10000 });
  await tick(page, 420);

  // Pull the cord by hand, before the page would do it.
  await goTo(page, 0.765);
  await tick(page, 130);
  const lit = page.locator('[data-lit="true"]');
  assert.equal(await lit.count(), 0, "Dark until somebody pulls the cord");
  const cord = await page.evaluate(() => {
    const engine = window.lost;
    const { x, y } = engine.handle.position;
    return { x: innerWidth / 2 + (x - engine.cam.x) / engine.unit / engine.cam.zoom, y: innerHeight / 2 - (y - engine.cam.y) / engine.unit / engine.cam.zoom };
  });
  await page.mouse.move(cord.x, cord.y);
  await page.mouse.down();
  await page.mouse.move(cord.x, cord.y + 130, { steps: 6 });
  await tick(page, 6);
  await lit.waitFor({ timeout: 10000 });
  await page.mouse.up();

  await goTo(page, 1);
  await tick(page, 200);
  await page.getByText("₹140. Seven chais.").waitFor({ timeout: 10000 });
  const gap = await page.evaluate(() => window.lost.robot.group.position.y - window.lost.nodes[3].y.value);
  assert(gap > 0.3 && gap < 1.2, `The robot stands on the right box: ${gap}`);
  // Lowering quality on a slow machine must not leave an empty frame behind.
  const blank = await page.evaluate(() => {
    const engine = window.lost;
    engine.quality = 1;
    engine.slow = 9;
    engine.count = 44;
    engine.last = performance.now() - 30;
    engine.tick(performance.now());
    const copy = document.createElement("canvas");
    copy.width = copy.height = 8;
    const context = copy.getContext("2d");
    context.drawImage(engine.canvas, 0, 0, 8, 8);
    return { quality: engine.quality, seen: Math.max(...context.getImageData(0, 0, 8, 8).data.filter((_, i) => i % 4 < 3)) };
  });
  assert(blank.quality < 1 && blank.seen > 60, `No empty frame: ${JSON.stringify(blank)}`);
  await page.close();
  console.log("Story passed: sideways, torch, stacks, dominoes, cord, answer");
}

/** A finger can swipe either way. */
async function checkSwipe() {
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.route(liveUrl, (route) => route.abort());
  await page.goto(base);
  await ready(page);
  const session = await context.newCDPSession(page);
  const swipe = async (x0, y0, x1, y1) => {
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 8; i++) await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * i) / 8, y: y0 + ((y1 - y0) * i) / 8 }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(400);
    return page.evaluate(() => scrollY);
  };
  const side = await swipe(330, 600, 60, 610);
  assert(side > 200, `Swiping left moves on: ${side}`);
  const down = await swipe(200, 650, 205, 350);
  assert(down > side + 100, `Swiping up still scrolls: ${down}`);
  await context.close();
  console.log("Swipes passed");
}

/** Without WebGL the words still have to work. */
async function checkFlat() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.addInitScript(noGl);
  await page.route(liveUrl, (route) => route.abort());
  await page.goto(base);
  await page.locator('[data-state="flat"]').waitFor({ timeout: 20000 });
  for (const line of words) await page.getByRole("heading", { name: line }).first().waitFor({ timeout: 5000 });
  await page.close();
  console.log("Without 3D passed");
}

async function checkLinks() {
  for (const path of ["/", "/work/"]) {
    const page = await open(path);
    const links = await page.locator("a[href]").evaluateAll((anchors) => anchors.map((anchor) => anchor.href));
    for (const href of new Set(links)) {
      const url = new URL(href);
      if (url.origin !== base) continue;
      const response = await page.request.get(url.href);
      assert(response.ok(), `Broken link: ${href}`);
      if (url.hash) assert((await response.text()).includes(`id="${url.hash.slice(1)}"`), `Missing anchor: ${href}`);
    }
    await page.close();
  }
  console.log("Links passed");
}

async function checkWork() {
  const page = await open("/work/", { motion: "no-preference" });
  const failed = page.locator('#work i[data-state="failed"]');
  await page.getByRole("button", { name: "Kill 25" }).click();
  assert.equal(await failed.count(), 25);
  await page.waitForFunction(() => document.querySelectorAll('#work i[data-state="running"]').length === 200, null, { timeout: 15000 });

  // Light for everyone, including people with an old saved preference or a dark system.
  await page.evaluate(() => localStorage.setItem("theme", "dark"));
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  assert.equal(await page.locator("#skills dd span").count() - await page.locator("#skills dd img").count(), 8, "Every product has a logo; only ideas and practices go without");
  await page.close();
  console.log("Job grid, theme and tools list passed");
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
  await page.goto(`${base}/work/`);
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
  // Set CHROMIUM_PATH to use a browser that is already installed.
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    // Software 3D, so the story runs on machines without a GPU.
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  const routes = [
    "/work/", "/projects/", "/projects/note-taker/", "/projects/atlas/", "/projects/real-time-wikipedia-edits-pipeline/",
    "/projects/payments-reconciliation-engine/", "/blog/", "/blog/building-wiki-stream-pipeline/", "/blog/duckdb-spark-polars-benchmark/",
  ];
  // Independent checks share a batch; batches keep the browser from being overloaded.
  await checkStory();
  await checkSwipe();
  await Promise.all([checkAsk(), checkWork(), checkLinks(), checkFlat()]);
  await Promise.all([360, 820, 1440].map(checkVisuals));
  await Promise.all([checkActivity(), checkHome(390), checkHome(1440)]);
  await Promise.all([checkDuckDB(), checkHome(768), ...routes.map(checkRoute)]);
  assert.deepEqual(errors, [], "No browser errors or failed local requests");
  console.log("All smoke checks passed");
} finally {
  await browser?.close();
  server.kill();
}
