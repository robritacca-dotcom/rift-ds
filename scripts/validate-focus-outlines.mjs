#!/usr/bin/env node
/**
 * validate-focus-outlines.mjs
 *
 * An element that drops the browser's focus outline must draw its own.
 *
 * `outline: none` is how a component swaps the browser's ring for the
 * system's, and it is also how a control ends up with no focus indicator
 * at all: Slider shipped that way until 2026-11-30, its track dropping the
 * outline with no rule putting one back, and nothing noticed, because axe
 * cannot see whether focus is visible. So, over the stylesheets that ship in
 * the package (src/components, src/chat, src/behaviors):
 *
 *   a rule that sets `outline: none` (or `0`) on an element needs, in the
 *   same file, a rule for that same element under `:focus-visible`,
 *   `:focus`, `:focus-within` or `:has(:focus-visible)` that draws an
 *   indicator: an outline, a box-shadow, a border or a background.
 *
 * "The same element" is the last class of the selector's subject compound
 * (`.ds-slider__input` in `.ds-slider .ds-slider__input:hover`); the
 * focus rule must name that class somewhere in a selector that carries the
 * focus pseudo-class, so `.x:focus-visible`, `.x:focus-visible::thumb` and
 * `.wrap:focus-within .x` all count. A rule that drops the outline and
 * draws the indicator itself (`.x:focus { outline: none; border-color: … }`)
 * passes on its own.
 *
 * Sanctioned in place with `ds-allow(focus): <reason>` in the rule, in the
 * comment directly above it, or file-wide with `ds-allow-file(focus)`: an
 * element that is never a tab stop (a panel focused by script, a bare text
 * run whose wrapper draws the ring), where the reason names what shows the
 * focus instead. The category is owned by scripts/validate-css-directives.mjs.
 *
 * What it cannot see: whether the indicator is visible against what is
 * behind it (scripts/validate-theme-presets.mjs holds the ring's contrast)
 * or drawn at all in a browser (src/stories/FocusContract.stories.tsx).
 *
 * Runs in the `validate-registry` chain: it reads source only.
 */
import { display, fromRoot, read, walk } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';
import { classesIn, cssRules, subjectOf } from './lib/css-rules.mjs';

const FOCUS = /:focus(-visible|-within)?\b/;
const dropsOutline = ([property, value]) =>
  (property === 'outline' || property === 'outline-style' || property === 'outline-width') &&
  /^(none|0(px)?)(\s*!important)?$/.test(value);
const drawsIndicator = ([property, value]) => {
  if (/^(none|0(px)?|transparent|inherit|unset|initial)(\s*!important)?$/.test(value)) return false;
  return (
    /^outline(-color|-style|-width)?$/.test(property) ||
    property === 'box-shadow' ||
    /^border(-(color|width|style|block|inline|top|bottom|left|right|block-start|block-end|inline-start|inline-end)(-color|-width|-style)?)?$/.test(property) ||
    /^background(-color|-image)?$/.test(property)
  );
};

/** The class that names the element a selector styles, or null. */
const elementKey = (selector) => classesIn(subjectOf(selector).replace(/:(?:not|is|where|has)\([^)]*\)/g, '')).pop() ?? null;

const errors = [];
let dropped = 0;
let sanctioned = 0;
const files = ['components', 'chat', 'behaviors'].flatMap((dir) => walk(fromRoot('src', dir), (name) => name.endsWith('.css')));

for (const file of files) {
  const css = read(file);
  const fileWide = /ds-allow-file\(focus\)/.test(css);
  const rules = cssRules(css);
  /* Every class a focus rule that draws an indicator names. */
  const indicated = new Set();
  for (const rule of rules) {
    if (!rule.declarations.some(drawsIndicator)) continue;
    for (const selector of rule.selectors) {
      if (FOCUS.test(selector)) for (const name of classesIn(selector)) indicated.add(name);
    }
  }
  for (const rule of rules) {
    if (!rule.declarations.some(dropsOutline)) continue;
    for (const selector of rule.selectors) {
      dropped += 1;
      if (fileWide || /ds-allow\(focus\)/.test(rule.comments)) {
        sanctioned += 1;
        continue;
      }
      const key = elementKey(selector);
      if (key && indicated.has(key)) continue;
      errors.push(
        `${display(file)}:${rule.line} — "${selector}" drops its outline and no rule in the file draws a focus ` +
          `indicator for ${key ? `.${key}` : 'it'}. Add a :focus-visible rule for it (the system ring is ` +
          `outline: 2px solid var(--color-action-primary-bg) at a 2px offset), or, when it is never a tab stop ` +
          `or another element shows its focus, say so in place with /* ds-allow(focus): <what shows the focus> */.`
      );
    }
  }
}

finish(
  '✗ Focus outline validation failed:',
  errors,
  `✓ Focus outlines hold — ${dropped} selector(s) across ${files.length} stylesheet(s) drop the browser outline ` +
    `and each draws its own indicator (${sanctioned} sanctioned with ds-allow(focus)).`
);
