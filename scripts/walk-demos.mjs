/**
 * walk-demos.mjs
 *
 * Walks each demo the way a visitor does: one visit, page after page through
 * the links the demo itself shows, opening every action a page offers on a
 * button and closing it again. It exists because the checks before it each
 * looked at one page load, and the faults that reached the live site twice in
 * December 2026 only showed to someone clicking around:
 *
 *   - 1.71.0: every list on a demo page read its records for itself, about
 *     150 requests a page, and a visitor a few pages in was told "That is a
 *     lot of requests at once". A single load of a single page passed.
 *   - The same day: a confirm dialog whose long label squeezed its values into
 *     a sliver. No check opened a dialog.
 *   - A rail link in two demos that left for another demo's shell.
 *
 * So the walk fails on what a person would have seen:
 *
 *   - a page that errors, or logs an error, or is refused by the site's own API
 *     (a 429 above all: a visit at a person's pace must never be slowed);
 *   - a page that shows a refusal or a crash in words (NOTICES in
 *     website/src/lib/demos/guardrails.ts is read for them, so the list cannot
 *     drift from what the site says);
 *   - a page that asks one API address more than REPEAT_LIMIT times, or the API
 *     more than PAGE_LIMIT times in all, between arriving and settling;
 *   - a page wider than its viewport, at a desktop and a phone width;
 *   - a link inside a demo's shell that leaves for another demo's;
 *   - an action's dialog that opens outside the viewport, lets something run
 *     past its edge, or squeezes text into a column too narrow to read.
 *
 * The pages are never listed here. The walk starts at each demo's front page
 * (DEMOS, the only list, one row a demo) and follows the links it finds, so a
 * page added to a rail is walked the day it ships. Records open from tables by
 * the hundred, so a folder is walked SIBLING_LIMIT pages deep and no further.
 * An action's button is found by the `data-app-action` the framework's
 * AppActionButton writes, each action opened once a demo.
 *
 *   node scripts/walk-demos.mjs
 *     Self-serving, against the existing website build. Runs in `verify` and
 *     in CI. With no Redis the demos' stores are off there, which the API says
 *     with a 503: that one answer is expected locally, and an action whose
 *     dialog needs the store is skipped and counted.
 *
 *   node scripts/walk-demos.mjs <origin>
 *     Against a live origin, where nothing is excused. The `send` skill runs
 *     it after every deploy. It changes nothing: every dialog is closed with
 *     Escape before anything is confirmed.
 *
 *   --only <base>   walk one demo (its base path)
 */
/* global document, window -- page.evaluate() callbacks execute in the browser */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { repoRoot, startServer } from './served-site.mjs';

/** Each demo's front page: the one list here. A new demo is a row. */
const DEMOS = ['/demo', '/demo/family', '/demo/hospital'];

/** The most times a page may ask one API address while it settles (smoke-hydration.mjs owns the story). */
const REPEAT_LIMIT = 8;
/** The most API requests a page may make in all while it settles. The pages measure 6 to 15; the 1.71.0 fault made about 150. */
const PAGE_LIMIT = 40;
/** How many pages of one folder are walked: enough for every page of a section, few enough that a table's records are sampled. */
const SIBLING_LIMIT = 6;
/** The most pages walked in one demo, a stop for a walk that has lost its way. */
const DEMO_LIMIT = 90;
/** How long a page is given to read what it needs after arriving. A person takes longer. */
const SETTLE_MS = 1500;
const DIALOG_WAIT_MS = 4000;

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 812 };

