#!/usr/bin/env node
/**
 * validate-scrollbars.mjs
 *
 * A scrollbar that takes up room is one a reader can see. Two rules, over the
 * package's stylesheets and the website's:
 *
 *   1. `scrollbar-color` is inherited, so a rule that hides a region's bar
 *      (`scrollbar-color: transparent transparent`) hides the bar of every
 *      scroller inside it. Its stylesheet gives the children one back:
 *      `:where(.region > *) { scrollbar-color: <thumb> transparent; }`.
 *   2. A rule that floats (`z-index` on a --layer-dropdown or --layer-floating
 *      token) and scrolls down draws its own thin bar: `scrollbar-width` and
 *      `scrollbar-color` both set.
 *
 * Why: on Windows a scrollbar takes about 15px of its box. AppLayout's hidden
 * bar was inherited by a Dropdown inside it, which then showed an empty strip
 * down its side; on a Mac, whose bars overlay the content, nothing showed.
 *
 * What it cannot see: a scroller inside a popup whose own rule does not float
 * (EntitySwitcher's list), beyond what rule 1 gives it.
 *
 * Runs in the `validate-registry` chain: it reads source only.
 */
import { display, fromRoot, read, walk } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';
import { cssRules, splitTopLevel } from './lib/css-rules.mjs';

const isCss = (name) => name.endsWith('.css');
const files = [
  ...['components', 'chat', 'behaviors'].flatMap((dir) => walk(fromRoot('src', dir), isCss)),
  ...walk(fromRoot('website', 'src'), isCss),
];

const HIDDEN = /^transparent\s+transparent$/;
const FLOATS = /var\(--layer-(dropdown|floating)\)/;
const errors = [];
let hidden = 0;
let floating = 0;

for (const file of files) {
  const rules = cssRules(read(file)).map((rule) => ({ ...rule, set: new Map(rule.declarations) }));
  /* Every `X > *` this sheet gives a visible bar, with or without its :where(). */
  const restored = new Set(
    rules
      .filter(({ set }) => set.has('scrollbar-color') && !HIDDEN.test(set.get('scrollbar-color')))
      .flatMap(({ selectors }) => selectors)
      .flatMap((s) => (s.startsWith(':where(') && s.endsWith(')') ? splitTopLevel(s.slice(7, -1), ',') : [s]))
      .map((s) => s.trim()),
  );
  for (const { selectors, set, line } of rules) {
    if (HIDDEN.test(set.get('scrollbar-color') ?? '')) {
      for (const selector of selectors) {
        hidden += 1;
        if (restored.has(`${selector} > *`)) continue;
        errors.push(
          `${display(file)}:${line} — "${selector}" hides its scrollbar and passes that on to every scroller inside it. ` +
            `Add :where(${selector} > *) { scrollbar-color: var(--color-bg-container-border) transparent; } to this file.`,
        );
      }
    }
    const scrolls = /auto|scroll/.test(set.get('overflow-y') ?? set.get('overflow') ?? '');
    if (scrolls && FLOATS.test(set.get('z-index') ?? '')) {
      floating += 1;
      if (set.has('scrollbar-width') && set.has('scrollbar-color')) continue;
      errors.push(
        `${display(file)}:${line} — "${selectors.join(', ')}" floats and scrolls with no scrollbar of its own. ` +
          'Add scrollbar-width: thin; and scrollbar-color: var(--color-bg-container-border) transparent;.',
      );
    }
  }
}

finish(
  '✗ Scrollbar validation failed:',
  errors,
  `✓ Scrollbars hold — ${hidden} region(s) hide only their own bar, and ${floating} floating list(s) draw a thin one.`,
);
