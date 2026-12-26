/**
 * What moves with the chat's edge while its grip is dragged.
 *
 * The panel's width is one custom property on <html>, and anything on the page
 * may be sized from it: the panel, an app shell's room, a site's body padding,
 * a notice kept clear of the panel. A custom property is inherited, so writing
 * it there restyles every element on the page, which on each frame of a drag
 * is more than a frame can hold (40 to 90ms). So the drag leaves it alone. It
 * finds the few elements whose own styles read the width, works out how far
 * each of their lengths moves with it, and moves those lengths; the property
 * is written once, as the grip is let go.
 *
 * They are found by reading the page's stylesheets, not from a list, so a
 * host's own rule follows the edge with nothing to register. A rule on a
 * pseudo-element, or in a sheet from another origin, catches up on release.
 */

const WIDTH = '--ds-chat-width';
/** Far enough to measure a slope between two whole pixels, near enough to cross no limit. */
const PROBE = 8;
const LENGTHS = ['padding-left', 'padding-right', 'margin-left', 'margin-right', 'left', 'right', 'width'] as const;

interface Follower {
  style: CSSStyleDeclaration;
  property: string;
  from: number;
  slope: number;
  was: string;
}

const styleRules = (rules: CSSRuleList, into: CSSStyleRule[]) => {
  for (const rule of rules) {
    if (rule instanceof CSSStyleRule) into.push(rule);
    else if ('cssRules' in rule) styleRules(rule.cssRules as CSSRuleList, into);
  }
};

let cache: { sheets: number; selectors: string[] } | null = null;

/** Every selector that sizes something from the width, straight or through a property made from it. */
function readers(): string[] {
  const sheets = document.styleSheets;
  if (cache?.sheets === sheets.length) return cache.selectors;
  const rules: CSSStyleRule[] = [];
  for (const sheet of sheets) {
    try {
      styleRules(sheet.cssRules, rules);
    } catch {
      /* Another origin's sheet cannot be read. */
    }
  }
  const texts = rules.map((rule) => rule.style.cssText);
  const names = new Set([WIDTH]);
  const selectors = new Set<string>();
  for (let before = 0; before !== names.size; ) {
    before = names.size;
    const reads = new RegExp(`var\\((?:${[...names].join('|')})\\s*[,)]`);
    texts.forEach((text, i) => {
      if (!text.includes('var(--') || !reads.test(text)) return;
      for (const declaration of text.split(';')) {
        if (!reads.test(declaration)) continue;
        const name = declaration.slice(0, declaration.indexOf(':')).trim();
        if (name.startsWith('--')) names.add(name);
        else selectors.add(rules[i].selectorText);
      }
    });
    /* One set inline on <html>, as a host's own code does. */
    const root = document.documentElement.style;
    for (const name of root) if (name.startsWith('--') && reads.test(`${root.getPropertyValue(name)}`)) names.add(name);
  }
  cache = { sheets: sheets.length, selectors: [...selectors] };
  return cache.selectors;
}

/** Reads the stylesheets ahead of the press, so the drag starts at once. */
export function prepareWidthFollowers() {
  readers();
}

/**
 * Starts following from `width`. `move` puts every follower where it would be
 * at another width; `release` writes the width on <html> and lets them go.
 */
export function followWidth(width: number) {
  const root = document.documentElement;
  const elements = new Set<HTMLElement>();
  for (const selector of readers()) {
    try {
      for (const element of document.querySelectorAll<HTMLElement>(selector)) if (element !== root) elements.add(element);
    } catch {
      /* A selector this browser does not take in a query. */
    }
  }
  const measure = () => [...elements].map((element) => {
    const style = getComputedStyle(element);
    /* A box in the page's flow is as wide as its room; only one out of it has a width to set. */
    const placed = style.position === 'fixed' || style.position === 'absolute';
    return LENGTHS.map((name) => (name === 'width' && !placed ? NaN : parseFloat(style.getPropertyValue(name))));
  });
  /* One that glides would still be where it was when it is measured. */
  const glides = [...elements].map(({ style }) => [style, style.getPropertyValue('transition')] as const);
  for (const [style] of glides) style.setProperty('transition', 'none');
  const before = root.style.getPropertyValue(WIDTH);
  /* Each write here restyles the page, so the first is left out where it says what is already so. */
  if (parseFloat(getComputedStyle(root).getPropertyValue(WIDTH)) !== width) root.style.setProperty(WIDTH, `${width}px`);
  const here = measure();
  root.style.setProperty(WIDTH, `${width + PROBE}px`);
  const there = measure();
  if (before) root.style.setProperty(WIDTH, before);
  else root.style.removeProperty(WIDTH);
  measure();
  for (const [style, was] of glides) {
    if (was) style.setProperty('transition', was);
    else style.removeProperty('transition');
  }

  const followers: Follower[] = [];
  [...elements].forEach((element, i) => {
    LENGTHS.forEach((property, j) => {
      const slope = (there[i][j] - here[i][j]) / PROBE;
      if (slope) followers.push({ style: element.style, property, from: here[i][j], slope, was: element.style.getPropertyValue(property) });
    });
  });

  let last = width;
  return {
    move(next: number) {
      last = next;
      for (const { style, property, from, slope } of followers) style.setProperty(property, `${from + slope * (next - width)}px`);
    },
    release() {
      if (last !== width) root.style.setProperty(WIDTH, `${last}px`);
      for (const { style, property, was } of followers) {
        if (was) style.setProperty(property, was);
        else style.removeProperty(property);
      }
    },
  };
}
