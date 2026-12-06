#!/usr/bin/env node
/**
 * validate-theme-presets.mjs
 *
 * The completeness gate on the theme presets — separate from
 * the freshness check in validate-generated-files.mjs on purpose: that one
 * proves the shipped CSS matches the composer; this one proves the
 * composer's output actually delivers "one data-brand attribute, whole
 * site rethemed" for every preset in THEME_PRESETS
 * (website/src/lib/theme/presets.ts), in both themes:
 *
 *   a. Every override NAME resolves — each custom property
 *      presetOverrides(preset, theme) emits must exist in
 *      src/tokens/registry.json, as a --primitive-* in
 *      tokens-primitives.css, or as one of the icon font's axis hooks
 *      (the --material-symbols-* properties src/fonts/material-symbols.css
 *      consumes with a fallback: documented override hooks, not registry
 *      tokens, read from that file rather than listed here). The lever
 *      functions synthesize names from step tables, so a renamed token
 *      could otherwise leave a preset declaring a property nothing reads.
 *   b. Required coverage — the action family (--color-action-primary-bg,
 *      -bg-hover, -bg-active, -text at minimum) must be explicitly
 *      overridden, or provably intended-default. The rule: a preset
 *      whose brand for the theme (brandDark in dark, where set) equals
 *      DEFAULT_BRAND is intended-default, because actionColorPlan
 *      short-circuits that hex to a null plan by design and the shipped
 *      token files carry the family. Anything else must say what the
 *      action colour is, or the preset silently inherits the teal.
 *      The ambient accent sextet (--color-core-accent-*) is required too,
 *      with NO intended-default exemption: the accents are a declared
 *      lever (they feed chart series 2-7 and the background blobs' default), so
 *      every preset must emit all six in both themes — the shipped keys
 *      are still a declaration.
 *   c. Contrast in every state — each row of ACTION_PAIRINGS,
 *      CODE_PAIRINGS and TIER_PAIRINGS below (an
 *      action fill, the label or icon a component draws on it, and the
 *      minimum: 4.5:1 for text, 3:1 for icons and strokes) must hold in
 *      both themes, for every preset AND for the shipped token files.
 *      Resting, hover and pressed fills are all rows, because a theme
 *      override that repaints a fill without its foreground is exactly
 *      how Volt shipped a near-black hover icon on a near-black fill.
 *      The table is held in both directions: every --color-action-*-bg*
 *      token in the registry must be some row's fill, so a new state fill
 *      cannot ship without naming what sits on it. Resolution follows
 *      var() chains through the preset's own override map first, then
 *      the theme's token CSS (dark falling through to light), then the
 *      primitives; rgba() values are composited over the theme's
 *      resolved page background (--color-bg-page-primary). A cell that
 *      genuinely cannot clear its minimum is pinned in SANCTIONED_AA_GAPS
 *      with the pairing and the computed ratio recorded — never silently
 *      weakened.
 *      TIER_PAIRINGS holds the display, heading and running-text roles
 *      to the page and the card fill (3:1 for display, 4.5:1 for the
 *      others), which is the gate on what tierToneOverrides picks per
 *      mode; once a preset tones its logo (logoTone off the action
 *      colour, or a logoEndTone), LOGO_PAIRINGS holds the brand mark,
 *      its gradient end and the product mark to 3:1 on the page.
 *      QUIET_TEXT_PAIRINGS holds secondary, tertiary, link and field
 *      error text to 4.5:1 on the page and a card, MARK_PAIRINGS a
 *      focused field's border to 3:1, and FOCUS_RING_PAIRINGS the focus
 *      ring to 3:1 against the page, a card and a sidebar.
 *
 *      Core and example themes. The contrast checks (c, f and g's two
 *      rules) gate only the core themes, CORE_THEME_IDS in presets.ts
 *      (the shipped token files and Smoke). An example theme runs the same
 *      checks, and what it misses is printed as a report, never a failure:
 *      it ships and can be picked, and its contrast is not guaranteed
 *      (the get-started guide says so). Pins are for core themes only, so a pin
 *      naming an example theme fails. Every other check (a, b, d, e, and a
 *      pairing token that resolves to no colour) holds every theme.
 *      `node scripts/validate-theme-presets.mjs --examples` prints the
 *      example themes' report in full.
 *   g. The status roles — each role's text holds 4.5:1 on its own fill,
 *      and the five roles stay apart: any two fills and any two borders
 *      differ by the ΔE floor in STATUS_MIN_DELTA (the block beside it
 *      owns the thresholds and how they were set). A theme that re-keys
 *      the ramp a status reads gives that status a tone of its own in
 *      its extras.
 *   d. Lever completeness — every lever in NUMBER_LEVERS below, plus
 *      elevation, iconFill and the five tones (displayTone, headingTone,
 *      textTone, logoTone and logoEndTone, the last two checked against
 *      their allowed values), must be present on every preset. The required TS schema
 *      already guarantees this at compile time; the runtime assert
 *      guards JS-side consumers of the object (and any future
 *      JSON-shaped source that bypasses the type).
 *   e. A description for every theme — THEME_TAGLINES carries one
 *      sentence per id in THEME_SELECTOR_ORDER (the base look included),
 *      held in both directions, so a new theme's specimen page
 *      (/foundations/themes/<id>) cannot ship without the line under its
 *      name, and a removed theme cannot leave its line behind. Each one
 *      is shipped copy, so it is held to one sentence ending in a full
 *      stop with no em dash (content-design.md bans them).
 *   f. The pixel inks on the dark page: each of the six
 *      --color-pixel-ink-* tokens, in every preset's dark theme and in the
 *      shipped dark tokens, sits inside PIXEL_INK_BAND against the page.
 *      An ink outside it is pinned in SANCTIONED_INK_GAPS with its ratio
 *      and a reason, the way a contrast gap is.
 *
 * Belongs in the validate-registry chain (and the website prebuild),
 * after validate-preset-stylesheets.mjs: it reads theme source and
 * token CSS, never build output.
 */
