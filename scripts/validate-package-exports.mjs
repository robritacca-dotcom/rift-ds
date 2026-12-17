#!/usr/bin/env node
/**
 * Validates the root package.json against scripts/package-manifest.mjs:
 *   1. name/version/author/exports match the manifest's source form exactly
 *      (SUBPATHS in the manifest is the single source — a subpath change
 *      is made there and mirrored into package.json, never on one side alone).
 *      The author is a hand mirror of AUTHOR_NAME/AUTHOR_URL in brand.mjs,
 *      so the credit npm prints cannot drift from the one the site renders.
 *      LICENSE's copyright line is held to AUTHOR_NAME the same way: it
 *      is copied into dist/ and ships in the tarball, and it had drifted
 *      to a short form of the name nothing else used.
 *   2. Every non-wildcard export target exists on disk; wildcard
 *      targets' base directories exist and contain at least one match.
 *   3. package-lock.json's root version matches too. npm records the
 *      version there on install, and a release bump that skips the
 *      lockfile (0.3.0 shipped that way) leaves every later plain
 *      `npm install` dirtying the tree. Fix with
 *      `npm install --package-lock-only` and commit the lockfile.
 *   4. Every `.ts` module under src/components is reachable by a
 *      consumer. See REACHABILITY below.
 *   5. Every explicit (non-wildcard) JS subpath is a lib entry in
 *      vite.lib.config.ts. See DIST ENTRIES below.
 *   6. The website workspace depends on PACKAGE_NAME, and no retired
 *      identity survives anywhere in source: every RETIRED_PACKAGE_NAMES
 *      and RETIRED_HOSTS entry in brand.mjs is a build error naming the
 *      file, so a rename or a domain move cannot leave a straggler import,
 *      install snippet or hand-written URL (brand.mjs's PACKAGE_NAME doc
 *      block owns the rename-day recipe).
 *
 * Exports are checked as subpaths only: the bin entry's presence and its
 * shebang are publint's job in the package-publish lint
 * (validate-package-publish.mjs).
 *
 * Part of the validate-registry chain, so the public import surface the
 * website dogfoods can never drift from what the package declares.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import {
  PACKAGE_NAME,
  PACKAGE_VERSION,
  distManifest,
  sourceExports,
} from './package-manifest.mjs';
import { AUTHOR_NAME, RETIRED_HOSTS, RETIRED_PACKAGE_NAMES } from './brand.mjs';
import { display, repoRoot } from './lib/fs.mjs';
import { failStep } from './lib/report.mjs';

const pkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));

const errors = [];

if (pkg.name !== PACKAGE_NAME) {
  errors.push(`package.json name is "${pkg.name}", manifest says "${PACKAGE_NAME}"`);
}
if (pkg.version !== PACKAGE_VERSION) {
  errors.push(`package.json version is "${pkg.version}", manifest says "${PACKAGE_VERSION}"`);
}

/* The author credit. It ships on the npm page from the dist manifest and
   renders in the site footer from the same brand constants, so the root
   package.json's hand-written copy is held to the generated one. */
const manifestAuthor = distManifest(pkg).author;
if (JSON.stringify(pkg.author) !== JSON.stringify(manifestAuthor)) {
  errors.push(
    `package.json author is ${JSON.stringify(pkg.author)}, manifest says ` +
      `${JSON.stringify(manifestAuthor)} — AUTHOR_NAME/AUTHOR_URL in ` +
      `scripts/brand.mjs are the source`
  );
}

/* The licence names the copyright holder, and build-package.mjs copies
   LICENSE into dist/, so this line ships to every consumer. It is the one
   place the author's name is a legal statement rather than a credit, which
   is exactly why it may not be typed from memory. */
const licenseHolder = readFileSync(join(repoRoot, 'LICENSE'), 'utf8').match(
  /^Copyright \(c\) \d{4} (.+)$/m
);
if (!licenseHolder) {
  errors.push('LICENSE has no "Copyright (c) <year> <holder>" line');
} else if (licenseHolder[1].trim() !== AUTHOR_NAME) {
  errors.push(
    `LICENSE's copyright holder is "${licenseHolder[1].trim()}", ` +
      `AUTHOR_NAME in scripts/brand.mjs says "${AUTHOR_NAME}"`
  );
}

/* The website workspace must depend on the package by its current name —
   after a rename, a stale dependency key would keep resolving the old
   symlink until `npm install` breaks loudly somewhere less helpful. */
