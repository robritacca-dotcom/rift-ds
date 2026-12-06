#!/usr/bin/env node
/**
 * validate-theme-treatments.mjs
 *
 * Holds the site's theme treatment stylesheets to the rules that keep them
 * a consumer's kind of CSS and not a second token system. A theme preset is
 * pure tokens; a treatment is the extra a theme's look needs that no token
 * says (a hard offset under a control, an uneven corner, a face on one
 * element type), written the way a consumer would write it over a theme:
 * in a layer above the components, reading the theme's semantic tokens.
 * design.md's "Theme treatments" owns the pattern; this script owns the
 * mechanics.
 *
 * Every file in website/src/styles/theme-treatments/ must:
 *   1. be named for a preset id in THEME_PRESETS (website/src/lib/theme/
 *      presets.ts), so a treatment cannot outlive or misname its theme;
 *   2. state the layer order first, the library's three layers then
 *      site.treatment (scripts/validate-component-layers.mjs holds the
 *      order), and hold every rule in exactly one `@layer site.treatment`
 *      block, so it outranks component styles while a consumer's unlayered
 *      CSS still outranks it;
 *   3. scope every selector under `html[data-brand="<its id>"]`, so it
 *      draws nothing in any other theme;
 *   4. reference no `--primitive-*` token: a treatment reads semantic roles,
 *      the tier components read;
 *   5. write no colour: no hex, no rgb/hsl/hwb/lab/lch/oklab/oklch/color()
 *      literal, so every colour it shows comes from the theme's tokens in
 *      both modes. color-mix() over tokens is allowed; geometry literals
 *      (an offset, a corner shape) are what a treatment is for;
 *   6. be imported by the root layout (website/src/app/layout.tsx), so a
 *      treatment on disk is a treatment on the site.
 *
 * Runs in the validate-registry chain and the website's prebuild: it reads
 * source CSS and the preset registry only.
 */
import { existsSync, readdirSync } from 'node:fs';
import postcss from 'postcss';
import { display, fromRoot, read } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';
import { loadThemeSource } from './generate-preset-stylesheets.mjs';

const DIR = fromRoot('website/src/styles/theme-treatments');
const LAYOUT = fromRoot('website/src/app/layout.tsx');
const LAYER = 'site.treatment';
const ORDER = `@layer rift.tokens, rift.preset, rift.components, ${LAYER};`;

/** Colour literals a treatment may not write (rule 5). */
const COLOUR_LITERAL = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;

const errors = [];
const { THEME_PRESETS } = await loadThemeSource();
const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith('.css')) : [];
const layout = read(LAYOUT);

for (const file of files) {
  const path = `${DIR}/${file}`;
  const name = display(path);
  const id = file.replace(/\.css$/, '');

  // 1. Named for a preset.
  if (!(id in THEME_PRESETS)) {
    errors.push(`${name}: "${id}" is not a preset id in THEME_PRESETS; name the file for the theme it treats`);
  }

  // 6. Imported by the root layout.
  if (!layout.includes(`styles/theme-treatments/${file}`)) {
    errors.push(`${name} is not imported by website/src/app/layout.tsx, so it never reaches the site`);
  }

  let root;
  try {
    root = postcss.parse(read(path), { from: path });
  } catch (error) {
    errors.push(`${name} does not parse: ${error.message}`);
    continue;
  }

  // 2. The layer order first, then exactly one site.treatment block.
  let orderSeen = false;
  let blocks = 0;
  for (const node of root.nodes) {
    if (node.type === 'comment') continue;
    const line = node.source?.start?.line ?? '?';
    if (node.type === 'atrule' && node.name === 'layer' && !node.nodes) {
      if (`@layer ${node.params};` !== ORDER) {
        errors.push(`${name}:${line} states "@layer ${node.params};"; state exactly "${ORDER}"`);
      }
      orderSeen = true;
      continue;
    }
    if (!orderSeen) {
      errors.push(`${name}:${line} has a rule before the layer order: put "${ORDER}" first`);
      orderSeen = true;
    }
    if (node.type === 'atrule' && node.name === 'layer' && node.params === LAYER) {
      blocks += 1;
      continue;
    }
    errors.push(`${name}:${line} has something outside @layer ${LAYER}: keep every rule inside the one block`);
  }
  if (!orderSeen) errors.push(`${name} does not state the layer order "${ORDER}"`);
  if (blocks !== 1) errors.push(`${name} has ${blocks} "@layer ${LAYER} { }" blocks; keep every rule in exactly one`);

  // 3. Every selector scoped to its own theme.
  const scope = `html[data-brand="${id}"]`;
  root.walkRules((rule) => {
    if (rule.parent?.type === 'atrule' && rule.parent.name === 'keyframes') return;
    for (const selector of rule.selectors) {
      if (!selector.trim().startsWith(scope)) {
        errors.push(`${name}:${rule.source?.start?.line ?? '?'} selector "${selector.trim()}" is not scoped under ${scope}`);
      }
    }
  });

  // 4 and 5. No primitives, no colour literals, in any value.
  root.walkDecls((decl) => {
    const line = decl.source?.start?.line ?? '?';
    if (decl.value.includes('--primitive-') || decl.prop.startsWith('--primitive-')) {
      errors.push(`${name}:${line} ${decl.prop} reaches a primitive; read a semantic token instead`);
    }
    if (COLOUR_LITERAL.test(decl.value)) {
      errors.push(`${name}:${line} ${decl.prop} writes a colour literal; take every colour from the theme's tokens`);
    }
  });
}

finish(
  '✗ Theme treatment validation failed:',
  errors,
  `✓ Theme treatments valid: ${files.length} treatment stylesheet(s), each scoped to its own preset, layered and drawn from tokens.`
);