import { join } from 'node:path';
import { loadThemeSource } from './generate-preset-stylesheets.mjs';
import { read, readJson, repoRoot } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';

const tokensDir = join(repoRoot, 'src', 'tokens');

const parseDeclarations = (css) => {
  const declarations = new Map();
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of stripped.matchAll(/^\s*(--[a-z0-9-]+)\s*:\s*([^;]+);/gim)) {
    if (!declarations.has(m[1])) declarations.set(m[1], m[2].trim());
  }
  return declarations;
};

const primitives = parseDeclarations(read(join(tokensDir, 'tokens-primitives.css')));
const lightDecls = parseDeclarations(read(join(tokensDir, 'tokens-light.css')));
const darkDecls = parseDeclarations(read(join(tokensDir, 'tokens-dark.css')));
/* The icon font's axis hooks: every custom property material-symbols.css
   reads with a fallback. The icon levers write these. */
const iconHooks = new Set(
  [...read(join(repoRoot, 'src', 'fonts', 'material-symbols.css')).matchAll(
    /var\((--material-symbols-[a-z-]+)\s*,/g
  )].map((m) => m[1])
);
const registryNames = new Set(
  Object.values(readJson(join(tokensDir, 'registry.json')).categories).flat()
);

/** Every foreground the components draw on an action fill, per state:
    [fill, foreground, minimum ratio, what draws it]. Text needs WCAG AA
    4.5:1; an icon or check stroke is non-text UI and needs 3:1 (WCAG
    1.4.11). The resting pair alone is not enough: hover and pressed fills
    move while a theme's label override may not move with them, which is
    how Volt shipped a near-black icon on a near-black hover fill.

    Held in both directions: every --color-action-*-bg* token in the
    registry must be the fill of at least one row, so a new state fill
    cannot ship without saying what sits on it. */
const ACTION_PAIRINGS = [
  ['--color-action-primary-bg', '--color-action-primary-text', 4.5, 'primary Button, selected Chip and SegmentedControl labels'],
  ['--color-action-primary-bg-hover', '--color-action-primary-text', 4.5, 'selected Chip and SegmentedControl labels on hover'],
  ['--color-action-primary-bg-active', '--color-action-primary-text', 4.5, 'selected Chip label when pressed'],
  ['--color-action-primary-bg-hover', '--color-action-primary-text-active', 4.5, 'Button and IconButton labels on hover'],
  ['--color-action-primary-bg-active', '--color-action-primary-text-active', 4.5, 'Button and IconButton labels when pressed'],
  ['--color-action-primary-bg', '--color-action-primary-text-active', 3, 'Checkbox check stroke'],
  ['--color-action-primary-bg-hover', '--color-action-icon-active', 3, 'outlined Button and IconButton icons on hover'],
  ['--color-action-primary-bg-active', '--color-action-icon-active', 3, 'outlined Button and IconButton icons when pressed'],
  ['--color-action-neutral-bg', '--color-action-neutral-text', 4.5, 'neutral Button labels'],
  ['--color-action-neutral-bg-hover', '--color-action-neutral-text', 4.5, 'neutral Button labels on hover'],
  ['--color-action-neutral-bg-active', '--color-action-neutral-text', 4.5, 'neutral Button labels when pressed'],
  ['--color-action-passive-bg', '--color-action-passive-text', 4.5, 'tertiary Button labels'],
  ['--color-action-passive-bg-hover', '--color-action-passive-text', 4.5, 'tertiary Button labels on hover'],
  ['--color-action-passive-bg-active', '--color-action-passive-text', 4.5, 'tertiary Button labels when pressed'],
  ['--color-action-destructive-bg', '--color-action-destructive-text', 4.5, 'destructive Button labels on hover and press, and the filled destructive Button at rest'],
  ['--color-action-destructive-bg-hover', '--color-action-destructive-text', 4.5, 'filled destructive Button labels on hover'],
  ['--color-action-destructive-bg-active', '--color-action-destructive-text', 4.5, 'filled destructive Button labels when pressed'],
];

/** Type-tier tones: the display and heading roles against the page and the
    card fill, in every preset and both themes. Display is only ever large
    type, so it is held to the large-text minimum; headings reach small
    enough sizes to need the body-text one. */
const TIER_PAIRINGS = [
  ['--color-bg-page-primary', '--color-text-display', 3, 'display-tier text on the page'],
  ['--color-bg-container-primary', '--color-text-display', 3, 'display-tier text on a card'],
  ['--color-bg-page-primary', '--color-text-heading', 4.5, 'heading-tier text on the page'],
  ['--color-bg-container-primary', '--color-text-heading', 4.5, 'heading-tier text on a card'],
  ['--color-bg-page-primary', '--color-text-primary', 4.5, 'running text on the page'],
  ['--color-bg-container-primary', '--color-text-primary', 4.5, 'running text on a card'],
];

/** The logo, held to the graphic minimum once a theme tones it. On the
    action colour (the default) the mark is the action fill, which is
    judged against what sits on it rather than the page, so those themes
    skip it. */
const LOGO_PAIRINGS = [
  ['--color-bg-page-primary', '--color-brand-mark', 3, 'the logo mark on the page'],
  ['--color-bg-page-primary', '--color-brand-mark-end', 3, "the logo gradient's second stop on the page"],
  ['--color-bg-page-primary', '--color-product-mark', 3, "a template's product mark on the page"],
];

/** The syntax roles a highlighted CodeBlock or CodeDiff writes in: text on
    a card, so each holds the 4.5:1 text minimum in every theme cell. */
const CODE_PAIRINGS = ['keyword', 'string', 'function', 'constant', 'comment'].map((role) => [
  '--color-bg-container-primary',
  `--color-code-${role}`,
  4.5,
  `highlighted code (${role}) on a code block`,
]);
/** The quieter text roles and action-coloured text, against every surface
    running text sits on. A fitted or tinted neutral scale moves the steps
    these read, and a near-neutral action colour moves the link colour, so
    each is held to the text minimum like the primary ink above. Added
    after a playground import shipped tertiary text at 4.07:1 and a link
    colour dimmer than body text in dark mode. */
const QUIET_TEXT_PAIRINGS = [
  ['--color-bg-page-primary', '--color-text-secondary', 4.5, 'secondary text on the page'],
  ['--color-bg-container-primary', '--color-text-secondary', 4.5, 'secondary text on a card'],
  ['--color-bg-page-primary', '--color-text-tertiary', 4.5, 'tertiary text on the page'],
  ['--color-bg-container-primary', '--color-text-tertiary', 4.5, 'tertiary text on a card'],
  ['--color-bg-app-surface', '--color-text-tertiary', 4.5, 'tertiary text on the app surface'],
  ['--color-bg-page-primary', '--color-text-error', 4.5, "a field's error message on the page"],
  ['--color-bg-container-primary', '--color-text-error', 4.5, "a field's error message on a card"],
  ['--color-bg-page-primary', '--color-action-primary-text-tertiary', 4.5, 'Link and selected-option text on the page'],
  ['--color-bg-container-primary', '--color-action-primary-text-tertiary', 4.5, 'Link and selected-option text on a card'],
];
/** A focused field's border: not text, but the only thing that says
    which field has focus, so it needs the 3:1 graphic minimum (WCAG
    1.4.11) against the surface the field sits on. A chart's lead series
    is not held here: it is the action fill by design, and a theme keyed
    on a light colour draws it light. */
const MARK_PAIRINGS = [
  ['--color-bg-page-primary', '--color-input-border-selected', 3, "a focused field's border on the page"],
  ['--color-bg-container-primary', '--color-input-border-selected', 3, "a focused field's border on a card"],
];
/** The focus ring: 2px of the action colour, drawn outside the control it
    marks, so what it has to stand off is the surface behind the control,
    not the control. It is the only thing that says where the keyboard is,
    so it needs the 3:1 graphic minimum (WCAG 1.4.11, 2.4.7) against each
    surface a control sits on: the page, a card and a sidebar. Added
    2026-11-30, after an audit found the ring was held nowhere. */
const FOCUS_RING_PAIRINGS = [
  ['--color-bg-page-primary', '--color-action-primary-bg', 3, 'the focus ring on the page'],
  ['--color-bg-container-primary', '--color-action-primary-bg', 3, 'the focus ring on a card'],
  ['--color-bg-app-shell', '--color-action-primary-bg', 3, 'the focus ring on a sidebar'],
];
const BASE_PAIRINGS = [...ACTION_PAIRINGS, ...TIER_PAIRINGS, ...QUIET_TEXT_PAIRINGS, ...MARK_PAIRINGS, ...FOCUS_RING_PAIRINGS, ...CODE_PAIRINGS];
const PAIRINGS = [...BASE_PAIRINGS, ...LOGO_PAIRINGS];

/** Pairings that genuinely fail today, keyed "<preset>|<theme>|<fill>|<foreground>"
    (the preset id "shipped" is the unthemed token files) and pinned with
    their computed ratio, so a change in either direction (a fix, or a
    further regression) fails until the pin moves. Each pin's reason is
    its authoritative record — pinning is deliberate acceptance, never a
    silent weakening of the gate. */
const SANCTIONED_AA_GAPS = new Map([
  // Core themes only (the shipped tokens and Smoke). An example theme's
  // contrast is reported, not gated, so it is never pinned here. The
  // focus-ring cells pinned here until 2026-12-06 were all example themes
  // (Marquee and Terminal light, Forest and Blueprint dark).
]);

/** f. The pixel inks on the dark page. PixelAvatar and the PromptSuggestions
    card covers draw a name's character in one of these six, side by side, so
    in dark mode each must stand off the page (the 3:1 graphic minimum) and
    none may glare beside the others (the ceiling). The band is the owner's
    call, set 2026-11-13 from the ratios every theme measured that day. */
const PIXEL_INKS = [1, 2, 3, 4, 5, 6].map((n) => `--color-pixel-ink-${n}`);
const PIXEL_INK_BAND = { min: 3, max: 16 };

/** Inks outside the band today, keyed "<preset>|<ink>" and pinned with
    their computed ratio like SANCTIONED_AA_GAPS, so a fix or a further
    slide fails until the pin moves. */
const SANCTIONED_INK_GAPS = new Map([
  // Core themes only, like SANCTIONED_AA_GAPS. Signal's (plum) purple ink,
  // pinned here until 2026-12-06, is an example theme's and is reported.
]);

/** d. The levers a preset stores as a number. */
const NUMBER_LEVERS = [
  'density',
  'typeScale',
  'motionScale',
  'displayWeight',
  'headingWeight',
  'bodyWeight',
  'tracking',
  'iconWeight',
];

const REQUIRED_ACTION_ROLES = [
  '--color-action-primary-bg',
  '--color-action-primary-bg-hover',
  '--color-action-primary-bg-active',
  '--color-action-primary-text',
];

/* The ambient accent sextet is a declared lever on every preset — unlike
   the action family there is no intended-default exemption (see doc
   block, check b). */
const REQUIRED_ACCENT_ROLES = [
  '--color-core-accent-coral',
  '--color-core-accent-violet',
  '--color-core-accent-cobalt',
  '--color-core-accent-amber',
  '--color-core-accent-gold',
  '--color-core-accent-mint',
];

const errors = [];

const { THEME_PRESETS, presetOverrides, DEFAULT_BRAND, THEME_TAGLINES, THEME_SELECTOR_ORDER, TEXT_TONES, LOGO_TONES, LOGO_END_TONES, themeTier } = await loadThemeSource();

/* Contrast misses in an example theme land here, not in errors: they are
   reported, never gated. `shipped` is the base theme, which is core. */
const exampleNotes = [];
const isCore = (id) => id === 'shipped' || themeTier(id) === 'core';
const contrastSink = (id) => (isCore(id) ? errors : exampleNotes);

/** Resolve a custom property to a literal value: the preset's override
    map first, then the theme's semantic CSS (dark falls through to
    light), then the primitives, following var() chains. */
const resolveValue = (name, theme, overrides) => {
  let current = name;
  for (let depth = 0; depth < 32; depth++) {
    const value =
      overrides[current] ??
      (theme === 'dark' ? (darkDecls.get(current) ?? lightDecls.get(current)) : lightDecls.get(current)) ??
      primitives.get(current);
    if (value === undefined) return null;
    const m = value.match(/^var\((--[a-z0-9-]+)\)$/);
    if (!m) return value;
    current = m[1];
  }
  return null;
};

/** [r, g, b, a] out of #RRGGBB or rgba(r, g, b, a); null otherwise. */
const parseColor = (value) => {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    return [1, 3, 5].map((i) => parseInt(hex[1].slice(i - 1, i + 1), 16)).concat(1);
  }
  const rgba = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+)\s*)?\)$/);
  if (rgba) return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3]), Number(rgba[4] ?? 1)];
  return null;
};

