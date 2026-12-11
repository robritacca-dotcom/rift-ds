#!/usr/bin/env node
/**
 * Validates src/components/registry.json against the filesystem.
 *
 * Every folder in src/components must appear in exactly one of the
 * registry's lists (`components`, `docOnlyHelpers`, or `deprecatedAliases`
 * for a renamed component's old name, kept as one re-exporting module), and every
 * registry entry must have a folder. Runs before every build — library,
 * Storybook, and website — so the public component count can never
 * silently drift from reality.
 *
 * Entry shape: each component carries `name`, `label`, `slug`,
 * `description`, `category` and `client`, plus `folder` when the
 * implementation lives in a shared folder (the registry's `folder` values
 * are the authoritative list; Chart/ and the Inspector/ family sharing
 * Inspector.css are the examples) and `recharts: true` when the module
 * imports recharts. That flag is independent of `folder` (FunnelChart is
 * recharts-backed in its own folder) and is held to the real imports by
 * scripts/generate-library-barrel.mjs, not here. Each category carries
 * `id`, `label` and `description`; the description reaches the chat corpus
 * and the MCP tools.
 *
 * A component a reader could mistake for another carries `alternatives`:
 * each names a registered component and `when` to pick it instead (a
 * clause completing "Use <label> instead when …"), and every pair is named
 * from both sides. A deprecated component (@deprecated on its export's doc
 * comment) is the exception: it names its replacements one way, and no live
 * component may name it, so no page recommends what is on its way out.
 *
 * Beyond folder parity, this script checks: well-formed metadata
 * (kebab-case unique slugs that never collide with a category id, unique
 * labels, descriptions of at most 160 chars ending in a full stop, a
 * registered category, no empty category, categories sorted), a stories
 * file per public component, the component list sorted by name, `client`
 * matching whether the file declares 'use client', and, for a file
 * without the directive, that it does not need it (the closure walk
 * documented above `reactKeys` below, with CLIENT_ONLY_PACKAGES for
 * packages such as recharts that ship no client boundary). It also fails
 * on Finder duplicate files ("Name 2.tsx") anywhere in the repo.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { repoRoot } from './lib/fs.mjs';
import { failStep } from './lib/report.mjs';

const componentsDir = join(repoRoot, 'src', 'components');

/**
 * Whether a registered component is deprecated as a whole: the doc comment
 * directly above its exported const or function carries @deprecated (a
 * deprecated prop inside it does not count). Read from source, so it needs
 * no registry field to keep in step.
 */
const deprecationCache = new Map();
function isDeprecatedComponent(entry) {
  if (deprecationCache.has(entry.name)) return deprecationCache.get(entry.name);
  const file = join(componentsDir, entry.folder ?? entry.name, `${entry.name}.tsx`);
  let deprecated = false;
  if (existsSync(file)) {
    const source = readFileSync(file, 'utf8');
    const match = source.match(
      new RegExp(`/\\*\\*((?:(?!/\\*\\*)(?!\\*/)[\\s\\S])*)\\*/\\s*export\\s+(?:const|function)\\s+${entry.name}\\b`)
    );
    deprecated = Boolean(match && match[1].includes('@deprecated'));
  }
  deprecationCache.set(entry.name, deprecated);
  return deprecated;
}

/**
 * macOS (Finder copy-paste, iCloud sync conflicts) creates duplicates
 * named "original 2.ext". They silently shadow the real file — fail the
 * build so they get deleted instead of committed.
 */
const FINDER_DUPLICATE = /^.+ [2-9]\d*(\.[^ ]+)?$/;
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  '.venv',
  'dist',
  'out',
  'build',
  'storybook-static',
]);

function findFinderDuplicates(dir, found = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (FINDER_DUPLICATE.test(entry.name)) {
      found.push(relative(repoRoot, full));
      continue;
    }
    if (entry.isDirectory()) findFinderDuplicates(full, found);
  }
  return found;
}

const registry = JSON.parse(
  readFileSync(join(componentsDir, 'registry.json'), 'utf8')
);

