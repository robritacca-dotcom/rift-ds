#!/usr/bin/env node
/**
 * validate-theme-export.mjs
 *
 * Holds the playground's theme export (website/src/lib/theme/theme-export.ts:
 * the themed AGENTS.md, and the CSS, the THEME.md and the agent prompt a
 * visitor takes away) to the system it describes. A visitor pastes these
 * files into their own project and hands them to a coding agent, so a wrong
 * declaration or a token name that does not exist is a mistake shipped into
 * someone else's codebase. Six checks:
 *
 *   1. Parity. For every preset in THEME_PRESETS and both themes, the
 *      exported blocks resolve to exactly what presetOverrides states: the
 *      `:root` block is the light composition, and `:root` overlaid with
 *      the dark block is the dark one. The export trims the output (an
 *      accent still at its shipped value, a dark value equal to the light
 *      one), and this proves the trimming loses nothing.
 *   2. No light-only declaration. A name the light block states and the
 *      dark composition does not would follow a visitor into dark mode,
 *      because the pasted `:root` block loads after the token files.
 *   3. Vocabulary. Every numeric lever has a slider range and named bands
 *      (LEVER_RANGES and LEVER_VOCABULARY in theme-overrides.ts); the bands
 *      ascend and the last one reaches the top of the range, so a widened
 *      slider cannot land on a position with no word.
 *   4. Prose. Every custom property THEME.md and the prompt name resolves
 *      in the token registry or the primitives (a `--prefix-*` form needs
 *      at least one match), and neither text carries an em dash, which
 *      content-design.md bans in shipped copy.
 *   5. The themed AGENTS.md. For every preset, the one file the Export
 *      button downloads carries the live starter (website/public/AGENTS.md)
 *      word for word, opening paragraph and every section, places its
 *      theme section after the starter's Setup, and ends with exactly the
 *      exported CSS; its theme section joins the prose check in 4. The one
 *      sanctioned difference is the starter's theme-choice steps
 *      (THEME_CHOICE_STEPS in the export module): every pattern there must
 *      still match the starter, every numbered starter step that speaks of
 *      a shipped theme and `data-brand` must be matched by one (so a new
 *      choice step cannot ship unrewritten, as the Set up step once did),
 *      and none may survive into a themed file.
 *   6. The colours the prose names. For every preset and two fixtures (an
 *      import that restates greys, a black action key), the action colour
 *      and its rest, hover and pressed fills named in THEME.md are the ones
 *      the composer's declarations resolve to through the primitives, the
 *      three fills differ in each mode, and greys the CSS restates are not
 *      called untinted. The prose once read the levers instead, and named
 *      colours an imported theme's stylesheet did not draw.
 *
 * Belongs in the validate-registry chain (and the website prebuild): its
 * sources are TypeScript theme data and the token files, not build output.
 * It runs after the preset stylesheet generator, whose loader it shares.
 */
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadThemeSource } from './generate-preset-stylesheets.mjs';
import { readRel as read, repoRoot } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';


const errors = [];

// loadThemeSource registers the hooks that let Node import the theme's
// TypeScript, so the export module loads through the same door.
const source = await loadThemeSource();
const exportPath = 'website/src/lib/theme/theme-export.ts';
const themeExport = await import(pathToFileURL(join(repoRoot, exportPath)).href);
const { THEME_PRESETS, presetOverrides, ACCENT_NAMES, SHIPPED_ACCENTS } = source;
const { LEVER_RANGES, LEVER_VOCABULARY } = source;

/* ---------- 1 + 2: parity with the composer ---------- */

const FONT_KEYS = new Set(['--font-family-primary', '--font-family-heading']);
const shippedAccent = (name) => {
  const accent = ACCENT_NAMES.find((a) => name === `--color-core-accent-${a}`);
  return accent ? SHIPPED_ACCENTS[accent] : undefined;
};
const same = (a, b) => String(a).toUpperCase() === String(b).toUpperCase();

