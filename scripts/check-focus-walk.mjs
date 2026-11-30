#!/usr/bin/env node
/**
 * check-focus-walk.mjs
 *
 * Tabs through the served template screens the way a keyboard user would,
 * and reports every stop that cannot be seen where it lands.
 *
 * The focus contract (src/stories/FocusContract.stories.tsx) holds each
 * component alone. A page composes them under chrome the component never
 * sees: a sticky toolbar, a fixed tab bar, a docked chat panel. A control
 * the browser scrolls into view on focus can still end up underneath one of
 * those (WCAG 2.4.11, Focus Not Obscured), and only a real page at a real
 * width shows it. So, for every template route (the hrefs of
 * templatesSidebarLinks in website/src/config/navigation.ts) at a desktop
 * and a phone width, it presses Tab from the top of the page and, at each
 * stop, reads the page:
 *
 *   invisible   the stop has no box, or is hidden, so focus is somewhere a
 *               person cannot see (a collapsed list left in the tab order)
 *   off-screen  its centre is outside the viewport after the browser's own
 *               scroll into view
 *   covered     the element drawn at its centre is not the stop: named as
 *               sticky or fixed chrome when the cover is positioned that
 *               way, and as a plain cover (a clip, an overlap) otherwise
 *   lost        Tab left focus on the page body part-way through the walk
 *
 * Run on demand, in no chain and not in `verify` or CI. It needs the
 * finished website build and a real browser, like the served-site checks,
 * but it is not a gate yet: the templates have never been walked, so a
 * first run reports whatever is there, and making it a gate means deciding
 * which findings to fix and which to pin, which is the owner's call. Until
 * then it is a report, the way scripts/check-responsive-layout.mjs is for
 * layout. It exits 1 when it finds anything, so a later gate is a line in
 * `verify` and CI's website job, added together.
 *
 *   npm --prefix website run build        (once, or after a change)
 *   node scripts/check-focus-walk.mjs                     every template
 *   node scripts/check-focus-walk.mjs /templates/analytics /components/button
 */
/* global window, document, getComputedStyle -- page.evaluate() callbacks execute in the browser */
import { chromium } from 'playwright';
import { fromRoot, read } from './lib/fs.mjs';
import { startServer } from './served-site.mjs';

const WIDTHS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 375, height: 812 },
];
/** A page with more stops than this is walked this far and says so. */
const STOP_LIMIT = 80;

/** The template routes: every /templates/<slug> href in the nav's template list. */
function templateRoutes() {
  const nav = read(fromRoot('website', 'src', 'config', 'navigation.ts'));
  const start = nav.indexOf('export const templatesSidebarLinks');
  const block = nav.slice(start, nav.indexOf('\n];', start));
  return [...new Set([...block.matchAll(/href:\s*"(\/templates\/[a-z0-9-]+)"/g)].map((m) => m[1]))];
}

/**
 * Runs in the page: resolves once the focused element has stopped moving.
 * The browser scrolls a focused element into view, smoothly where the page
 * asks for it, and a skip link slides in: a position read mid-move reports
 * a stop as off screen that is about to arrive.
 */
function settled() {
  return new Promise((resolve) => {
    let last = '';
    let same = 0;
    const started = Date.now();
    const tick = () => {
      const rect = (document.activeElement ?? document.body).getBoundingClientRect();
      const now = `${Math.round(rect.left)},${Math.round(rect.top)},${window.scrollX},${window.scrollY}`;
      same = now === last ? same + 1 : 0;
      last = now;
      if (same >= 6 || Date.now() - started > 2500) resolve();
      else window.requestAnimationFrame(tick);
    };
    tick();
  });
}

