#!/usr/bin/env node
/**
 * validate-phone-frames.mjs
 *
 * Holds every page to what a phone's tab can carry: a live preview is a
 * whole second app in a frame, and several at once run iOS Safari out of
 * memory, which reloads the page, runs out again and leaves "A problem
 * repeatedly occurred" in its place. That took the templates carousel down
 * on 2026-10-10 and /demo down on 2026-12-24, both times with every other
 * check green, because no desktop browser runs out.
 *
 * Opens every prerendered page whose code can reach an `<iframe>` (found by
 * following the site's imports from each page, so a new one is swept with no
 * list to keep) as a touch-first phone, scrolls it to the end, and at every
 * step fails on:
 *
 *   1. More than FRAMES_AT_ONCE framed pages running.
 *   2. A framed page still running more than a screen away from the
 *      viewport: a phone gets it back when it is scrolled off.
 *
 * It counts frames rather than measuring memory: the count is what the
 * pages control, it is the same on every machine, and Chromium's memory
 * says little about Safari's. Each frame is answered with an empty page, and
 * the pages are swept in light mode, which paints no shader, without their
 * pictures and fonts: neither decides what mounts, and drawing them in
 * software is most of the time a sweep would take. A frame waiting on
 * loading="lazy" holds no page yet and is not counted, nor is a framed file
 * (the PDF in a document viewer), which is not an app.
 *
 * The fix for a failure is website/src/lib/use-touch-first.ts: a still in the
 * frame's place, or a frame mounted only while it is on screen.
 *
 * Needs the finished website build, since frames mount in the browser and
 * the prerendered HTML shows none of them; so it runs after the build in
 * `verify` and CI, never in `validate-registry`.
 *
 *   node scripts/validate-phone-frames.mjs                  # serves the build
 *   node scripts/validate-phone-frames.mjs <origin>         # a running site
 *   ... --only /demo                                        # one page
 */
/* global document, window -- evaluate() callbacks and the init script run in the browser */
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { chromium, devices } from 'playwright';
import { fromRoot, read, readJson, walk } from './lib/fs.mjs';
import { startServer } from './served-site.mjs';

/** Framed pages a phone may run beside the page that holds them. */
const FRAMES_AT_ONCE = 1;

/** Pages swept side by side. */
const WORKERS = 4;

/** Long enough after a scroll for an observer to report and React to commit. */
const SETTLE_MS = 300;

/** A second look before a page fails: on a busy machine a frame can be read just before it is let go. */
const RECHECK_MS = 700;

/** The observers' first report, once the page's scripts have arrived. */
const ARRIVE_MS = 400;

const { viewport, userAgent, hasTouch, isMobile } = devices['iPhone 15 Pro'];
const PHONE = { viewport, userAgent, hasTouch, isMobile };

const args = process.argv.slice(2);
const onlyAt = args.indexOf('--only');
const only = onlyAt === -1 ? null : args.splice(onlyAt, 2)[1];

const SITE = fromRoot('website', 'src');
const APP = join(SITE, 'app');

const resolveImport = (from, name) => {
  const base = name.startsWith('@/') ? join(SITE, name.slice(2)) : name.startsWith('.') ? resolve(dirname(from), name) : null;
  if (base === null) return null;
  return ['.tsx', '.ts', '/index.tsx', '/index.ts', ''].map((end) => base + end).find((file) => /\.tsx?$/.test(file) && existsSync(file)) ?? null;
};