/** What the site says when it refuses a visitor or a page crashes: never to be on screen during a walk. */
function refusalTexts() {
  const source = readFileSync(join(repoRoot, 'website', 'src', 'lib', 'demos', 'guardrails.ts'), 'utf8');
  const block = source.slice(source.indexOf('export const NOTICES'), source.indexOf('};', source.indexOf('export const NOTICES')));
  const notices = Object.fromEntries([...block.matchAll(/^\s*(\w+): "([^"]+)"/gm)].map((match) => [match[1], match[2]]));
  if (!notices.slow || !notices.daily) throw new Error('walk-demos: NOTICES.slow and NOTICES.daily not found in guardrails.ts');
  return [notices.slow, notices.daily, 'Something went wrong', 'Application error', 'Maximum update depth'];
}

const BENIGN = [/permissions policy violation/i];

/** The pathname a link leads to inside this site, or null. */
const pathOf = (href, origin) => {
  try {
    const url = new URL(href, origin);
    return url.origin === new URL(origin).origin ? url.pathname.replace(/\/$/, '') || '/' : null;
  } catch {
    return null;
  }
};

const inDemo = (path, base) => (path === base || path.startsWith(`${base}/`)) && !DEMOS.some((other) => other !== base && other.length > base.length && (path === other || path.startsWith(`${other}/`)));
const demoOf = (path) => [...DEMOS].sort((a, b) => b.length - a.length).find((base) => path === base || path.startsWith(`${base}/`));

/** Runs in the page: whether a dialog is on screen. A page holds closed ones too (a menu, a date picker inside a form), so being in the document is not being open. */
function dialogShown() {
  return [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].some((el) => el.getClientRects().length > 0 && window.getComputedStyle(el).visibility !== 'hidden');
}

/** Runs in the page: what is wrong with the dialog that is open. */
function inspectDialog() {
  const dialog = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((el) => el.getClientRects().length > 0 && window.getComputedStyle(el).visibility !== 'hidden').at(-1);
  if (!dialog) return null;
  const out = [];
  const box = dialog.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  if (box.left < -1 || box.right > vw + 1 || box.top < -1 || box.bottom > vh + 1) out.push(`opens past the viewport (${Math.round(box.left)},${Math.round(box.top)} to ${Math.round(box.right)},${Math.round(box.bottom)} in ${vw}x${vh})`);
  const name = (el) => `${el.tagName.toLowerCase()}${el.classList.length ? `.${[...el.classList].slice(0, 2).join('.')}` : ''}`;
  const clipped = (el) => {
    for (let a = el.parentElement; a && a !== dialog.parentElement; a = a.parentElement) {
      const style = window.getComputedStyle(a);
      if (style.overflowX !== 'visible' || style.overflowY !== 'visible') return true;
    }
    return false;
  };
  for (const el of dialog.querySelectorAll('*')) {
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const style = window.getComputedStyle(el);
    if (style.visibility === 'hidden' || style.position === 'fixed') continue;
    if ((rect.right > box.right + 1 || rect.left < box.left - 1) && !clipped(el)) out.push(`${name(el)} runs past the dialog's edge`);
    /* Text squeezed into a sliver: an element holding words of its own, several characters long, drawn narrower than a few characters and so broken over many lines. */
    const own = [...el.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent.trim()).join(' ').trim();
    if (own.length >= 8 && !['absolute', 'fixed'].includes(style.position)) {
      const size = parseFloat(style.fontSize) || 16;
      const lines = Math.round(rect.height / (parseFloat(style.lineHeight) || size * 1.4));
      const longest = Math.max(...own.split(/\s+/).map((word) => word.length));
      if (rect.width < size * 3.5 && lines >= 3) out.push(`${name(el)} squeezes "${own.slice(0, 40)}" into ${Math.round(rect.width)}px over ${lines} lines`);
      else if (el.scrollWidth > el.clientWidth + 1 && style.overflowX === 'visible' && longest * size * 0.45 > rect.width && style.display !== 'inline') out.push(`${name(el)} is narrower than a word of "${own.slice(0, 40)}"`);
    }
  }
  return [...new Set(out)].slice(0, 6);
}

/** Walks one demo in one visit. Returns { pages, dialogs, skipped, problems }. */
async function walk(browser, origin, base, { viewport, phone, texts, local }) {
  const context = await browser.newContext({ viewport, isMobile: Boolean(phone), hasTouch: Boolean(phone) });
  await context.addInitScript(`window.__walkDialogShown = ${dialogShown.toString()};`);
  const page = await context.newPage();
  const problems = [];
  let at = base;
  let asked = new Map();
  let errors = [];
  let off = false;
  const here = new URL(origin).origin;
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.origin === here && url.pathname.startsWith('/api/')) asked.set(url.pathname + url.search, (asked.get(url.pathname + url.search) ?? 0) + 1);
  });
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.origin !== here || response.status() < 400) return;
    /* With no Redis the demos' stores are off on a local server, and their API says so with a 503. Nothing else is excused, and nothing is on a live origin. */
    if (local && response.status() === 503 && url.pathname.startsWith('/api/')) {
      off = true;
      return;
    }
    errors.push(`${url.pathname} answered ${response.status()}${response.status() === 429 ? ': the visit was slowed, at a person\'s pace' : ''}`);
  });
  page.on('pageerror', (err) => errors.push(String(err?.message ?? err).split('\n')[0]));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (BENIGN.some((pattern) => pattern.test(text))) return;
    /* The browser's own line for a failed request: the response listener has it, with its status. */
    if (/Failed to load resource/i.test(text)) return;
    errors.push(text.split('\n')[0].slice(0, 200));
  });

  const seen = new Set();
  const queue = [base];
  const perFolder = new Map();
  const opened = new Set();
  let dialogs = 0;
  let skipped = 0;
  let pages = 0;

  try {
    while (queue.length && pages < DEMO_LIMIT) {
      const path = queue.shift();
      if (seen.has(path)) continue;
      seen.add(path);
      asked = new Map();
      errors = [];
      at = path;
      /* By the link itself when the page shows one, as a visitor would go; by its address otherwise. */
      const link = page.locator(`a[href="${path}"]:visible`).first();
      let clicked = false;
      if (pages > 0 && (await link.count().catch(() => 0))) {
        clicked = await link
          .click({ timeout: 2000 })
          .then(() => page.waitForURL((url) => url.pathname.replace(/\/$/, '') === path, { timeout: 8000 }))
          .then(() => true, () => false);
      }
      if (!clicked) {
        const response = await page.goto(origin + path, { waitUntil: 'load', timeout: 30_000 }).catch((err) => ({ failed: String(err?.message ?? err).split('\n')[0] }));
        if (!response || response.failed) {
          problems.push(`${path}: could not load${response?.failed ? ` (${response.failed})` : ''}`);
          continue;
        }
      }
      await page.waitForTimeout(SETTLE_MS);
      pages += 1;
      const landed = new URL(page.url()).pathname.replace(/\/$/, '') || '/';
      const fail = (line) => problems.push(`${landed}${phone ? ' [phone]' : ''}: ${line}`);

      for (const line of errors) fail(line);
      const total = [...asked.values()].reduce((sum, times) => sum + times, 0);
      for (const [address, times] of asked) if (times > REPEAT_LIMIT) fail(`asks ${address} ${times} times on arriving (at most ${REPEAT_LIMIT}): everything on a page that needs the same records shares one read`);
      if (total > PAGE_LIMIT) fail(`makes ${total} API requests on arriving (at most ${PAGE_LIMIT})`);

      const state = await page.evaluate((refusals) => {
        const text = document.body.innerText;
        return {
          shown: refusals.filter((line) => text.includes(line)),
          scrollWidth: document.documentElement.scrollWidth,
          links: [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.getAttribute('href'), shell: Boolean(a.closest('nav, aside, header')) })),
          actions: [...document.querySelectorAll('button[data-app-action]')].filter((el) => el.getClientRects().length && !el.disabled).map((el) => el.getAttribute('data-app-action')),
        };
      }, texts);
      for (const line of state.shown) fail(`shows "${line}"`);
      if (state.scrollWidth > viewport.width + 1) fail(`is ${state.scrollWidth}px wide in a ${viewport.width}px viewport`);

      for (const { href, shell } of state.links) {
        const to = pathOf(href, origin);
        if (!to) continue;
        if (inDemo(to, base)) {
          if (seen.has(to) || queue.includes(to)) continue;
          const folder = to.slice(0, to.lastIndexOf('/')) || '/';
          const count = perFolder.get(folder) ?? 0;
          if (count >= SIBLING_LIMIT) continue;
          perFolder.set(folder, count + 1);
          queue.push(to);
        } else if (shell && landed !== base && demoOf(to) && demoOf(to) !== base && to !== demoOf(to)) {
          /* The way to another demo is its front page, from the switcher. A link in this demo's rail or bar to a page inside another demo drops the visitor into a different app. */
          fail(`its shell links to ${to}, a page of another demo: a demo's rail leads to its own pages`);
        }
      }

      if (phone) continue;
      for (const action of [...new Set(state.actions)]) {
        if (opened.has(action)) continue;
        opened.add(action);
        const button = page.locator(`button[data-app-action="${action}"]:visible`).first();
        const before = errors.length;
        const shown = await button
          .click({ timeout: 3000 })
          .then(() => page.waitForFunction(dialogShown, null, { timeout: DIALOG_WAIT_MS }))
          .then(() => true, () => false);
        if (!shown) {
          if (local && off) skipped += 1;
          else fail(`pressing the ${action} button opened nothing within ${DIALOG_WAIT_MS}ms`);
          await page.keyboard.press('Escape').catch(() => {});
          continue;
        }
        await page.waitForTimeout(400);
        dialogs += 1;
        for (const line of (await page.evaluate(inspectDialog)) ?? []) fail(`the ${action} dialog: ${line}`);
        for (const line of errors.slice(before)) fail(`opening ${action}: ${line}`);
        await page.keyboard.press('Escape');
        /* A picker inside the form may take the first Escape. */
        const closed = () => page.waitForFunction(() => !window.__walkDialogShown(), null, { timeout: 1500 }).then(() => true, () => false);
        if (!(await closed())) {
          await page.keyboard.press('Escape');
          if (!(await closed())) fail(`the ${action} dialog did not close on Escape`);
        }
      }
    }
  } catch (err) {
    problems.push(`${at}: the walk stopped (${String(err?.message ?? err).split('\n')[0]})`);
  } finally {
    await context.close();
  }
  return { pages, dialogs, skipped, problems: [...new Set(problems)] };
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
  const given = args.find((arg) => /^https?:\/\//.test(arg));
  const server = given ? null : await startServer();
  const origin = (given ?? server.origin).replace(/\/$/, '');
  const local = /\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(origin);
  const texts = refusalTexts();
  const browser = await chromium.launch();
  const problems = [];
  let pages = 0;
  try {
    for (const base of DEMOS.filter((demo) => !only || demo === only)) {
      const desktop = await walk(browser, origin, base, { viewport: DESKTOP, texts, local });
      const phone = await walk(browser, origin, base, { viewport: PHONE, phone: true, texts, local });
      pages += desktop.pages + phone.pages;
      problems.push(...desktop.problems, ...phone.problems);
      const bad = desktop.problems.length + phone.problems.length;
      console.log(`${bad ? '✗' : '✓'} ${base}: ${desktop.pages} pages and ${desktop.dialogs} dialogs at ${DESKTOP.width}px, ${phone.pages} pages at ${PHONE.width}px${desktop.skipped ? ` (${desktop.skipped} dialogs need the demo's store, which is off here)` : ''}`);
      if (desktop.pages < 3) problems.push(`${base}: only ${desktop.pages} pages found to walk: the demo's front page shows no way in`);
    }
  } finally {
    await browser.close();
    server?.stop();
  }
  if (problems.length) {
    console.error(`\nwalk-demos: ${problems.length} problem(s) on ${origin}:\n\n${problems.map((line) => `  ${line}`).join('\n')}\n`);
    process.exit(1);
  }
  console.log(`walk-demos: ${pages} page visits across the demos, nothing a visitor would trip on, on ${origin}`);
}

main().catch((err) => {
  console.error(`walk-demos: ${err.message}`);
  process.exit(1);
});