const folders = readdirSync(componentsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const componentNames = registry.components.map((c) => c.name);
// A component's implementation folder is its name unless `folder` points at a
// shared one (the chart set lives in Chart/).
const componentFolder = (c) => c.folder ?? c.name;

/*
 * Does a component without 'use client' actually need it?
 *
 * The flag check below only proves the registry matches the file. It cannot
 * see a component that should declare the directive and doesn't, which is
 * how every recharts chart shipped server-unsafe: a consumer rendering one
 * from a React Server Component crashed, and nothing here noticed, because
 * the site only ever renders charts from client pages.
 *
 * So walk the file's relative-import closure, stopping at any module that
 * declares 'use client' itself (that is a boundary, and fine). A module in
 * the closure needs the directive when it uses a React API the server build
 * lacks, or imports a package that renders client-only.
 *
 * The API list is not typed here: it is the difference between React's
 * default build and its react-server build, asked of the installed React,
 * so a React upgrade that moves an API moves this check with it.
 */
const reactKeys = (conditions) =>
  new Set(
    JSON.parse(
      execFileSync(
        process.execPath,
        [...conditions, '-e', "process.stdout.write(JSON.stringify(Object.keys(require('react'))))"],
        { cwd: repoRoot, encoding: 'utf8' }
      )
    )
  );
const serverReact = reactKeys(['--conditions=react-server']);
const CLIENT_ONLY_REACT = new Set([...reactKeys([])].filter((k) => !serverReact.has(k)));

/** Packages that call client-only React APIs and ship no 'use client' boundary of their own. */
const CLIENT_ONLY_PACKAGES = {
  recharts: 'calls useContext and useState internally and declares no client boundary',
};

const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

function resolveRelative(fromFile, spec) {
  const base = join(dirname(fromFile), spec);
  for (const candidate of [base, `${base}.tsx`, `${base}.ts`, join(base, 'index.tsx'), join(base, 'index.ts')]) {
    if (/\.(tsx?|jsx?)$/.test(candidate) && existsSync(candidate)) return candidate;
  }
  return null;
}

function clientNeeds(entry) {
  const needs = [];
  const seen = new Set();
  const stack = [entry];
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const raw = readFileSync(file, 'utf8');
    if (file !== entry && /^'use client'/m.test(raw)) continue;
    const src = stripComments(raw);
    const where = relative(repoRoot, file).replaceAll('\\', '/');
    const used = new Set();
    for (const m of src.matchAll(/import\s+(?:type\s+)?([^'";]*?)\s+from\s+['"]react['"]/g)) {
      const named = m[1].match(/\{([^}]*)\}/);
      if (!named) continue;
      for (const part of named[1].split(',')) {
        const name = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0];
        if (CLIENT_ONLY_REACT.has(name) && !/^\s*type\s/.test(part)) used.add(name);
      }
    }
    for (const m of src.matchAll(/\bReact\.(\w+)/g)) if (CLIENT_ONLY_REACT.has(m[1])) used.add(m[1]);
    if (used.size) needs.push(`${where} uses ${[...used].sort().join(', ')} (absent from React's server build)`);
    for (const m of src.matchAll(/(?:import|export)\s[^'";]*?from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]/g)) {
      const spec = m[1] ?? m[2];
      if (spec.startsWith('.')) {
        const next = resolveRelative(file, spec);
        if (next) stack.push(next);
      } else {
        const pkg = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
        if (CLIENT_ONLY_PACKAGES[pkg] && !/^\s*import\s+type\s/m.test(m[0])) {
          needs.push(`${where} imports ${pkg}, which ${CLIENT_ONLY_PACKAGES[pkg]}`);
        }
      }
    }
  }
  return needs;
}
// A renamed component keeps its old folder as a deprecated alias: one module
// that re-exports the new component under the old name, so imports of the
// old name and its deep path still resolve (the published API only grows).
// It has no page, story or schema of its own; the barrel generator exports it.
const deprecatedAliases = registry.deprecatedAliases ?? [];
const aliasProblems = [];
for (const alias of deprecatedAliases) {
  const file = join(componentsDir, alias.name, `${alias.name}.tsx`);
  if (!registry.components.some((c) => c.name === alias.replacedBy)) {
    aliasProblems.push(`${alias.name}: replacedBy names "${alias.replacedBy}", which is not a registered component`);
  }
  if (registry.components.some((c) => c.name === alias.name)) {
    aliasProblems.push(`${alias.name} is both a component and a deprecated alias`);
  }
  if (!existsSync(file)) continue; // folder parity below reports the missing folder
  const source = readFileSync(file, 'utf8');
  if (!source.includes('@deprecated') || !source.includes(`/${alias.replacedBy}/${alias.replacedBy}'`)) {
    aliasProblems.push(`${alias.name}: src/components/${alias.name}/${alias.name}.tsx must import ${alias.replacedBy} and mark its exports @deprecated`);
  }
}
if (aliasProblems.length > 0) {
  console.error(
    `✗ Deprecated aliases in src/components/registry.json are wrong:\n` +
      aliasProblems.map((p) => `    - ${p}`).join('\n'),
  );
  process.exit(1);
}
const registered = [
  ...new Set([
    ...registry.components.map(componentFolder),
    ...registry.docOnlyHelpers,
    ...deprecatedAliases.map((a) => a.name),
  ]),
].sort();

const missingFromRegistry = folders.filter((f) => !registered.includes(f));
const missingFromDisk = registered.filter((r) => !folders.includes(r));
const duplicates = componentNames.filter((c) =>
  registry.docOnlyHelpers.includes(c)
);

/*
 * Metadata checks. Every field below is consumed somewhere real — the slug
 * routes the website, the label names the sidebar entry, the description
 * becomes the page title and feeds sidebar search, and `client` records
 * whether the component declares 'use client'. A malformed entry would
 * otherwise surface as a broken page or a missing title, far from the cause.
 */
const metaErrors = [];
const seenSlugs = new Map();
const seenLabels = new Map();

/*
 * Category checks. Categories are objects because their label and description
 * are both served: the /components index sections and the sidebar accordions
 * display the label (with a count), and the chat corpus and the MCP tools
 * carry the description. Ids are the index's `#<id>` anchor namespace
 * and have historically been routes, so they stay disjoint from component
 * slugs rather than ever ambiguously naming both a section and a component.
 */
const categoryIds = registry.categories.map((cat) => cat.id);

for (const cat of registry.categories) {
  const where = `categories["${cat.id ?? '?'}"]`;
  for (const field of ['id', 'label', 'description']) {
    if (typeof cat[field] !== 'string' || cat[field].trim() === '') {
      metaErrors.push(`${where}.${field} is missing or empty`);
    }
  }
  if (cat.id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(cat.id)) {
    metaErrors.push(`${where}.id "${cat.id}" is not kebab-case`);
  }
  if (cat.description && !cat.description.trim().endsWith('.')) {
    metaErrors.push(`${where}.description should end in a full stop`);
  }
  if (cat.description && cat.description.length > 160) {
    metaErrors.push(`${where}.description is ${cat.description.length} chars — keep it under 160`);
  }
}

const dupCategoryIds = categoryIds.filter((id, i) => categoryIds.indexOf(id) !== i);
if (dupCategoryIds.length > 0) {
  metaErrors.push(`duplicate category ids: ${[...new Set(dupCategoryIds)].join(', ')}`);
}
if (JSON.stringify(categoryIds) !== JSON.stringify([...categoryIds].sort())) {
  metaErrors.push('categories must be sorted alphabetically by id');
}
for (const cat of registry.categories) {
  if (cat.id && !registry.components.some((c) => c.category === cat.id)) {
    metaErrors.push(
      `categories["${cat.id}"] has no components — an empty category is drift, remove it or assign it a component`
    );
  }
}

for (const c of registry.components) {
  const where = `components["${c.name}"]`;
  for (const field of ['name', 'label', 'slug', 'description', 'category']) {
    if (typeof c[field] !== 'string' || c[field].trim() === '') {
      metaErrors.push(`${where}.${field} is missing or empty`);
    }
  }
  if (typeof c.client !== 'boolean') {
    metaErrors.push(`${where}.client must be a boolean (does the component declare 'use client'?)`);
  }
  if (c.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug)) {
    metaErrors.push(`${where}.slug "${c.slug}" is not kebab-case`);
  }
  if (c.description && !c.description.trim().endsWith('.')) {
    metaErrors.push(`${where}.description should end in a full stop`);
  }
  if (c.description && c.description.length > 160) {
    metaErrors.push(`${where}.description is ${c.description.length} chars — keep it under 160`);
  }
  // Alternatives: the look-alikes a component names, each with the condition
  // that picks it. A pair is named from both sides, so a reader landing on
  // either page finds the other, with one exception: a deprecated component
  // (its export's doc comment carries @deprecated) points forward to its
  // replacements, and nothing live points back at it, since a page that
  // recommends a component on its way out sends readers the wrong way.
  if (c.alternatives !== undefined) {
    const cDeprecated = isDeprecatedComponent(c);
    if (!Array.isArray(c.alternatives) || c.alternatives.length === 0) {
      metaErrors.push(`${where}.alternatives must be a non-empty list, or absent`);
    }
    const seenAlternatives = new Set();
    for (const alt of Array.isArray(c.alternatives) ? c.alternatives : []) {
      const other = registry.components.find((candidate) => candidate.name === alt?.name);
      if (!other) {
        metaErrors.push(`${where}.alternatives names "${alt?.name}", which is not a registered component`);
        continue;
      }
      if (other.name === c.name) metaErrors.push(`${where}.alternatives names the component itself`);
      if (seenAlternatives.has(other.name)) metaErrors.push(`${where}.alternatives names ${other.name} twice`);
      seenAlternatives.add(other.name);
      const otherDeprecated = isDeprecatedComponent(other);
      if (otherDeprecated && !cDeprecated) {
        metaErrors.push(
          `${where}.alternatives names ${other.name}, which is deprecated: name what replaced it instead`
        );
      } else if (!cDeprecated && !(other.alternatives ?? []).some((back) => back?.name === c.name)) {
        metaErrors.push(
          `${where}.alternatives names ${other.name}, but ${other.name} does not name ${c.name} back: say on both sides when to pick which`
        );
      }
      const when = alt.when;
      if (typeof when !== 'string' || when.trim() === '') {
        metaErrors.push(`${where}.alternatives["${other.name}"].when is missing or empty`);
      } else if (!/^[a-z]/.test(when) || /[.\s]$/.test(when) || when.includes('—') || when.length > 120) {
        metaErrors.push(
          `${where}.alternatives["${other.name}"].when completes "Use ${other.label} instead when …": ` +
            `start it lower case, end it without a full stop, keep it under 120 chars and free of em dashes`
        );
      }
    }
  }
  if (c.category && !categoryIds.includes(c.category)) {
    metaErrors.push(
      `${where}.category "${c.category}" is not in the registry's categories list — ` +
        `add it deliberately rather than inventing a category per component`
    );
  }
  if (c.slug) {
    if (seenSlugs.has(c.slug)) metaErrors.push(`slug "${c.slug}" is used by both ${seenSlugs.get(c.slug)} and ${c.name}`);
    else seenSlugs.set(c.slug, c.name);
    if (categoryIds.includes(c.slug)) {
      metaErrors.push(
        `slug "${c.slug}" collides with a category id — slugs route /components/* pages and ` +
          `ids anchor the index sections, so the two sets must stay disjoint`
      );
    }
  }
  if (c.label) {
    if (seenLabels.has(c.label)) metaErrors.push(`label "${c.label}" is used by both ${seenLabels.get(c.label)} and ${c.name}`);
    else seenLabels.set(c.label, c.name);
  }
}