for (const [id, preset] of Object.entries(THEME_PRESETS)) {
  const blocks = themeExport.buildThemeBlocks(preset);
  const exported = { light: blocks.light, dark: { ...blocks.light, ...blocks.dark } };

  for (const theme of ['light', 'dark']) {
    const expected = presetOverrides(preset, theme);
    for (const [name, value] of Object.entries(expected)) {
      if (FONT_KEYS.has(name)) continue; // carried as font options, printed by the snippet
      const got = exported[theme][name] ?? shippedAccent(name);
      if (got === undefined || !same(got, value)) {
        errors.push(
          `preset "${id}" (${theme}): ${name} exports as ${got ?? 'nothing'}, the composer states ${value}`
        );
      }
    }
    for (const name of Object.keys(exported[theme])) {
      if (!(name in expected)) {
        errors.push(
          theme === 'dark'
            ? `preset "${id}": ${name} is stated for light only, so the pasted :root value would follow into dark mode`
            : `preset "${id}" (light): ${name} is exported but the composer does not state it`
        );
      }
    }
  }
}

/* ---------- 3: lever vocabulary ---------- */

const levers = new Set([...Object.keys(LEVER_RANGES), ...Object.keys(LEVER_VOCABULARY)]);
for (const lever of levers) {
  const range = LEVER_RANGES[lever];
  const bands = LEVER_VOCABULARY[lever];
  if (!range) {
    errors.push(`lever "${lever}" has vocabulary but no entry in LEVER_RANGES`);
    continue;
  }
  if (!bands || bands.length === 0) {
    errors.push(`lever "${lever}" has a range but no bands in LEVER_VOCABULARY`);
    continue;
  }
  bands.forEach((band, index) => {
    if (index > 0 && band.upTo <= bands[index - 1].upTo) {
      errors.push(`lever "${lever}": band "${band.word}" does not ascend past "${bands[index - 1].word}"`);
    }
    if (band.upTo < range.min) {
      errors.push(`lever "${lever}": band "${band.word}" ends below the slider's minimum, so nothing reads as it`);
    }
  });
  const top = bands[bands.length - 1].upTo;
  if (top !== range.max) {
    errors.push(
      `lever "${lever}": the last band reaches ${top} but the slider reaches ${range.max}; move the band in LEVER_VOCABULARY`
    );
  }
}

/* ---------- 4: the prose ---------- */

const registry = JSON.parse(read('src/tokens/registry.json'));
const known = new Set(Object.values(registry.categories).flat());
for (const match of read('src/tokens/tokens-primitives.css').matchAll(/^\s*(--[\w-]+)\s*:/gm)) {
  known.add(match[1]);
}

/* A source, so the From the source section is exercised: the importer
   read over one fixture, the same way the playground hands it over. */
const designMd = await import(pathToFileURL(join(repoRoot, 'website/src/lib/theme/design-md.ts')).href);
const fonts = await import(pathToFileURL(join(repoRoot, 'website/src/data/google-fonts.generated.ts')).href);
const fixtureTheme = designMd.readDesignMd(read('scripts/fixtures/design-md/uppercase-and-mono.md'), {
  fonts: fonts.GOOGLE_FONTS,
  substitutes: fonts.FONT_SUBSTITUTES,
});
const context = {
  source: { name: 'DESIGN.md', report: fixtureTheme.report, traits: fixtureTheme.traits },
  productName: 'Example',
  packageName: 'example-ds',
  binName: 'example-ds',
  siteUrl: 'https://example.com',
  mcpEndpoint: 'https://example.com/api/mcp',
  mcpServerName: 'example',
};

/* ---------- 5: the themed AGENTS.md ---------- */

