#!/usr/bin/env node
/**
 * validate-resize-rules.mjs
 *
 * Keeps out the code that makes a page stutter while its width changes: a
 * window dragged by its edge, a rail folding, a panel being widened. What
 * answers a width runs on every frame of those, so it has a few
 * milliseconds, whatever else is on the page.
 *
 * Why: on 2026-12-25 the Rift demo was found to spend about 130ms of the main
 * thread on every step of a window drag, where a comparable dashboard spends
 * 15. Nothing was slow by itself. Nine charts each redrew on every step,
 * most of them below the fold; and three measurements were each handed to
 * the page as a custom property on an ancestor, which restyled everything
 * under it. Each is a line that reads as harmless, so each is refused here:
 *
 *   1. recharts' ResponsiveContainer outside ChartFrame
 *      (src/components/Chart/ChartFrame.tsx), which is what makes charts take
 *      turns and leaves one that is off screen alone.
 *   2. A custom property written from a file that follows a size (a
 *      ResizeObserver, a `resize` listener) and missing from WRITES. A custom
 *      property is inherited: write it on the element that reads it, never on
 *      an ancestor. The table makes each write name where it lands and why
 *      that is small, and a row whose write is gone fails too.
 *   3. A registered property (`@property`) that inherits and is given a
 *      viewport or container length. Registered, it computes to pixels, so
 *      every width is a new value for the whole subtree; an unregistered one
 *      keeps its text and costs nothing.
 *   4. A page the site frames inside another (`<iframe` in website/src) that is
 *      never given stylesheets of its own. Chrome shares one parsed copy
 *      between the two documents, and each step of a resize then lays both
 *      out whole. website/src/lib/own-frame-sheets.ts is the one way out, and
 *      syncFrameTheme and syncTemplateFrame call it.
 *
 * What it cannot see: the cost itself, or a cause that is none of these.
 * scripts/validate-resize-cost.mjs measures the served pages for that.
 *
 * Runs in the `validate-registry` chain, ahead of the other validators: it
 * reads source only. Labs, stories and tests are left out.
 */
import { display, fromRoot, read, walk } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';

const CHART_FRAME = 'src/components/Chart/ChartFrame.tsx';

/** Every custom property written from a file that follows a size: `file element property`, the element as the code names it (and the property's variable, where a variable holds it), and what that element is. Moved to another element, it is a new row. */
const WRITES = new Map(Object.entries({
  'src/behaviors/ScrollRegion.tsx node --ds-scroll-held': "the region's frame, only for one that holds its first column, and that column keeps its width as the frame narrows",
  'src/behaviors/pageSticky.ts part name': "the table's header or its foot, whichever reads it, and only when the value is new",
  'src/behaviors/pageSticky.ts table --ds-dt-body-row-height': 'the table, whose rows keep their height as it narrows, so the value stands still',
  'src/behaviors/useAnchoredPosition.ts panel --ds-anchor-width': "the open popup's own panel",
  'src/chat/ChatLauncher.tsx panel --ds-chat-viewport-height': "the chat's panel on a phone, as the keyboard opens",
  'src/chat/ChatLauncher.tsx panel --ds-chat-viewport-top': "the chat's panel on a phone, as the keyboard opens",
  'src/chat/ChatLauncher.tsx document.documentElement --ds-chat-width': "the root, and so the whole page, but only while the chat's own grip is dragged: the page's inset is sized from it, and no resize writes it",
  'src/chat/ChatLauncher.tsx node --ds-chat-float-x': "the floating chat's panel",
  'src/chat/ChatLauncher.tsx node --ds-chat-float-y': "the floating chat's panel",
  'src/chat/ChatLauncher.tsx node --ds-chat-float-w': "the floating chat's panel",
  'src/chat/ChatLauncher.tsx node --ds-chat-float-h': "the floating chat's panel",
  'src/chat/ChatWidget.tsx railsHostRef.current --ds-chat-artifact-width': "the chat's column host, only while the artifact's grip is dragged",
  'src/chat/ChatWidget.tsx host --ds-chat-artifact-room': "the chat's column host, only in a chat given artifacts",
  'src/chat/ChatWidget.tsx rail --ds-chat-aside-width': "the chat's inline rail, whose pane sets its own width",
  'src/chat/ChatWidget.tsx root --ds-chat-widget-top-rest': 'the chat, once, as its composer takes focus on a phone',
  'src/components/AppLayout/AppLayout.tsx html --ds-chat-dock-start': "the root, with the navigation's far edge, which moves when the rail does and stands still as the window is dragged",
  'src/components/AppLayout/AppLayout.tsx seatBox --ds-app-layout-pair': 'the seat a docked panel is drawn in, which is empty until one opens',
  'src/components/AppSidebar/AppSidebar.tsx el --ds-app-sidebar-tab-dir': 'the two tab panels trading places, once per switch',
  'src/components/ChatThread/ChatThread.tsx container --ds-chat-thread-gutter': "the thread, with its scrollbar's width, which stands still",
  'src/components/Composer/Composer.tsx content --ds-composer-text-height': "the composer's own content box",
  'src/components/Composer/Composer.tsx content --ds-composer-text-width': "the composer's own content box",
  'src/components/Composer/Composer.tsx contentRef.current --ds-composer-text-width': "the composer's own content box",
  'src/components/Composer/Composer.tsx menu --ds-composer-mention-line-top': "the composer's open mention menu",
  'src/components/Composer/Composer.tsx menu --ds-composer-mention-line-bottom': "the composer's open mention menu",
  'src/components/DataTable/DataTable.tsx node name': "the table, only while a column's grip is dragged or its widths change: every cell in the column reads it",
  'src/components/NotificationCenter/NotificationCenter.tsx row --ds-notification-item-height': "one notification's row",
  'src/components/SiteHeader/SiteHeader.tsx header --ds-site-header-menu-height': 'the site header, while its menu is open',
  'src/components/SiteHeader/SiteHeader.tsx header --ds-site-header-nav-start': 'the site header, while its menu is open',
  'website/src/app/demo/(landing)/DemoShowcase.tsx bleed --bleed-width': "the showcase's bleed, which reads it for its own width",
  'website/src/components/TemplateFrame/TemplateFrame.tsx doc.documentElement --layout-viewport-height': "a framed page's own root, when the frame's height is set",
  'website/src/components/TemplateFrame/TemplateFrame.tsx shell --frame-scale': "the frame's shell, around one iframe",
}));