const websitePkg = JSON.parse(
  readFileSync(join(repoRoot, 'website', 'package.json'), 'utf8')
);
if (!websitePkg.dependencies?.[PACKAGE_NAME]) {
  errors.push(
    `website/package.json has no "${PACKAGE_NAME}" dependency — ` +
      `run \`node scripts/rename-package.mjs\` after a PACKAGE_NAME change`
  );
}

/* No retired identity may survive anywhere in source: neither an old
   package name nor an old host. Empty lists = no scan; on rename day the
   old values go into RETIRED_PACKAGE_NAMES / RETIRED_HOSTS (brand.mjs)
   and this check turns every straggler into a build error naming the
   file. brand.mjs itself is exempt — it holds the lists. */
const RETIRED = [
  ...RETIRED_PACKAGE_NAMES.map((name) => ({ kind: 'package name', text: name })),
  ...RETIRED_HOSTS.map((host) => ({ kind: 'host', text: host })),
];
if (RETIRED.length > 0) {
  const SKIP_DIRS = new Set([
    'node_modules',
    '.git',
    '.next',
    'dist',
    'storybook-static',
    'coverage',
    // A sibling checkout under .claude/worktrees is on its own branch;
    // its stragglers are not this branch's to report (and the sweep
    // deliberately does not enter it either).
    'worktrees',
    // The site chat's snapshot of the tracked files (scripts/snapshot-source.mjs):
    // a gitignored copy of what this scan already reads, brand.mjs's lists included.
    '.source',
  ]);
  // brand.mjs holds the lists. HISTORY.md (local and gitignored, so absent in CI) is the
  // archived record of the predecessor package and its build journal, so naming the
  // retired package is the whole point of the file — it is history, not a straggler.
  const SKIP_FILES = new Set(['package-lock.json', 'brand.mjs', 'HISTORY.md']);
  const TEXT_EXT = /\.(ts|tsx|mjs|js|jsx|json|md|mdx|css|ya?ml|txt)$/;
  const scan = (dir) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) {
        if (!SKIP_DIRS.has(entry)) scan(path);
        continue;
      }
      if (SKIP_FILES.has(entry) || !TEXT_EXT.test(entry)) continue;
      const text = readFileSync(path, 'utf8');
      for (const { kind, text: retired } of RETIRED) {
        if (text.includes(retired)) {
          errors.push(
            `${display(path)} still mentions retired ${kind} "${retired}" — ` +
              (kind === 'host'
                ? `replace it with the current value from scripts/brand.mjs, then regenerate (npm run validate-registry)`
                : `run \`node scripts/rename-package.mjs\`, then regenerate (npm run validate-registry)`)
          );
        }
      }
    }
  };
  scan(repoRoot);
}

const lock = JSON.parse(readFileSync(join(repoRoot, 'package-lock.json'), 'utf8'));
for (const [where, v] of [
  ['root', lock.version],
  ['packages[""]', lock.packages?.['']?.version],
]) {
  if (v !== PACKAGE_VERSION) {
    errors.push(
      `package-lock.json ${where} version is "${v}", manifest says "${PACKAGE_VERSION}" — ` +
        `run \`npm install --package-lock-only\` and commit the lockfile`
    );
  }
}

const expected = sourceExports();
if (JSON.stringify(pkg.exports) !== JSON.stringify(expected)) {
  errors.push(
    `package.json "exports" is out of sync with scripts/package-manifest.mjs — ` +
      `update the manifest, then copy sourceExports() into package.json`
  );
}

for (const [key, target] of Object.entries(expected)) {
  /* A null target closes an internal part's path under the wildcard
     (INTERNAL_PARTS in the manifest); the part it closes must exist, or
     the entry is stale. */
  if (target === null) {
    if (!existsSync(join(repoRoot, 'src', `${key.slice(2)}.tsx`))) {
      errors.push(`export "${key}" closes a part that no longer exists — drop it from INTERNAL_PARTS`);
    }
    continue;
  }
  if (target.includes('*')) {
    const starIndex = target.indexOf('*');
    const baseDir = join(repoRoot, target.slice(0, starIndex));
    const suffix = target.slice(starIndex + 1);
    let hasMatch = false;
    if (existsSync(baseDir)) {
      const stack = [baseDir];
      while (stack.length > 0 && !hasMatch) {
        const dir = stack.pop();
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          if (entry.isDirectory()) stack.push(join(dir, entry.name));
          else if (entry.name.endsWith(suffix)) hasMatch = true;
        }
      }
    }
    if (!hasMatch) {
      errors.push(`export "${key}" → "${target}" matches nothing on disk`);
    }
  } else if (!existsSync(join(repoRoot, target))) {
    errors.push(`export "${key}" → "${target}" does not exist`);
  }
}