// The starter as the site serves it; the generated module carries the
// same bytes (validate-agent-skill.mjs holds the two together).
const starter = read('website/public/AGENTS.md');
const starterSections = starter.trimEnd().split('\n## ').slice(1).map((s) => `## ${s}`);
const starterOpening = starter.split('\n## ')[0].replace(/^# .+\n+/, '').trimEnd();
const themeSectionOf = (md) => {
  const start = md.indexOf('\n## The ');
  if (start < 0) return '';
  const end = md.indexOf('\n## ', start + 1);
  return md.slice(start, end < 0 ? undefined : end);
};
const agentsSections = {};
const choiceSteps = themeExport.THEME_CHOICE_STEPS;
choiceSteps.forEach(({ pattern }) => {
  if (!pattern.test(starter)) {
    errors.push(`website/public/AGENTS.md no longer carries a step THEME_CHOICE_STEPS in ${exportPath} matches (${pattern}), so a themed export would keep the starter's theme step beside its own; move the pattern with the starter`);
  }
});
/* A numbered step that has the reader choose a shipped theme names both;
   each must be one the export rewrites. */
for (const line of starter.split('\n')) {
  if (/^\d+\. /.test(line) && /shipped theme/i.test(line) && /data-brand/.test(line)
    && !choiceSteps.some(({ pattern }) => new RegExp(pattern.source).test(line))) {
    errors.push(`website/public/AGENTS.md step "${line.slice(0, 60)}…" has the reader choose a shipped theme, but no THEME_CHOICE_STEPS pattern in ${exportPath} matches it, so a themed export would carry it unchanged; add a pattern and its rewrite`);
  }
}

for (const [id, preset] of Object.entries(THEME_PRESETS)) {
  const md = themeExport.buildThemedAgentsMd(preset, context, starter);
  agentsSections[id] = themeSectionOf(md);
  if (!md.includes(starterOpening)) {
    errors.push(`preset "${id}": the themed AGENTS.md lost the starter's opening paragraph`);
  }
  const custom = themeExport.buildThemeCss(preset) !== themeExport.PRISTINE_CSS;
  const outsideTheme = md.split('\n## theme.css')[0].replace(themeSectionOf(md), '');
  if (custom && choiceSteps.some(({ pattern }) => pattern.test(outsideTheme))) {
    errors.push(`preset "${id}": the themed AGENTS.md still tells the reader to choose a shipped theme, which its own theme section forbids`);
  }
  const name = md.match(/^# .+, in the (.+) theme$/m)?.[1] ?? '';
  for (const starterSection of starterSections) {
    // The theme-choice steps differ by design: a file that carries a theme
    // says to use it.
    const section = custom ? themeExport.rewriteThemeChoice(starterSection, name) : starterSection;
    if (!md.includes(section)) {
      errors.push(`preset "${id}": the themed AGENTS.md does not carry the starter's "${section.split('\n')[0]}" section word for word`);
    }
  }
  if (!agentsSections[id]) {
    errors.push(`preset "${id}": the themed AGENTS.md has no theme section`);
  } else if (md.indexOf('\n## Setup') > md.indexOf('\n## The ')) {
    errors.push(`preset "${id}": the themed AGENTS.md puts its theme section before the starter's Setup`);
  }
  const css = themeExport.buildThemeCss(preset);
  if (css !== themeExport.PRISTINE_CSS && !md.includes('```css\n' + css + '\n```')) {
    errors.push(`preset "${id}": the themed AGENTS.md does not end with the exported CSS exactly`);
  }
}

const checked = new Set();
for (const [id, preset] of Object.entries(THEME_PRESETS)) {
  const texts = {
    'THEME.md': themeExport.buildThemeMarkdown(preset, context),
    'the agent prompt': themeExport.buildAgentPrompt(preset, context),
    "the themed AGENTS.md's theme section": agentsSections[id],
  };
  for (const [label, text] of Object.entries(texts)) {
    if (text.includes('—')) {
      errors.push(`preset "${id}": ${label} contains an em dash (content-design.md bans it); fix the template in ${exportPath}`);
    }
    for (const [, name, wildcard] of text.matchAll(/`(--[a-z][a-z0-9-]*?)(-\*)?`/g)) {
      const key = `${name}${wildcard ?? ''}`;
      // The font hooks are variables the project sets, not tokens.
      if (Object.values(themeExport.FONT_HOOKS).includes(name)) continue;
      if (checked.has(key)) continue;
      checked.add(key);
      const resolves = wildcard
        ? [...known].some((token) => token.startsWith(`${name}-`))
        : known.has(name);
      if (!resolves) {
        errors.push(`${label} names \`${key}\`, which no token file defines; fix the template in ${exportPath}`);
      }
    }
  }
}

/* ---------- 6: the prose names the colours the CSS draws ---------- */

// Resolved here from the composer and the primitives file, not through the
// export's own resolver, so the two readings are independent.
const shippedPrimitives = {};
for (const match of read('src/tokens/tokens-primitives.css').matchAll(/^\s*(--primitive-[\w-]+)\s*:\s*(#[0-9a-f]{6})\s*;/gim)) {
  shippedPrimitives[match[1]] = match[2].toUpperCase();
}
const resolve = (name, decls) => {
  for (let i = 0, current = name; i < 8; i++) {
    const value = decls[current]?.trim();
    if (value === undefined) return shippedPrimitives[current] ?? null;
    const ref = /^var\((--[\w-]+)\)$/.exec(value);
    if (!ref) return /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : null;
    current = ref[1];
  }
  return null;
};
const FILLS = ['--color-action-primary-bg', '--color-action-primary-bg-hover', '--color-action-primary-bg-active'];

// Two fixtures beside the presets, shaped like what the playground makes:
// an import that restates greys (the prose must say so, not "untinted"),
// and a black action key (its hover and pressed must not collapse onto it).
const fixtures = {
  ...THEME_PRESETS,
  'fixture: stated greys': {
    ...THEME_PRESETS[Object.keys(THEME_PRESETS)[0]],
    tintOn: false,
    extraOverrides: { '--primitive-neutral-02': '#CED0D4', '--primitive-neutral-01': '#F1F4F7' },
  },
  'fixture: black key': { ...THEME_PRESETS[Object.keys(THEME_PRESETS)[0]], brand: '#000000', brandDark: '#D6D6D6' },
};

for (const [id, preset] of Object.entries(fixtures)) {
  const md = themeExport.buildThemeMarkdown(preset, context);
  const fills = {};
  for (const theme of ['light', 'dark']) {
    const decls = presetOverrides(preset, theme);
    fills[theme] = FILLS.map((name) => resolve(name, decls));
  }
  const known = [...fills.light, ...fills.dark].every(Boolean);
  const actionLine = md.split('\n').find((line) => line.startsWith('- Action colour:')) ?? '';
  if (fills.light[0] && !actionLine.includes(`\`${fills.light[0]}\``)) {
    errors.push(`${id}: THEME.md's action colour line does not name ${fills.light[0]}, the fill theme.css draws in light mode`);
  }
  if (fills.dark[0] && fills.dark[0] !== fills.light[0] && !actionLine.includes(`\`${fills.dark[0]}\``)) {
    errors.push(`${id}: THEME.md's action colour line does not name ${fills.dark[0]}, the fill theme.css draws in dark mode`);
  }
  if (known) {
    const fillsLine = md.split('\n').find((line) => line.startsWith('- Action fills:')) ?? '';
    for (const hex of [...fills.light, ...fills.dark]) {
      if (!fillsLine.includes(`\`${hex}\``)) errors.push(`${id}: THEME.md's action fills line does not name ${hex}`);
    }
    for (const theme of ['light', 'dark']) {
      if (new Set(fills[theme]).size < 3) {
        errors.push(`${id} (${theme}): the action fill's rest, hover and pressed states resolve to ${fills[theme].join(', ')}, so the button would not answer hover or press`);
      }
    }
  }
  const restatesGreys = Object.entries(presetOverrides(preset, 'dark')).some(
    ([name, value]) => name.startsWith('--primitive-neutral-') && shippedPrimitives[name] && !same(value, shippedPrimitives[name])
  );
  if (restatesGreys && !(preset.tintOn && preset.tintStrength > 0) && md.includes('untinted greys')) {
    errors.push(`${id}: THEME.md calls the greys untinted, but theme.css restates neutral steps`);
  }
}

finish(
  '✗ Theme export validation failed:',
  errors,
  `✓ Theme export: ${Object.keys(THEME_PRESETS).length} presets round-trip through the export in both themes, ${levers.size} levers named, ${checked.size} token references resolve, the themed AGENTS.md carries the starter and the CSS`
);
