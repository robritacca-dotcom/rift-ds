/**
 * capture-template-thumbnails.mjs
 *
 * Re-shoots the site's stills: one JPEG per page per colour mode, in the
 * sets STILL_SETS lists (template-thumbnails.mjs). The /demo carousel's, under
 * website/public/images/demo/, stand in for its live frames on a touch device.
 * The playground's, under website/public/images/templates/, are its rail's: the
 * Templates view's rail shows them so a visitor can see every screen before
 * picking one, while only the picked template runs live in the stage frame.
 * A live preview per template would load every template's whole app at
 * once (a document, React, its charts and its data each), for a strip of
 * pictures a few hundred pixels wide; a still costs one small image.
 *
 * A screenshot cannot be byte-compared against a generator, so this is not
 * a build step, the same footing as capture-readme-banner.mjs: run it
 * whenever a template changes what it shows, or a template is added, and
 * commit the files. validate-template-thumbnails.mjs (in the build) holds
 * the folder to the template list in both directions, so a new template
 * cannot ship without its pictures, but only a person can see whether a
 * picture is current.
 *
 *   node scripts/capture-template-thumbnails.mjs            # serves the build
 *   node scripts/capture-template-thumbnails.mjs <origin>   # shoots a running site
 *   ... --only demo                                         # one set (blocks or demo)
 *
 * The first form needs `npm run build` in website/ first. Shot in the
 * served theme (no stored pick), at a desktop viewport rendered at the set's
 * own scale, so each file is near the size it is shown at rather than a full
 * shot the browser shrinks.
 */
/* global document */
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './served-site.mjs';
import { STILL_SETS, THUMBNAIL_MODES, thumbnailFile } from './template-thumbnails.mjs';

/** The desktop the templates are laid out for, as the stage shows them. */
const VIEWPORT = { width: 1440, height: 900 };

const QUALITY = 78;

const args = process.argv.slice(2);
const onlyAt = args.indexOf('--only');
const only = onlyAt === -1 ? null : args.splice(onlyAt, 2)[1];
const sets = STILL_SETS.filter(({ name }) => onlyAt === -1 || name === only);
if (!sets.length) {
  console.error(`--only takes one of: ${STILL_SETS.map(({ name }) => name).join(', ')}`);
  process.exit(1);
}

let origin = args[0]?.replace(/\/$/, '');
let stop = () => {};
if (!origin) {
  const server = await startServer();
  origin = server.origin;
  stop = server.stop;
}

const browser = await chromium.launch();
try {
  for (const { dir, pages, scale, settle, framed } of sets) for (const mode of THUMBNAIL_MODES) {
    mkdirSync(dir, { recursive: true });
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: scale,
      colorScheme: mode,
    });
    // layout.tsx reads localStorage('theme') in its pre-paint guard, and
    // TemplateShell reads 'template-layout': the stills show the default
    // layout whatever the default happens to be stored as later.
    await context.addInitScript((theme) => {
      try {
        localStorage.setItem('theme', theme);
        localStorage.setItem('template-layout', 'inset');
      } catch {
        /* private mode: the colorScheme hint still applies */
      }
    }, mode);
    for (const { href, slug } of pages()) {
      // A page of its own: a hash alone would not load the next one afresh.
      const page = await context.newPage();
      if (framed) {
        // Any light page of the same origin will hold the frame.
        await page.goto(`${origin}/robots.txt`);
        await page.evaluate((src) => {
          const frame = Object.assign(document.createElement('iframe'), { src });
          frame.style.cssText = 'position: fixed; inset: 0; width: 100%; height: 100%; border: 0;';
          document.body.replaceChildren(frame);
        }, href);
        await page.waitForLoadState('networkidle');
      } else {
        await page.goto(`${origin}${href}`, { waitUntil: 'networkidle', timeout: 60_000 });
      }
      // A dev server's build badge is not part of the page, and at half scale
      // headless Chromium draws a header's backdrop blur as a blot.
      await page.frames().at(-1).addStyleTag({ content: 'nextjs-portal, .ds-progressive-blur { display: none !important; }' });
      await page.waitForTimeout(settle);
      const out = join(dir, thumbnailFile(slug, mode));
      await page.screenshot({ path: out, type: 'jpeg', quality: QUALITY });
      console.log(`✓ ${thumbnailFile(slug, mode)} (${(statSync(out).size / 1024).toFixed(0)} KB)`);
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
  stop();
}
console.log('  Look at every picture before committing: no validator can see them.');
