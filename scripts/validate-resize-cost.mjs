#!/usr/bin/env node
/**
 * validate-resize-cost.mjs
 *
 * Drags the window narrower on the served site and fails when a page works
 * too hard to keep up. A served-site check in the manner of
 * smoke-hydration.mjs: it boots `next start` against the existing website
 * build (or takes an origin as its first argument) and loads each page of
 * ROUTES in headless Chromium.
 *
 * Why: a resize stutters when each step costs more than a frame, and no
 * reading of the source can see that. On 2026-12-25 the Rift demo spent about
 * 130ms on each step, from four causes in four files, each harmless to read;
 * one found eighteen days earlier (a `:has()` rule) was a fifth, and the
 * check written for it could not have caught these. scripts/validate-resize-rules.mjs
 * refuses the causes that are known. This holds the result, whatever the cause.
 *
 * What it measures. Milliseconds differ by machine, so a page is held to
 * itself: first the time to restyle every element on it once, by changing an
 * inherited property on the root, then the main-thread time of one step of
 * the drag. A page that follows the drag well spends less than its own full
 * restyle on a step; one that restyles everything, or redraws every chart,
 * spends several. Three budgets, in full restyles:
 *   - STYLE_BUDGET, on a step's style work alone, which repeats closely from run to run;
 *   - TASK_BUDGET, on everything the main thread does in a step, scripts included, set
 *     wider because painting and garbage collection ride along with it.
 *   - CHANGE_BUDGET, on the style work of adding one empty element to the page.
 *     That should reach almost nothing, and a stylesheet rule can make it reach
 *     everything: the `:has()` rule of 2026-12-07 cost most of a full restyle
 *     on every change, on every page that loaded it, dragged or not.
 * The drag stays between two breakpoints, so a real change of layout is never
 * in it. A page over a budget is measured again and its best run is judged,
 * so a busy machine alone does not fail it. A page with charts is dragged
 * twice, the second time scrolled to them, since those off screen wait.
 *
 * Runs in `verify` and in CI's website job with the other served-site
 * checks: it needs the finished build and a browser.
 * `node scripts/validate-resize-cost.mjs [origin] [--routes /a,/b]`.
 */
/* global document, getComputedStyle, requestAnimationFrame -- page.evaluate() callbacks run in the browser */
import { chromium } from 'playwright';
import { fromRoot, readJson } from './lib/fs.mjs';
import { startServer } from './served-site.mjs';

/** Every page in the Rift demo's rail, so a new one is held from its first build, and the site's heaviest frames. */
const ROUTES = [
  ...readJson(fromRoot('website', 'src', 'data', 'demos', 'registry.json')).demos.flatMap((demo) => demo.pages.map((page) => page.path)),
  '/',
  '/components/data-table',
  '/components/line-chart',
];

const STYLE_BUDGET = 0.75;
const TASK_BUDGET = 2;
const CHANGE_BUDGET = 0.4;
const ATTEMPTS = 3;
/** Between the breakpoints at 1160 and 1280. */
const FROM = 1272;
const TO = 1176;
const STEP = 8;
const HEIGHT = 860;
/** Late chunks, entrances and preloads are over by then. */
const SETTLE_MS = 4000;
/** Pages loaded and settled side by side, which is most of the wait. */
const TOGETHER = 4;

const twoFrames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