/* ---------------------------------------------------------------------------
 * REACHABILITY — every `.ts` module under src/components can be imported.
 *
 * The `./components/*` wildcard maps `.tsx` only, so a sibling `.ts` module
 * (a hook, a data table, a shader source) gets no deep-import path for free.
 * It reaches consumers one of two ways: an explicit entry in the manifest's
 * SUBPATHS, or a re-export from a `.tsx` in the same folder that the barrel
 * already exports. A module with neither still ships inside the tarball and
 * cannot be imported at all — dead weight, and an API that documentation can
 * describe but nobody can use.
 *
 * This is not hypothetical. `Avatar/demoAvatars.ts` is re-exported by nothing
 * and reachable *only* through its hand-written subpath; `ShaderField`'s two
 * modules were the second time the same gap had to be closed by hand. Both
 * were caught by a reader. This check is what makes the third one impossible.
 *
 * A genuinely internal module — imported by its component, exporting nothing
 * a consumer needs — belongs here with a reason rather than a subpath.
 */
const INTERNAL_MODULES = new Map([
  ['src/components/DatePicker/calendar.ts',
    'the date helpers and grid keys DatePicker and DateRangePicker share; the pickers are the public surface'],
  ['src/components/DatePicker/today.ts',
    'the hook both pickers read today through, so no clock is read while a server renders; the pickers and their `today` prop are the public surface'],
  ['src/components/EventCalendar/eventTime.ts',
    'reads an event\'s preformatted `time` text as a clock time so the calendar can sort it; the calendar is the public surface'],
  ['src/components/ContributionGraph/weeks.ts',
    'places each day on its own weekday\'s row and week\'s column; the graph is the public surface'],
  ['src/components/Chart/palette.ts',
    'the series colours, legend recipe and tick rules shared by the chart set; the --color-chart-series tokens it reads and the charts it configures are the public surface'],
  ['src/components/Attachment/typeMark.ts',
    'the type mark the attachment tile and viewer both draw; the components are the public surface, and the mark has no meaning outside them'],
  ['src/components/WorldMap/land.ts',
    'baked Natural Earth land path in WorldMap\'s private drawing space; the component is the public surface, and the coordinates mean nothing without its projection'],
  ['src/components/Chart/useChartAnimation.ts',
    'the entrance hook every chart in the set spreads into its series; the charts are the public surface, and the contract it keeps (animate on mount and on new data, never on a resize) is design.md\'s chart spec'],
  ['src/components/DataTable/dragGesture.ts',
    'the one pointer drag every DataTable grip runs (capture, a frame per move, a commit on release); the table is the public surface, and the helper carries the gesture rule for it alone'],
  ['src/components/DataTable/pageSticky.ts',
    'holds a DataTable\'s header and foot in view against the page\'s scroll, a frame at a time; `stickyHeader` and `stickyFooter` are the public surface, and the host\'s `--ds-sticky-top` the contract'],
  ['src/components/DataTable/filterModel.ts',
    'the filter model DataTable and TableToolbar share: kinds, operators, matching and the English words; the public names are DataTableFilter, DataTableFilterOperator and DataTableFilterLabels'],
  ['src/components/DataTable/tableContext.ts',
    'the state a DataTable hands the TableToolbar inside it; TableToolbar\'s own props are the public way to carry the same state'],
  ['src/components/DataTable/views.ts',
    'the saved view and its repair against changed columns; the table is the public surface, and its `DataTableView` type and `reconcileDataTableView` function are the published names'],
  ['src/components/DataTable/aggregates.ts',
    'the calculations a group row and the totals footer show; the table is the public surface, and its `DataTableAggregate` and `DataTableTotal` types are the published names'],
  ['src/components/DataTable/columnTypes.ts',
    'what each column type sets (alignment, sort, filter kind, editor) and how its values format; the table is the public surface, and its `DataTableColumnType` and `DataTableColumnFormat` types are the published names'],
  ['src/components/ShaderScene/assemble.ts',
    'builds one fragment shader from a scene and the passes; the component is the public surface, and SHADER_SCENES and SHADER_PASSES are the published shapes it reads'],
  ['src/components/ShaderScene/common.glsl.ts',
    'the noise, hash and lobe GLSL every scene calls, a consumer\'s own included; it is compiled into each scene ahead of its GLSL, so an author calls it by name and never imports it'],
  ['src/components/DataTable/editorKinds.ts',
    'the editor kinds DataTable and its cell editors share, with each compact field\'s floor; the table is the public surface, and its `DataTableEditorKind` and `DataTableValue` types are the kinds\' published names'],
]);

