#!/usr/bin/env node
/**
 * validate-has-subjects.mjs
 *
 * A selector whose `:has()` sits on an ancestor must style a named element,
 * never "any element": its subject (the last compound) carries a class, an
 * attribute or an id, or is a table cell or row, a form field or an option.
 *
 * Why: when a `:has()` anchors a compound before the subject
 * (`.row:has(…) > *`), Chrome cannot tell which elements a DOM change could
 * restyle unless the subject is selective. With one such rule loaded, every
 * DOM change anywhere in the document (a streamed chat token, a chart
 * measuring a label, any React commit) restyles every element the subject
 * could match, which on a full page is the whole tree. The argument does not
 * matter (`.a:has(.b) > *` costs the same as `.a:has(+ .b) > *`), and a
 * `:has()` on the subject itself (`p:has(> strong)`) costs nothing. Measured on
 * the site on 2026-12-07 in Chrome at 144Hz: Table's
 * `.ds-table__row:has(+ .ds-table__row--selected) > *` and six rules like
 * it turned a 0.5ms text change into 15 to 30ms on every page (Table's
 * stylesheet rides the shared chunk), and a chart's 250 label measurements
 * into a 2s freeze. The same selector with `> :where(td, th)` costs nothing
 * and matches the same cells, at the same specificity.
 *
 * So, over the package's stylesheets (src/components, src/chat,
 * src/behaviors) and the website's (website/src): a selector with a
 * `:has(` before its subject, whose subject (pseudo-classes and
 * pseudo-elements set aside) names no class, attribute or id and no element
 * in SELECTIVE_TYPES, fails. `> *`, `> :first-child`, `> :last-child` and `div` are what it
 * catches. Wrap a class in `:where()` to keep the old specificity.
 *
 * Sanctioned in place with `ds-allow(has): <reason>` in the rule, in the
 * comment directly above it, or file-wide with `ds-allow-file(has)`, for a
 * rule measured cheap (the reason names the measurement). The category is
 * owned by scripts/validate-css-directives.mjs.
 *
 * What it cannot see: the cost itself, which only a browser measures. The
 * perf-audit skill owns the measuring.
 *
 * Runs in the `validate-registry` chain: it reads source only.
 */
import { display, fromRoot, read, walk } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';
import { cssRules, splitTopLevel, subjectOf } from './lib/css-rules.mjs';

/** Element types rare enough in a document that a subject naming one restyles little. */
const SELECTIVE_TYPES = new Set(['td', 'th', 'tr', 'thead', 'tbody', 'input', 'select', 'textarea', 'option', 'img', 'svg', 'video', 'iframe', 'canvas']);

/** True when a compound names a class, attribute, id or selective type, inside :is()/:where() included. */
function isSelective(compound) {
  /* What :not() names does not narrow the match. */
  const bare = compound.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '').replace(/::[\w-]+(\([^)]*\))?/g, '');
  if (/[.#[]/.test(bare.replace(/:has\((?:[^()]|\([^()]*\))*\)/g, ''))) return true;
  const types = [...bare.replace(/:has\((?:[^()]|\([^()]*\))*\)/g, '').matchAll(/(?:^|[\s(,])([a-z][a-z0-9]*)(?=[.:#[,)\s]|$)/g)].map((m) => m[1]);
  return types.length > 0 && types.every((t) => SELECTIVE_TYPES.has(t));
}

const errors = [];
let checked = 0;
let sanctioned = 0;
const isCss = (name) => name.endsWith('.css');
const files = [
  ...['components', 'chat', 'behaviors'].flatMap((dir) => walk(fromRoot('src', dir), isCss)),
  ...walk(fromRoot('website', 'src'), isCss),
];

for (const file of files) {
  const css = read(file);
  const fileWide = /ds-allow-file\(has\)/.test(css);
  for (const rule of cssRules(css)) {
    for (const selector of rule.selectors) {
      const subject = subjectOf(selector.trim());
      /* Only a :has() on an ancestor compound is costly; one on the subject itself is not. */
      if (!selector.trim().slice(0, selector.trim().length - subject.length).includes(':has(')) continue;
      checked += 1;
      const alternatives = subject.startsWith(':is(') || subject.startsWith(':where(')
        ? splitTopLevel(subject.slice(subject.indexOf('(') + 1, subject.lastIndexOf(')')), ',')
        : [subject];
      if (isSelective(subject) || alternatives.every(isSelective)) continue;
      if (fileWide || /ds-allow\(has\)/.test(rule.comments)) {
        sanctioned += 1;
        continue;
      }
      errors.push(
        `${display(file)}:${rule.line} — "${selector.trim()}" has a :has() on an ancestor and an unselective subject ("${subject || '*'}"). ` +
          `Name the element it styles (a class, or td/th for a table cell), wrapped in :where() to keep the ` +
          `specificity: "> *" becomes "> :where(td, th)" or "> :where(.x)". A :has() rule ending in "any element" ` +
          `after an ancestor :has() makes Chrome restyle the whole page on every DOM change. If the rule is measured cheap, say so in ` +
          `place with /* ds-allow(has): <the measurement> */.`
      );
    }
  }
}

finish(
  '✗ :has() subject validation failed:',
  errors,
  `✓ :has() subjects hold — ${checked} selector(s) across ${files.length} stylesheet(s) carry a :has() on an ancestor, ` +
    `each naming the element it styles (${sanctioned} sanctioned with ds-allow(has)).`
);