// `client` must match reality, or the registry is documenting a bug.
for (const c of registry.components) {
  const file = join(componentsDir, componentFolder(c), `${c.name}.tsx`);
  if (!existsSync(file)) continue;
  const declares = /^'use client'/m.test(readFileSync(file, 'utf8'));
  if (declares !== c.client) {
    metaErrors.push(
      `components["${c.name}"].client is ${c.client} but ${c.name}.tsx ` +
        `${declares ? 'declares' : 'does not declare'} 'use client'`
    );
  }
  if (!declares) {
    const needs = clientNeeds(file);
    if (needs.length) {
      metaErrors.push(
        `${c.name}.tsx does not declare 'use client', so rendering it from a Server Component ` +
          `crashes: ${needs.join('; ')}. Add the directive and set client: true`
      );
    }
  }
}

/*
 * Every public component needs at least one stories file. Stories are not
 * just docs here: `npm run test` renders every story headlessly and runs
 * axe against it, so a component without one silently gets zero render
 * tests, zero a11y coverage, and no Storybook page — and nothing else in
 * the chain would notice.
 */
const missingStories = registry.components
  .filter(
    (c) =>
      !readdirSync(join(componentsDir, componentFolder(c))).some((f) =>
        f.startsWith(`${c.name}.stories.`)
      )
  )
  .map((c) => c.name);