const compositeOver = (fg, bg) =>
  fg[3] >= 1 ? fg.slice(0, 3) : fg.slice(0, 3).map((c, i) => c * fg[3] + bg[i] * (1 - fg[3]));

const relativeLuminance = ([r, g, b]) => {
  const linearize = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
};

const contrastRatio = (a, b) => {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

let minRatio = Infinity;
let cells = 0;
let pairChecks = 0;

/** c. Contrast for every ACTION_PAIRINGS row in one theme cell. */
const checkPairings = (id, theme, overrides, logoToned = false) => {
  const label = id === 'shipped' ? `shipped tokens (${theme})` : `preset "${id}" (${theme})`;
  const resolveRgb = (name, under) => {
    const value = resolveValue(name, theme, overrides);
    const color = value === null ? null : parseColor(value);
    if (!color) {
      errors.push(`${label}: ${name} resolves to ${value ?? 'nothing'}, not a colour — the contrast check cannot judge it`);
      return null;
    }
    return under ? compositeOver(color, under) : color.slice(0, 3);
  };
  const pageBg = resolveRgb('--color-bg-page-primary', null);
  if (!pageBg) return;
  for (const [fillName, fgName, min, usage] of logoToned ? PAIRINGS : BASE_PAIRINGS) {
    const fill = resolveRgb(fillName, pageBg);
    const fg = fill && resolveRgb(fgName, fill);
    if (!fill || !fg) continue;
    pairChecks += 1;
    const ratio = contrastRatio(fill, fg);
    if (isCore(id)) minRatio = Math.min(minRatio, ratio / min);
    const key = `${id}|${theme}|${fillName}|${fgName}`;
    const pinned = SANCTIONED_AA_GAPS.get(key);
    if (ratio < min) {
      if (!isCore(id)) {
        exampleNotes.push(`${label}: ${fgName} on ${fillName} is ${ratio.toFixed(2)}:1, below ${min}:1 (${usage})`);
      } else if (pinned !== ratio.toFixed(2)) {
        errors.push(
          `${label}: ${fgName} on ${fillName} is ${ratio.toFixed(2)}:1, below ${min}:1 (${usage}; ` +
            `fill rgb(${fill.map(Math.round).join(', ')}), foreground rgb(${fg.map(Math.round).join(', ')})) — ` +
            `fix the pairing, or pin "${key}" at "${ratio.toFixed(2)}" in SANCTIONED_AA_GAPS with the reason`
        );
      }
    } else if (pinned !== undefined) {
      errors.push(`${label}: "${key}" is pinned in SANCTIONED_AA_GAPS but now clears ${min}:1 at ${ratio.toFixed(2)}:1 — remove the pin`);
    }
  }
};

/** f. Every pixel ink against the dark page, within PIXEL_INK_BAND. */
let inkChecks = 0;
const checkPixelInks = (id, overrides) => {
  const label = id === 'shipped' ? 'shipped tokens (dark)' : `preset "${id}" (dark)`;
  const page = resolveValue('--color-bg-page-primary', 'dark', overrides);
  const pageRgb = page === null ? null : parseColor(page);
  if (!pageRgb) return; // checkPairings has already reported it
  for (const ink of PIXEL_INKS) {
    const value = resolveValue(ink, 'dark', overrides);
    const color = value === null ? null : parseColor(value);
    if (!color) {
      errors.push(`${label}: ${ink} resolves to ${value ?? 'nothing'}, not a colour, so the ink band cannot judge it`);
      continue;
    }
    inkChecks += 1;
    const ratio = contrastRatio(compositeOver(color, pageRgb), pageRgb.slice(0, 3));
    const key = `${id}|${ink}`;
    const pinned = SANCTIONED_INK_GAPS.get(key);
    const inBand = ratio >= PIXEL_INK_BAND.min && ratio <= PIXEL_INK_BAND.max;
    if (!inBand && !isCore(id)) {
      exampleNotes.push(`${label}: ${ink} is ${ratio.toFixed(2)}:1 on the page, outside the ${PIXEL_INK_BAND.min}:1 to ${PIXEL_INK_BAND.max}:1 band`);
    } else if (!inBand && pinned !== ratio.toFixed(2)) {
      errors.push(
        `${label}: ${ink} is ${ratio.toFixed(2)}:1 on the page, outside the ${PIXEL_INK_BAND.min}:1 to ` +
          `${PIXEL_INK_BAND.max}:1 band the six inks share; move the ink to a step inside the band, ` +
          `or pin "${key}" at "${ratio.toFixed(2)}" in SANCTIONED_INK_GAPS with the reason`
      );
    } else if (inBand && pinned !== undefined) {
      errors.push(`${label}: "${key}" is pinned in SANCTIONED_INK_GAPS but now sits in the band at ${ratio.toFixed(2)}:1; remove the pin`);
    }
  }
};

/** g. The five status roles. A theme re-keys ramps the status tokens
    read (its action ramp may be the very orange the warning reads), so a
    role can end up wearing its neighbour's colour: Ember shipped a warning
    badge that matched its error badge. Two rules, in every theme cell:

    - each role's text holds 4.5:1 on its own fill (a Badge, an Alert);
    - the roles stay apart. Any two fills, and any two borders, must
      differ by at least the minimum below, measured as CIE76 ΔE (the
      straight-line distance in CIELAB, where about 2 is the smallest
      difference an eye picks out side by side). The four roles with a
      hue (info, positive, warning, error) are told apart by that hue,
      so they hold the wider pair: the pale fills 8.5 apart and the
      borders 30. Both were set between what failed and what holds.
      Ember's warning and error fills were 6.9 apart in light and 8.4 in
      dark, with borders 22 apart, and read as one status; the closest
      fills that read as two are Forest's info and positive at 8.8 (their
      borders are over 60 apart), the closest borders that read as two
      are Signal's warning and error at 36.8, and the base theme's
      warning and error sit 15.5 and 45.6 apart. The neutral role is a
      grey beside tints, told apart by having no hue at all, so against
      it a role holds a lower floor. */
const STATUS_ROLES = ['info', 'positive', 'warning', 'error', 'neutral'];
const STATUS_MIN_DELTA = {
  hued: { fill: 8.5, mark: 30 },
  neutral: { fill: 5, mark: 20 },
};

const toLab = ([r, g, b]) => {
  const [lr, lg, lb] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const x = (0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb) / 0.95047;
  const y = 0.2126729 * lr + 0.7151522 * lg + 0.072175 * lb;
  const z = (0.0193339 * lr + 0.119192 * lg + 0.9503041 * lb) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
};
const deltaE = (a, b) => Math.hypot(...toLab(a).map((v, i) => v - toLab(b)[i]));

let statusChecks = 0;
let minStatusDelta = { fill: Infinity, mark: Infinity };
const checkStatusRoles = (id, theme, overrides) => {
  const label = id === 'shipped' ? `shipped tokens (${theme})` : `preset "${id}" (${theme})`;
  const rgb = (name, under) => {
    const value = resolveValue(name, theme, overrides);
    const color = value === null ? null : parseColor(value);
    if (!color) {
      errors.push(`${label}: ${name} resolves to ${value ?? 'nothing'}, not a colour — the status check cannot judge it`);
      return null;
    }
    return under ? compositeOver(color, under) : color.slice(0, 3);
  };
  const page = rgb('--color-bg-page-primary', null);
  if (!page) return;
  const fills = {};
  const borders = {};
  for (const role of STATUS_ROLES) {
    fills[role] = rgb(`--color-status-${role}-bg`, page);
    borders[role] = rgb(`--color-status-${role}-border`, page);
    const text = fills[role] && rgb(`--color-status-${role}-text`, fills[role]);
    if (!text) continue;
    statusChecks += 1;
    const ratio = contrastRatio(fills[role], text);
    if (ratio < 4.5) {
      contrastSink(id).push(`${label}: --color-status-${role}-text on --color-status-${role}-bg is ${ratio.toFixed(2)}:1, below 4.5:1 (a ${role} Badge or Alert's text on its own fill)`);
    }
  }
  for (const [kind, set, part] of [['fill', fills, 'bg'], ['mark', borders, 'border']]) {
    for (let i = 0; i < STATUS_ROLES.length; i++) {
      for (let j = i + 1; j < STATUS_ROLES.length; j++) {
        const [a, b] = [STATUS_ROLES[i], STATUS_ROLES[j]];
        if (!set[a] || !set[b]) continue;
        const min = STATUS_MIN_DELTA[a === 'neutral' || b === 'neutral' ? 'neutral' : 'hued'][kind];
        statusChecks += 1;
        const delta = deltaE(set[a], set[b]);
        minStatusDelta[kind] = Math.min(minStatusDelta[kind], delta);
        if (process.env.STATUS_DEBUG) console.log(label, kind, a, b, delta.toFixed(1));
        if (delta < min) {
          contrastSink(id).push(
            `${label}: --color-status-${a}-${part} and --color-status-${b}-${part} are ${delta.toFixed(1)} apart (ΔE), under the ${min} that keeps two status roles from reading as one ` +
              `(rgb(${set[a].map(Math.round).join(', ')}) and rgb(${set[b].map(Math.round).join(', ')})) — give one role a tone of its own in the preset's extraOverrides`
          );
        }
      }
    }
  }
};

for (const [id, preset] of Object.entries(THEME_PRESETS)) {
  // d. Lever completeness (runtime guard over the required schema).
  for (const lever of NUMBER_LEVERS) {
    if (typeof preset[lever] !== 'number') {
      errors.push(`preset "${id}": lever "${lever}" is missing or not a number`);
    }
  }
  if (typeof preset.elevation !== 'string' || preset.elevation.length === 0) {
    errors.push(`preset "${id}": lever "elevation" is missing`);
  }
  if (typeof preset.iconFill !== 'boolean') {
    errors.push(`preset "${id}": lever "iconFill" is missing or not a boolean`);
  }
  for (const lever of ['displayTone', 'headingTone', 'textTone']) {
    if (!TEXT_TONES.includes(preset[lever])) {
      errors.push(`preset "${id}": lever "${lever}" is missing or not one of ${TEXT_TONES.join(', ')}`);
    }
  }
  if (!LOGO_TONES.includes(preset.logoTone)) {
    errors.push(`preset "${id}": lever "logoTone" is missing or not one of ${LOGO_TONES.join(', ')}`);
  }
  if (!LOGO_END_TONES.includes(preset.logoEndTone)) {
    errors.push(`preset "${id}": lever "logoEndTone" is missing or not one of ${LOGO_END_TONES.join(', ')}`);
  }

  for (const theme of ['light', 'dark']) {
    cells += 1;
    const overrides = presetOverrides(preset, theme);

    // a. Every override name is a real token or primitive.
    for (const name of Object.keys(overrides)) {
      if (!registryNames.has(name) && !primitives.has(name) && !iconHooks.has(name)) {
        errors.push(
          `preset "${id}" (${theme}): overrides ${name}, which exists neither in ` +
            `src/tokens/registry.json nor in tokens-primitives.css, and is not an icon axis hook in src/fonts/material-symbols.css`
        );
      }
    }

    // b. Action-family coverage, or provably intended-default.
    const themeBrand =
      theme === 'dark' && preset.brandDark ? preset.brandDark : preset.brand;
    const intendedDefault = themeBrand.toUpperCase() === DEFAULT_BRAND.toUpperCase();
    if (!intendedDefault) {
      for (const role of REQUIRED_ACTION_ROLES) {
        if (!(role in overrides)) {
          errors.push(
            `preset "${id}" (${theme}): ${role} is neither overridden nor intended-default ` +
              `(brand ${themeBrand} !== DEFAULT_BRAND ${DEFAULT_BRAND}) — the preset would inherit the shipped teal`
          );
        }
      }
    }

    // b (continued). Ambient accent coverage — all six, no exemption.
    for (const role of REQUIRED_ACCENT_ROLES) {
      const value = overrides[role];
      if (typeof value !== 'string' || value.trim().length === 0) {
        errors.push(
          `preset "${id}" (${theme}): ${role} is ${value === undefined ? 'not declared' : 'empty'} — ` +
            `the ambient accent sextet is a required lever (it feeds chart series 2-7 and the background blobs' default)`
        );
      }
    }

    checkPairings(id, theme, overrides, preset.logoTone !== 'action' || preset.logoEndTone !== 'matched');
    checkStatusRoles(id, theme, overrides);
    if (theme === 'dark') checkPixelInks(id, overrides);
  }
}

// c (continued). The shipped token files are held to the same table, so
// the base theme cannot regress a state the presets inherit.
for (const theme of ['light', 'dark']) {
  cells += 1;
  checkPairings('shipped', theme, {});
  checkStatusRoles('shipped', theme, {});
}
checkPixelInks('shipped', {});
for (const key of [...SANCTIONED_AA_GAPS.keys(), ...SANCTIONED_INK_GAPS.keys()]) {
  const id = key.split('|')[0];
  if (id in THEME_PRESETS && !isCore(id)) {
    errors.push(`a pin names "${key}", an example theme: example themes are reported, never pinned; remove the pin`);
  }
}
for (const key of SANCTIONED_INK_GAPS.keys()) {
  const [id, ink] = key.split('|');
  if ((id !== 'shipped' && !(id in THEME_PRESETS)) || !PIXEL_INKS.includes(ink)) {
    errors.push(`SANCTIONED_INK_GAPS pins "${key}", which names no preset or no pixel ink; remove the pin`);
  }
}
for (const ink of PIXEL_INKS) {
  if (!registryNames.has(ink)) errors.push(`PIXEL_INKS names ${ink}, which is not in src/tokens/registry.json`);
}
const registryInks = [...registryNames].filter((name) => name.startsWith('--color-pixel-ink-'));
if (registryInks.length !== PIXEL_INKS.length) {
  errors.push(
    `the registry has ${registryInks.length} --color-pixel-ink-* tokens and PIXEL_INKS lists ${PIXEL_INKS.length}; ` +
      'list every ink in scripts/validate-theme-presets.mjs so the band covers it'
  );
}

// c (reverse). Every action fill in the registry is some row's fill.
const pairedFills = new Set(ACTION_PAIRINGS.map(([fill]) => fill));
for (const name of registryNames) {
  if (/^--color-action-.*-bg(-[a-z]+)?$/.test(name) && !pairedFills.has(name)) {
    errors.push(
      `${name} is an action fill with no row in ACTION_PAIRINGS (scripts/validate-theme-presets.mjs) — ` +
        `add the label or icon each component draws on it, so its contrast is checked in every preset`
    );
  }
}
for (const [fill, fg] of PAIRINGS) {
  for (const name of [fill, fg]) {
    if (!registryNames.has(name)) {
      errors.push(`a pairing names ${name}, which is not in src/tokens/registry.json`);
    }
  }
}

// e. A description for every theme, both directions.
for (const id of THEME_SELECTOR_ORDER) {
  const line = THEME_TAGLINES[id];
  if (typeof line !== 'string' || line.trim() === '') {
    errors.push(`theme "${id}": no description in THEME_TAGLINES (website/src/lib/theme/presets.ts) — its specimen page needs one`);
  } else if (line.includes('\u2014')) {
    errors.push(`theme "${id}": its THEME_TAGLINES line has an em dash, which content-design.md bans`);
  } else if (!line.endsWith('.') || /[.!?]\s+\S/.test(line.slice(0, -1))) {
    errors.push(`theme "${id}": its THEME_TAGLINES line should be one sentence ending in a full stop`);
  }
}
for (const id of Object.keys(THEME_TAGLINES)) {
  if (!THEME_SELECTOR_ORDER.includes(id)) {
    errors.push(`THEME_TAGLINES has a line for "${id}", which is not a theme in THEME_SELECTOR_ORDER — remove it`);
  }
}

const exampleIds = Object.keys(THEME_PRESETS).filter((id) => !isCore(id));
if (process.argv.includes('--examples')) {
  console.log(`Example themes (contrast not guaranteed), ${exampleNotes.length} misses:`);
  for (const note of exampleNotes) console.log(`  - ${note}`);
}

finish(
  '✗ Theme preset validation failed — a preset does not deliver a complete data-brand theme:',
  errors,
  `✓ Theme presets complete — ${Object.keys(THEME_PRESETS).length} presets × 2 themes: every override names a real token, ` +
    `the action family and all ${REQUIRED_ACCENT_ROLES.length} ambient accents are covered, and all ${PAIRINGS.length} action ` +
    `and type-tier pairings hold contrast across ${cells} theme cells (${pairChecks} checks, ${SANCTIONED_AA_GAPS.size} pinned gaps, ` +
    `tightest at ${minRatio.toFixed(2)}× its minimum), the ${PIXEL_INKS.length} pixel inks sit in their dark-page band ` +
    `(${inkChecks} checks, ${SANCTIONED_INK_GAPS.size} pinned), the ${STATUS_ROLES.length} status roles hold their text and stay apart ` +
    `(${statusChecks} checks, closest fills ${minStatusDelta.fill.toFixed(1)} and borders ${minStatusDelta.mark.toFixed(1)} ΔE), and every theme has its one-line description. ` +
    `Contrast gates the core themes; the ${exampleIds.length} example themes miss ${exampleNotes.length} contrast checks, reported, not gated (--examples lists them).`
);