/** Whether a module draws an `<iframe>`, itself or through anything it imports. */
function reachesFrame(entry) {
  const seen = new Set([entry]);
  for (const file of seen) {
    const code = read(file);
    if (/<iframe\b/.test(code)) return true;
    for (const [, name] of code.matchAll(/(?:\bfrom|\bimport|\bimport\()\s*["']([^"']+)["']/g)) {
      const next = resolveImport(file, name);
      if (next) seen.add(next);
    }
  }
  return false;
}

/** The addresses a page file answers, as a pattern: its folders, less the groups, a `[param]` standing for any one part. */
const addressOf = (file) => {
  const parts = relative(APP, dirname(file)).replaceAll('\\', '/').split('/').filter((part) => part && !/^\(.*\)$/.test(part));
  const pattern = parts.map((part) => (part.startsWith('[[...') ? '(?:/.+)?' : part.startsWith('[...') ? '/.+' : part.startsWith('[') ? '/[^/]+' : `/${part}`)).join('');
  return new RegExp(`^${pattern || '/'}$`);
};

const framing = [...walk(APP, (name) => name === 'page.tsx')].filter(reachesFrame).map(addressOf);

const routes = Object.entries(readJson(fromRoot('website', '.next', 'prerender-manifest.json')).routes)
  .filter(([route, { dataRoute }]) => dataRoute && framing.some((address) => address.test(route)) && (only === null || route === only))
  .map(([route]) => route)
  .sort();

/** The app pages running in this page's frames, and how many screens each is from the viewport. */
async function runningFrames(page) {
  const running = [];
  for (const frame of page.frames()) {
    if (frame.parentFrame() !== page.mainFrame() || !/^https?:/.test(frame.url())) continue;
    const path = new URL(frame.url()).pathname;
    if (/\.\w+$/.test(path)) continue;
    const away = await frame
      .frameElement()
      .then((el) =>
        el.evaluate((node) => {
          const { top, bottom } = node.getBoundingClientRect();
          return Math.max(top - window.innerHeight, -bottom, 0) / window.innerHeight;
        }),
      )
      .catch(() => null);
    // A frame let go between the listing and the read is gone, not running.
    if (away !== null) running.push({ path, away });
  }
  return running;
}

const overloads = (frames) => frames.length > FRAMES_AT_ONCE || frames.some(({ away }) => away > 1);

async function sweep(browser, origin, route) {
  const context = await browser.newContext({ ...PHONE, colorScheme: 'light', reducedMotion: 'reduce' });
  await context.addInitScript(() => localStorage.setItem('theme', 'light'));
  const page = await context.newPage();
  const problems = new Set();
  let framed = false;
  /** How far off screen each framed page was still running, in screens. */
  const farthest = new Map();
  try {
    await page.route('**/*', (request) => {
      const { hostname } = new URL(request.request().url());
      if (hostname !== new URL(origin).hostname || ['image', 'font', 'media'].includes(request.request().resourceType())) return request.abort();
      const isFrame = request.request().isNavigationRequest() && request.request().frame() !== page.mainFrame();
      return isFrame ? request.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Frame</title>' }) : request.fallback();
    });
    await page.goto(origin + route, { waitUntil: 'networkidle', timeout: 30_000 });
    await page.waitForTimeout(ARRIVE_MS);
    for (let y = 0; ; ) {
      let frames = await runningFrames(page);
      if (overloads(frames)) {
        await page.waitForTimeout(RECHECK_MS);
        frames = await runningFrames(page);
      }
      if (frames.length > 0) framed = true;
      if (frames.length > FRAMES_AT_ONCE) problems.add(`${frames.length} framed pages run at once: ${frames.map(({ path }) => path).join(', ')}`);
      for (const { path, away } of frames) if (away > 1) farthest.set(path, Math.max(away, farthest.get(path) ?? 0));
      const next = await page.evaluate((from) => {
        const end = document.documentElement.scrollHeight - window.innerHeight;
        if (from >= end) return null;
        const to = Math.min(from + window.innerHeight * 0.8, end);
        window.scrollTo({ top: to, behavior: 'instant' });
        return to;
      }, y);
      if (next === null) break;
      y = next;
      await page.waitForTimeout(SETTLE_MS);
    }
  } catch (err) {
    problems.add(`the sweep failed: ${err.message.split('\n')[0]}`);
  } finally {
    await context.close();
  }
  for (const [path, away] of farthest) problems.add(`${path} still runs in its frame ${away.toFixed(1)} screens away`);
  return { problems: [...problems], framed };
}

async function main() {
  if (routes.length === 0) throw new Error(only ? `${only} is not a prerendered page that can hold a frame` : 'no prerendered page can hold a frame');
  const server = args[0] ? { origin: args[0].replace(/\/$/, ''), stop() {} } : await startServer();
  const browser = await chromium.launch();
  const failed = [];
  let framed = 0;
  try {
    const queue = [...routes];
    await Promise.all(
      Array.from({ length: WORKERS }, async () => {
        for (let route = queue.shift(); route !== undefined; route = queue.shift()) {
          const result = await sweep(browser, server.origin, route);
          if (result.framed) framed += 1;
          if (result.problems.length > 0) failed.push(`${route}\n${result.problems.map((p) => `    - ${p}`).join('\n')}`);
        }
      }),
    );
  } finally {
    await browser.close();
    server.stop();
  }
  // Every framed page gone means the sweep no longer sees frames, not that there are none.
  if (only === null && framed === 0) failed.push('no page showed a live frame, so the sweep is not seeing them');
  if (failed.length > 0) {
    console.error(
      `\n✗ validate-phone-frames: ${failed.length} page(s) run more on a phone than its tab can hold. Show a still, or mount the frame only while it is on screen (website/src/lib/use-touch-first.ts):\n\n${failed.sort().join('\n')}\n`,
    );
    process.exit(1);
  }
  console.log(`✓ validate-phone-frames: ${routes.length} pages that can hold a frame swept as a phone, ${framed} with one running, never more than ${FRAMES_AT_ONCE} at once and none left running off screen.`);
}

main().catch((err) => {
  console.error(`validate-phone-frames: ${err.message}`);
  process.exit(1);
});
