/**
 * template-thumbnails.mjs
 *
 * The one definition of the site's stills, shared by the capture script and
 * the validator: which pages have one, and where each mode's file lives.
 * Two sets. The playground's Blocks view
 * (website/src/app/playground/TemplatesRail.tsx) shows the catalogue's
 * blocks, as the cards on /blocks do on a touch device, and the /demo carousel
 * (website/src/app/demo/(landing)/DemoShowcase.tsx) shows its screens as
 * pictures on a touch device, where a live frame of each would run the tab
 * out of memory. Each builds the same paths from the same list.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Where the thumbnails live on disk; served from /images/templates/. */
export const THUMBNAIL_DIR = join(repoRoot, 'website', 'public', 'images', 'templates');

/** Both colour modes, each shot in its own: the rail shows the visitor's. */
export const THUMBNAIL_MODES = ['light', 'dark'];

/** Where the demo carousel's stills live; served from /images/demo/. */
export const DEMO_STILL_DIR = join(repoRoot, 'website', 'public', 'images', 'demo');

const DEMOS = join(repoRoot, 'website', 'src', 'data', 'demos', 'registry.json');

const BLOCKS = join(repoRoot, 'src', 'cli', 'templates', 'blocks', 'registry.json');

/** The pages the rail offers, in its order. */
export const thumbnailTemplates = () =>
  JSON.parse(readFileSync(BLOCKS, 'utf8'))
    .blocks.filter((block) => block.category)
    .map(({ name, label }) => ({ slug: name, label, href: `/blocks/${name}/preview` }));

/** One template's file name in one mode. */
export const thumbnailFile = (slug, mode) => `${slug}-${mode}.jpg`;

/** The demo carousel's slides, as DemoShowcase builds them: the Rift demo's pages with a `tryThis`, and a row opened where one names it. */
export const demoScreens = () =>
  JSON.parse(readFileSync(DEMOS, 'utf8'))
    .demos.find((demo) => demo.id === 'rift')
    .pages.flatMap((page) => [page, ...(page.children ?? [])])
    .filter((page) => page.tryThis)
    .flatMap(({ id, path, sample, opened }) => {
      const href = sample ? `${path}?sample=1` : path;
      return [{ slug: id, href }, ...(opened ? [{ slug: `${id}-${opened.view}`, href: `${href}#${opened.view}` }] : [])];
    });

/** Every set of stills: its folder, its pages, how it is shot, and what its owner is called. */
export const STILL_SETS = [
  /* Half scale: a 720x450 file, sharp at the rail's width on a retina screen. */
  { name: 'blocks', dir: THUMBNAIL_DIR, pages: thumbnailTemplates, scale: 0.5, settle: 2_500 },
  /* Full scale: a slide is most of a phone's width, on a screen of three pixels to the point. Framed, because
     only a frame may ask for the sample visit, and longer to settle, because the dashboard waits on its shader. */
  { name: 'demo', dir: DEMO_STILL_DIR, pages: demoScreens, scale: 1, settle: 7_000, framed: true },
];
