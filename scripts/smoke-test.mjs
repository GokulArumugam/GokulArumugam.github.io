import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import contributions from "../lib/contributions.json" with { type: "json" };

const base = "http://127.0.0.1:4173";
const server = spawn(process.execPath, ["node_modules/serve/build/main.js", "out", "-l", "tcp://127.0.0.1:4173", "--no-clipboard"], { stdio: "ignore" });
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      ready = (await fetch(base)).ok;
      if (ready) break;
    } catch { /* Wait for the static preview server. */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert(ready, "Static export must be built before running the smoke test");
  await mkdir("test-results", { recursive: true });
  browser = await chromium.launch();
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.url().startsWith(base) && response.status() >= 400) {
      errors.push(`${response.status()} ${response.url()}`);
    }
  });

  const contributionUrl = "https://gokularumugam.github.io/data/contributions.json";
  const updated = structuredClone(contributions);
  updated.generatedAt = new Date(Date.parse(contributions.generatedAt) + 60000).toISOString();
  updated.days[updated.days.length - 1].count += 1;
  updated.total += 1;
  updated.max = Math.max(updated.max, updated.days.at(-1).count);
  await page.route(contributionUrl, (route) => route.fulfill({ json: updated }));
  await page.goto(base);
  await page.waitForFunction((total) => document.querySelector('.gh-chart-meta')?.textContent?.startsWith(`${total} contributions`), updated.total);
  const cells = await page.locator('.gh-day').evaluateAll((rects) => rects.map((rect) => ({date: rect.querySelector('title').textContent.slice(0, 10), y: Number(rect.getAttribute('y'))})));
  for (const cell of cells) assert.equal(cell.y, 18 + new Date(`${cell.date}T00:00:00Z`).getUTCDay() * 14);
  await page.unroute(contributionUrl);
  await page.route(contributionUrl, (route) => route.fulfill({ json: { ...updated, days: [] } }));
  await page.goto(base);
  await page.waitForTimeout(250);
  assert((await page.locator('.gh-chart-meta').textContent()).startsWith(`${contributions.total} contributions`));
  await page.unroute(contributionUrl);
  await page.route(contributionUrl, (route) => route.abort());
  await page.goto(base);
  assert((await page.locator('.gh-chart-meta').textContent()).startsWith(`${contributions.total} contributions`));
  console.log('Contributions: newer snapshot, malformed response, offline fallback, and UTC weekday alignment passed');

  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal((await page.goto(base)).status(), 200);
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#home-heading").waitFor();
    assert.equal(await page.locator("h1").count(), 1);
    assert(!(await page.locator("body").innerText()).includes("PSE"));
    assert.equal(await page.locator('nav[aria-label="Companies and career entries"] + section').getAttribute("id"), "skills");
    assert.deepEqual(await page.locator('#career li[id^="career-"]').evaluateAll((roles) => roles.map((role) => role.id)), ["career-phonepe", "career-bare-international", "career-ttk-services"]);
    assert.deepEqual(await page.locator('#career svg g:has(rect)').evaluateAll((rows) => rows.map((row) => row.querySelector("text").textContent)), ["PhonePe", "Bare International", "TTK Services"]);
    assert.deepEqual(await page.locator('#career svg g:has(rect)').evaluateAll((rows) => rows.map((row) => row.querySelector("text:last-child").textContent)), ["Data Engineer", "Analytical Engineer", "Data Analyst"]);
    assert.equal(await page.locator('#home-heading').evaluate((heading) => getComputedStyle(heading).animationName), "none");
    assert(await page.locator("#career-phonepe").isVisible());
    assert(await page.locator("#career-bare-international").isVisible());
    assert(await page.locator("#career-ttk-services").isVisible());
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    assert(!overflow, `Homepage overflows at ${width}px`);
    const missingImages = await page.locator("img").evaluateAll((images) => images.filter((image) => image.complete && !image.naturalWidth).map((image) => image.src));
    assert.deepEqual(missingImages, []);
    for (const details of await page.locator("#work details").all()) {
      await details.locator("summary").focus();
      await page.keyboard.press("Enter");
      assert(await details.evaluate((element) => element.open), "Keyboard expands the case study");
      await page.keyboard.press("Enter");
      assert(!(await details.evaluate((element) => element.open)));
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `test-results/home-${width}.png` });
    console.log(`Homepage ${width}px: layout, images, and keyboard interaction passed`);
  }

  const links = await page.locator("a[href]").evaluateAll((anchors) => anchors.map((anchor) => anchor.href));
  for (const href of new Set(links)) {
    const url = new URL(href);
    if (url.origin !== base) continue;
    assert((await page.request.get(url.href)).ok(), `Broken internal link: ${href}`);
    if (url.pathname === "/" && url.hash) {
      assert(await page.locator(`[id="${url.hash.slice(1)}"]`).count(), `Missing anchor: ${href}`);
    }
  }

  await page.getByRole("button", { name: "Toggle color theme" }).click();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  await page.screenshot({ path: "test-results/home-dark.png" });
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await page.locator("#work").screenshot({ path: "test-results/work.png" });
  await page.locator("#career").screenshot({ path: "test-results/career.png" });
  await page.locator('.offclock-grid').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.querySelectorAll('.offclock-grid img')].every((image) => image.complete && image.naturalWidth > 0));
  await page.locator('.nba-card img').evaluate((image) => image.decode());
  assert.equal(await page.locator('.nba-card img').evaluate((image) => image.naturalWidth), 1080);
  await page.locator('.f1-card img').evaluate((image) => image.decode());
  assert.equal(await page.locator('.f1-card img').evaluate((image) => image.naturalWidth), 1000);
  await page.locator('.offclock-grid').screenshot({ path: "test-results/off-clock.png" });

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(base);
  await page.locator('#home-heading').evaluate(async (heading) => {
    await Promise.all(heading.getAnimations().map((animation) => animation.finished));
  });
  assert.equal(await page.locator('#home-heading').evaluate((heading) => getComputedStyle(heading).opacity), "1");
  await page.locator('#work summary').first().click();
  assert(await page.locator('#work details').first().evaluate((element) => element.open));
  await page.emulateMedia({ reducedMotion: "reduce" });

  const routes = ["/projects/", "/projects/atlas/", "/projects/real-time-wikipedia-edits-pipeline/", "/projects/payments-reconciliation-engine/", "/blog/", "/blog/building-wiki-stream-pipeline/", "/blog/duckdb-spark-polars-benchmark/"];
  for (const route of routes) {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.equal((await page.goto(`${base}${route}`)).status(), 200, route);
      assert.equal(await page.locator("h1").count(), 1, route);
      assert(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${route} overflows at ${width}px`);
    }
    console.log(`Direct route ${route}: mobile and desktop passed`);
  }
  assert.deepEqual(errors, [], "No browser exceptions or failed local requests");
  console.log("All smoke checks passed. Screenshots: test-results/");
} finally {
  await browser?.close();
  server.kill();
}
