#!/usr/bin/env node
/**
 * Fails the build when CSS, the library's or the website's, references a
 * custom property that is never defined anywhere: a typo'd or phantom token.
 *
 * Why this exists: Dialog and AlertDialog shipped styling their titles with
 * --font-heading-6-* (a token family that never existed — the type scale
 * stops at heading-3), so both modal titles silently fell back to inherited
 * body type. validate-token-references.mjs guards the semantic→primitive
 * chain inside the token files; nothing guarded the component→token edge.
 *
 * The website's CSS came into scope after the same failure there: a page
 * module wrote var(--padding-600), a step the spacing scale does not have,
 * so the browser dropped the whole padding declaration and an app bar sat
 * flush on its surface's edge; the homepage's tile checks had drawn without
 * their colour and fill the same way. An undefined var() never errors, it
 * just makes its declaration vanish, so only a check sees it.
 *
 * Scope: every CSS file under src/ (the published library) and website/src/
 * (the site, its labs included, local ones too, which source scanners read;
 * see scripts/local-labs.mjs). A reference counts as defined if ANY of these
 * declare it:
 *   - a declaration (--name: …) in any scanned CSS file (tokens included)
 *   - a string occurrence of the property name in a .ts or .tsx file under
 *     either tree (components set custom properties like --ds-swatch-color
 *     from JS)
 * The website may use every library token, but the library may not lean on
 * a property only the website defines: a library file's reference resolves
 * against the library's own definitions alone.
 */
import { display, fromRoot, read, walk } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';

/** A tree's CSS, its TS and TSX, and the custom properties they define. */
function scan(root) {
  // Build output and installed packages are not source.
  const skip = (name) => name === 'node_modules' || name === '.next';
  const css = walk(root, (name) => name.endsWith('.css'), skip);
  const ts = walk(root, (name) => ['.tsx', '.ts'].some((e) => name.endsWith(e)), skip);
  const defined = new Set();
  // Declarations in CSS: `--name:` (also catches fallback-less custom-prop
  // definitions inside component files, e.g. Swatch's --ds-swatch-color).
  for (const file of css) {
    for (const m of read(file).matchAll(/(--[\w-]+)\s*:/g)) defined.add(m[1]);
  }
  // Custom properties set from TS/TSX (inline style objects).
  for (const file of ts) {
    for (const m of read(file).matchAll(/["'`](--[\w-]+)["'`]/g)) defined.add(m[1]);
  }
  return { css, defined };
}

const library = scan(fromRoot('src'));
const site = scan(fromRoot('website', 'src'));
// The site reads every library token; the library reads only its own.
const siteDefined = new Set([...library.defined, ...site.defined]);

const problems = [];
function check(files, defined, where) {
  for (const file of files) {
    read(file).split('\n').forEach((line, i) => {
      for (const m of line.matchAll(/var\(\s*(--[\w-]+)\s*([,)])/g)) {
        // A var() with a fallback is a deliberate override hook (e.g.
        // --material-symbols-weight): it degrades gracefully, so skip it.
        if (m[2] === ',') continue;
        if (!defined.has(m[1])) {
          problems.push(`${display(file)}:${i + 1} — var(${m[1]}) is never defined anywhere in ${where}`);
        }
      }
    });
  }
}
check(library.css, library.defined, 'src/');
check(site.css, siteDefined, 'src/ or website/src/');

finish(
  '✗ Undefined custom-property references in CSS:',
  problems,
  `✓ Token usage valid — every var(--…) reference in ${library.css.length} library and ${site.css.length} website CSS files resolves to a defined property.`,
  {
    hint: '\nEvery var(--…) must resolve to a token or a custom property the file (or code beside it) defines; an undefined one silently drops its whole declaration. Fix the reference or define the property.',
  }
);