const componentsDir = join(repoRoot, 'src', 'components');
const tsModules = [];
{
  const stack = [componentsDir];
  while (stack.length > 0) {
    const dir = stack.pop();
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (
        entry.name.endsWith('.ts') &&
        !entry.name.endsWith('.d.ts') &&
        !entry.name.endsWith('.stories.ts') &&
        // Unit tests never ship (vite.lib.config.ts excludes them from the build).
        !entry.name.endsWith('.test.ts')
      ) {
        tsModules.push(full);
      }
    }
  }
}

/** Non-wildcard export targets, normalized to repo-relative paths. */
const explicitTargets = new Set(
  Object.values(expected)
    .filter((t) => t !== null && !t.includes('*'))
    .map((t) => t.replace(/^\.\//, ''))
);

for (const modulePath of tsModules) {
  const rel = relative(repoRoot, modulePath).split('\\').join('/');
  if (explicitTargets.has(rel) || INTERNAL_MODULES.has(rel)) continue;

  // Re-exported by a sibling .tsx? Textual, because that is what the bundler
  // resolves: `export … from './field.glsl'` for `field.glsl.ts`.
  const dir = dirname(modulePath);
  const base = rel.split('/').pop().replace(/\.ts$/, '');
  const reExported = readdirSync(dir)
    .filter((f) => f.endsWith('.tsx') && !f.endsWith('.stories.tsx'))
    .some((f) =>
      new RegExp(`export\\s[^;]*?\\sfrom\\s+['"]\\./${base.replace(/\./g, '\\.')}['"]`, 's')
        .test(readFileSync(join(dir, f), 'utf8'))
    );

  if (!reExported) {
    errors.push(
      `${rel} ships in the package but no consumer can import it — the ` +
        `"./components/*" wildcard maps .tsx only. Either add a subpath to ` +
        `SUBPATHS in scripts/package-manifest.mjs, re-export it from the ` +
        `.tsx beside it, or record it in INTERNAL_MODULES in this script ` +
        `with the reason it is internal`
    );
  }
}

/* ---------------------------------------------------------------------------
 * DIST ENTRIES — every explicit JS subpath is built.
 *
 * A subpath has three homes: SUBPATHS in the manifest, the root package.json
 * exports it is mirrored into (held together above), and the lib entry list
 * in vite.lib.config.ts. The build emits one module per source file
 * (preserveModules), but only for files some entry reaches — so a subpath
 * whose module nothing else imports (demoAvatars, the swatch helpers) ships
 * only if it is an entry of its own, and a module that is reached today
 * only because its component imports it stops being built the day that
 * import goes. Declaring every explicit subpath as an entry makes the dist
 * output a function of the manifest rather than of the import graph.
 *
 * The entry list is read textually, which is what keeps this check free of
 * a Vite import at validate time; an entry written in a shape the regex
 * does not recognise fails loudly here rather than passing by accident.
 */
const viteConfigPath = join(repoRoot, 'vite.lib.config.ts');
const viteConfig = readFileSync(viteConfigPath, 'utf8');
const entryBlock = viteConfig.match(/\bentry:\s*\{([\s\S]*?)\n\s*\},/);
if (!entryBlock) {
  errors.push(`could not find the lib \`entry: { … }\` block in vite.lib.config.ts`);
} else {
  const viteEntries = new Set(
    [...entryBlock[1].matchAll(/:\s*'([^']+)'/g)].map((m) => m[1])
  );
  for (const [key, target] of Object.entries(expected)) {
    if (target === null || target.includes('*') || !/\.tsx?$/.test(target)) continue;
    const src = target.replace(/^\.\//, '');
    if (!viteEntries.has(src)) {
      errors.push(
        `export "${key}" → "${target}" has no lib entry in vite.lib.config.ts — ` +
          `add it to \`build.lib.entry\` so the dist build emits it whether or ` +
          `not anything else imports it`
      );
    }
  }
}

if (errors.length > 0) {
  console.error(
    `✗ Package exports invalid:\n` + errors.map((e) => `    - ${e}`).join('\n')
  );
  failStep();
}

console.log(
  `✓ Package exports valid — ${Object.keys(expected).length} subpaths, all targets present; ` +
    `${tsModules.length} component .ts module(s) reachable; every explicit subpath is a lib entry.`
);