if (missingStories.length > 0) {
  metaErrors.push(
    `no stories file — these components get no render tests, no a11y ` +
      `coverage, and no Storybook page: ${missingStories.join(', ')}`
  );
}

const sortedNames = [...componentNames].sort();
if (JSON.stringify(componentNames) !== JSON.stringify(sortedNames)) {
  metaErrors.push('components must be sorted alphabetically by name');
}

const finderDuplicates = findFinderDuplicates(repoRoot);

let failed = false;

if (metaErrors.length > 0) {
  failed = true;
  console.error('✗ Component registry metadata is invalid:');
  for (const e of metaErrors) console.error(`    - ${e}`);
}

if (finderDuplicates.length > 0) {
  failed = true;
  console.error(
    `✗ Finder-style duplicate files (" 2" copies) — delete them:\n` +
      finderDuplicates.map((f) => `    - ${f}`).join('\n')
  );
}

if (missingFromRegistry.length > 0) {
  failed = true;
  console.error(
    `✗ Component folders missing from src/components/registry.json:\n` +
      missingFromRegistry.map((f) => `    - ${f}`).join('\n') +
      `\n  Add each to "components" (public) or "docOnlyHelpers" (internal).`
  );
}

if (missingFromDisk.length > 0) {
  failed = true;
  console.error(
    `✗ Registry entries with no folder in src/components:\n` +
      missingFromDisk.map((r) => `    - ${r}`).join('\n')
  );
}

if (duplicates.length > 0) {
  failed = true;
  console.error(
    `✗ Listed in both "components" and "docOnlyHelpers": ${duplicates.join(', ')}`
  );
}

if (failed) {
  failStep();
}

console.log(
  `✓ Component registry in sync — ${registry.components.length} public components, ` +
    `${registry.docOnlyHelpers.length} doc-only helpers.`
);