/** Runs in the page: what is wrong with the focused element, or null. */
function inspectFocus() {
  const describe = (el) => {
    const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 32);
    const cls = typeof el.className === 'string' && el.className ? `.${el.className.split(/\s+/)[0]}` : '';
    return `<${el.tagName.toLowerCase()}${cls}>${name ? ` "${name}"` : ''}`;
  };
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return { id: 'body', problem: 'lost' };
  const id = describe(el);
  if (!el.checkVisibility({ visibilityProperty: true })) return { id, problem: 'invisible', detail: 'it is hidden' };
  // A visually hidden native input is seen as the label or wrapper around it.
  let box = el;
  const own = el.getBoundingClientRect();
  if (own.width <= 2 || own.height <= 2 || getComputedStyle(el).opacity === '0') box = el.closest('label') ?? el.parentElement ?? el;
  const rect = box.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return { id, problem: 'invisible', detail: 'it has no box' };
  // Clipped away by an ancestor that hides its overflow (a collapsed list).
  for (let up = box.parentElement; up; up = up.parentElement) {
    const style = getComputedStyle(up);
    if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
    const clip = up.getBoundingClientRect();
    if (rect.bottom <= clip.top || rect.top >= clip.bottom || rect.right <= clip.left || rect.left >= clip.right) {
      if (style.overflowY === 'hidden' || style.overflowY === 'clip' || style.overflowX === 'hidden' || style.overflowX === 'clip') {
        return { id, problem: 'invisible', detail: `it is clipped away by ${describe(up)}` };
      }
    }
  }
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) {
    return { id, problem: 'off-screen', detail: `its centre is at ${Math.round(x)}, ${Math.round(y)}` };
  }
  if (getComputedStyle(box).pointerEvents === 'none') return { id, problem: null };
  const hit = document.elementFromPoint(x, y);
  if (!hit || hit === box || box.contains(hit) || el.contains(hit)) return { id, problem: null };
  if (box instanceof window.SVGElement && hit instanceof window.SVGElement && hit.contains(box)) return { id, problem: null };
  let chrome = null;
  for (let up = hit; up && up !== document.body; up = up.parentElement) {
    const position = getComputedStyle(up).position;
    if (position === 'fixed' || position === 'sticky') {
      // Chrome the stop itself lives in is not on top of it.
      if (!up.contains(box)) chrome = up;
      break;
    }
  }
  return chrome
    ? { id, problem: 'covered', detail: `it sits under ${getComputedStyle(chrome).position} chrome ${describe(chrome)}` }
    : { id, problem: 'covered', detail: `${describe(hit)} is drawn over it` };
}

async function walk(browser, origin, route, size) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: size.name === 'phone' });
  const page = await context.newPage();
  const findings = [];
  let stops = 0;
  try {
    await page.goto(origin + route, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForTimeout(1000);
    const seen = new Set();
    for (; stops < STOP_LIMIT; stops += 1) {
      await page.keyboard.press('Tab');
      await page.evaluate(settled);
      const result = await page.evaluate(inspectFocus);
      if (result.problem === 'lost') {
        // Past the last stop the browser hands focus to its own chrome: the end of the walk.
        if (stops > 0) break;
        findings.push('the first Tab left focus on the page body');
        break;
      }
      const key = `${result.id}@${stops < 3 ? stops : ''}`;
      if (seen.has(result.id) && stops > 3 && seen.size < stops - 2) break; // wrapped round
      seen.add(key.split('@')[0]);
      if (result.problem) findings.push(`stop ${stops + 1} ${result.id}: ${result.problem}, ${result.detail}`);
    }
  } catch (error) {
    findings.push(`the walk failed: ${error.message.split('\n')[0]}`);
  } finally {
    await context.close();
  }
  return { findings, stops };
}

async function main() {
  const asked = process.argv.slice(2).filter((arg) => arg.startsWith('/'));
  const routes = asked.length > 0 ? asked : templateRoutes();
  if (routes.length === 0) throw new Error('no template routes found in website/src/config/navigation.ts');
  const server = await startServer();
  const browser = await chromium.launch();
  let total = 0;
  try {
    for (const route of routes) {
      for (const size of WIDTHS) {
        const { findings, stops } = await walk(browser, server.origin, route, size);
        const label = `${route} [${size.name} ${size.width}]`;
        if (findings.length === 0) {
          console.log(`✓ ${label}: ${stops} stops${stops === STOP_LIMIT ? ' (the limit; the page has more)' : ''}`);
        } else {
          total += findings.length;
          console.error(`✗ ${label}: ${findings.length} of ${stops} stops\n${findings.map((f) => `    - ${f}`).join('\n')}`);
        }
      }
    }
  } finally {
    await browser.close();
    server.stop();
  }
  if (total > 0) {
    console.error(`\ncheck-focus-walk: ${total} focus stop(s) a keyboard user cannot see, across ${routes.length} route(s).`);
    process.exit(1);
  }
  console.log(`check-focus-walk: ${routes.length} route(s) walked at ${WIDTHS.length} widths, every stop visible where it lands.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