const SKIP = /(\.stories\.|\.test\.|\.generated\.|\/labs\/)/;
const sources = [
  ...walk(fromRoot('src'), (name) => /\.(ts|tsx)$/.test(name)),
  ...walk(fromRoot('website', 'src'), (name) => /\.(ts|tsx)$/.test(name)),
].filter((file) => !SKIP.test(display(file)));
const sheets = [
  ...walk(fromRoot('src'), (name) => name.endsWith('.css')),
  ...walk(fromRoot('website', 'src'), (name) => name.endsWith('.css')),
].filter((file) => !SKIP.test(display(file)));

const errors = [];
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
const seen = new Set();

for (const file of sources) {
  const path = display(file);
  const text = read(file);
  if (path !== CHART_FRAME && /import[^;]*\bResponsiveContainer\b[^;]*from\s*['"]recharts['"]/.test(text)) {
    errors.push(`${path} draws in recharts' ResponsiveContainer, which redraws its chart in every frame of a resize. Draw it in ChartFrame (${CHART_FRAME}), or use the library's chart.`);
  }
  if (path.startsWith('website/') && /<iframe\b/.test(text) && !/\b(?:ownFrameSheets|syncFrameTheme|syncTemplateFrame)\(/.test(text)) {
    errors.push(`${path} frames a page and never gives it stylesheets of its own, so every step of a resize lays out both documents whole. Call ownFrameSheets (website/src/lib/own-frame-sheets.ts) on the frame's document once it has loaded.`);
  }
  if (!/new ResizeObserver\(|addEventListener\(\s*['"]resize['"]/.test(text)) continue;
  for (const match of text.matchAll(/([\w.?!]+?)[?!]?\.style\.setProperty\(\s*(?:['"`](--[\w-]+)['"`]|([\w.]+))/g)) {
    const key = `${path} ${match[1]} ${match[2] ?? match[3]}`;
    seen.add(key);
    if (WRITES.has(key)) continue;
    errors.push(
      `${path}:${lineOf(text, match.index)} writes ${match[2] ?? `a property named by \`${match[3]}\``} on \`${match[1]}\` in a file that follows a size. A custom property is inherited, so one written on an ancestor restyles everything under it on each frame of a resize. ` +
        'Write it on the element that reads it, then add it to WRITES in scripts/validate-resize-rules.mjs with where it lands.',
    );
  }
}
for (const key of WRITES.keys()) if (!seen.has(key)) errors.push(`WRITES names "${key}", which is no longer written. Remove the row from scripts/validate-resize-rules.mjs.`);

const FOLLOWS = /\d(?:cq(?:w|h|i|b|min|max)|[sld]?v(?:w|h|i|b|min|max))\b/;
const registered = new Map();
const css = sheets.map((file) => ({ path: display(file), text: read(file).replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' ')) }));
for (const { path, text } of css) {
  for (const [, name, body] of text.matchAll(/@property\s+(--[\w-]+)\s*\{([^}]*)\}/g)) if (/inherits:\s*true/.test(body)) registered.set(name, path);
}
for (const { path, text } of css) {
  for (const match of text.matchAll(/(--[\w-]+)\s*:([^;{}]*)/g)) {
    if (!registered.has(match[1]) || !FOLLOWS.test(match[2])) continue;
    errors.push(`${path}:${lineOf(text, match.index)} gives ${match[1]} a length that follows the page's width, and ${registered.get(match[1])} registers it as inherited, so every width restyles everything under it. Register it with \`inherits: false\` and pass it down with \`inherit\` only along the way to what reads it (PageBackdrop.css is the pattern).`);
  }
}

finish(
  '✗ Resize rules validation failed:',
  errors,
  `✓ Resize rules hold — charts draw in ChartFrame, ${seen.size} custom properties written as a size changes each land on what reads them, every framed page has its own stylesheets, and no inherited length follows the page's width (${sources.length} modules, ${sheets.length} stylesheets).`,
);
