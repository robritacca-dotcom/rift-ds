/**
 * lib/css-rules.mjs
 *
 * A stylesheet as a flat list of style rules, for the validators that judge
 * one rule against another (does the element that drops its outline have a
 * focus rule; does a field's error state draw the ring). Grouping at-rules
 * (@layer, @media, @supports, @container) are walked through, so a rule
 * inside one is listed like any other; @keyframes and @font-face are
 * skipped, since their blocks hold no selectors.
 *
 * A helper module, not a chain script: it checks nothing by itself.
 */
import { blankCssComments, lineOf } from './text.mjs';

const GROUPING = /^@(layer|media|supports|container|scope|starting-style)\b/;

/**
 * Every style rule in `css`:
 *   selectors     the selector list, split on top-level commas
 *   declarations  [property, value] pairs, lower-cased property
 *   line          the 1-based line of the selector
 *   comments      the text of the comments inside the block and of the
 *                 comment directly above it (where a ds-allow directive sits)
 */
export function cssRules(css) {
  const blank = blankCssComments(css);
  const rules = [];
  const walkBlock = (from, to) => {
    let i = from;
    let preludeStart = from;
    while (i < to) {
      const ch = blank[i];
      if (ch === ';') {
        preludeStart = i + 1;
      } else if (ch === '{') {
        let depth = 1;
        let j = i + 1;
        while (j < to && depth > 0) {
          if (blank[j] === '{') depth += 1;
          else if (blank[j] === '}') depth -= 1;
          j += 1;
        }
        const prelude = blank.slice(preludeStart, i).trim();
        const bodyStart = i + 1;
        const bodyEnd = j - 1;
        if (GROUPING.test(prelude)) {
          walkBlock(bodyStart, bodyEnd);
        } else if (!prelude.startsWith('@')) {
          const selectorAt = preludeStart + blank.slice(preludeStart, i).search(/\S/);
          const above = css.slice(0, selectorAt).trimEnd();
          const commentAbove = above.endsWith('*/') ? above.slice(above.lastIndexOf('/*')) : '';
          const inside = (css.slice(bodyStart, bodyEnd).match(/\/\*[\s\S]*?\*\//g) ?? []).join(' ');
          rules.push({
            selectors: splitTopLevel(prelude, ',').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean),
            declarations: blank
              .slice(bodyStart, bodyEnd)
              .split(';')
              .map((d) => d.trim())
              .filter((d) => d.includes(':'))
              .map((d) => [d.slice(0, d.indexOf(':')).trim().toLowerCase(), d.slice(d.indexOf(':') + 1).trim()]),
            line: lineOf(css, selectorAt),
            comments: `${commentAbove} ${inside}`,
          });
        }
        i = j;
        preludeStart = j;
        continue;
      }
      i += 1;
    }
  };
  walkBlock(0, blank.length);
  return rules;
}

/** Split on `separator` outside parentheses and brackets. */
export function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    else if (ch === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/** The class names a selector mentions, in order. */
export const classesIn = (selector) => [...selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);

/**
 * The last compound of a selector (the element the rule styles), with any
 * pseudo-element kept: `.a .b:hover::after` gives `.b:hover::after`.
 */
export function subjectOf(selector) {
  let depth = 0;
  let start = 0;
  for (let i = 0; i < selector.length; i += 1) {
    const ch = selector[i];
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    else if (depth === 0 && (ch === ' ' || ch === '>' || ch === '+' || ch === '~')) start = i + 1;
  }
  return selector.slice(start);
}