async function measure(page, session) {
  const read = async () => {
    const { metrics } = await session.send('Performance.getMetrics');
    const of = (name) => metrics.find((metric) => metric.name === name).value * 1000;
    return { style: of('RecalcStyleDuration'), task: of('TaskDuration') };
  };
  await page.setViewportSize({ width: FROM, height: HEIGHT });
  await page.waitForTimeout(600);

  const rounds = 6;
  const before = await read();
  await page.evaluate((count) => {
    const root = document.documentElement;
    for (let i = 0; i < count; i += 1) {
      root.style.setProperty('--resize-cost-probe', String(i));
      void getComputedStyle(document.body.lastElementChild).color;
      void root.offsetWidth;
    }
    root.style.removeProperty('--resize-cost-probe');
  }, rounds);
  const full = ((await read()).style - before.style) / rounds;
  await page.waitForTimeout(100);

  const still = await read();
  await page.evaluate((count) => {
    const empty = document.createElement('div');
    empty.style.cssText = 'position: absolute; width: 0; height: 0';
    for (let i = 0; i < count; i += 1) {
      if (empty.isConnected) empty.remove();
      else document.body.append(empty);
      void getComputedStyle(document.body.firstElementChild).color;
      void document.documentElement.offsetWidth;
    }
    empty.remove();
  }, rounds);
  const change = ((await read()).style - still.style) / rounds;
  await page.waitForTimeout(100);

  const start = await read();
  let steps = 0;
  for (let width = FROM - STEP; width >= TO; width -= STEP) {
    await page.setViewportSize({ width, height: HEIGHT });
    await page.evaluate(twoFrames);
    steps += 1;
  }
  const end = await read();
  return { full, change: change / full, style: (end.style - start.style) / steps / full, task: (end.task - start.task) / steps / full };
}

const over = (run) => Math.max(run.style / STYLE_BUDGET, run.task / TASK_BUDGET, run.change / CHANGE_BUDGET);

async function judge(page, session, label, problems) {
  let best = null;
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const run = await measure(page, session);
    if (!best || over(run) < over(best)) best = run;
    if (over(best) <= 1) break;
  }
  const line = `${label}: a step costs ${best.style.toFixed(2)} full restyles of style work, ${best.task.toFixed(2)} in all, and one added element ${best.change.toFixed(2)} (a full restyle is ${best.full.toFixed(1)}ms here)`;
  if (over(best) <= 1) console.log(`✓ ${line}`);
  else {
    console.error(`✗ ${line}`);
    problems.push(line);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const at = args.indexOf('--routes');
  const routes = at === -1 ? ROUTES : args[at + 1].split(',');
  const given = args[0]?.startsWith('http') ? args[0] : null;
  const server = given ? null : await startServer();
  const origin = given ?? server.origin;
  const browser = await chromium.launch();
  const problems = [];
  try {
    for (let at = 0; at < routes.length; at += TOGETHER) {
      const loaded = [];
      /* A context each, so each page has a process and a main thread of its own. */
      await Promise.all(
        routes.slice(at, at + TOGETHER).map(async (route, i) => {
          const context = await browser.newContext({ viewport: { width: FROM, height: HEIGHT } });
          const page = await context.newPage();
          loaded[i] = { route, context, page, response: await page.goto(origin + route, { waitUntil: 'load' }) };
        }),
      );
      await loaded[0].page.waitForTimeout(SETTLE_MS);
      /* Measured one at a time: what is being timed must have the machine to itself. */
      for (const { route, context, page, response } of loaded) {
        if (!response?.ok()) problems.push(`${route}: answered ${response?.status()}`);
        else {
          const session = await context.newCDPSession(page);
          await session.send('Performance.enable');
          await judge(page, session, route, problems);
          const chart = page.locator('.recharts-responsive-container').first();
          if (await chart.count()) {
            await chart.evaluate((node) => node.scrollIntoView({ block: 'start' }));
            await page.waitForTimeout(800);
            await judge(page, session, `${route} [charts on screen]`, problems);
          }
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
    server?.stop();
  }
  if (problems.length > 0) {
    console.error(
      `\nvalidate-resize-cost: ${problems.length} page(s) do too much work (budgets: ${STYLE_BUDGET} of style work a step, ${TASK_BUDGET} in all, ${CHANGE_BUDGET} for one added element):\n\n${problems.map((p) => `  - ${p}`).join('\n')}\n\n` +
        "Record the drag in the browser's Performance panel. A style recalculation over the whole page is a value written on an ancestor; long scripts are something redrawn at every width; an added element that costs a restyle is a stylesheet rule every change can reach, such as an ancestor `:has()`. design.md's Performance section has the rule and the shared pieces.\n",
    );
    process.exit(1);
  }
  console.log(`validate-resize-cost: ${routes.length} pages keep up with a window drag on ${origin}`);
}

main().catch((err) => {
  console.error(`validate-resize-cost: ${err.message}`);
  process.exit(1);
});
