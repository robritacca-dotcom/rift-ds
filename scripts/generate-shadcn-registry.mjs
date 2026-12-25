#!/usr/bin/env node
/**
 * generate-shadcn-registry.mjs
 *
 * Writes website/public/r/ — a shadcn-compatible component registry, the
 * third install path beside the npm package and the cloned repo. Any
 * consumer of the shadcn CLI can pull single components as source:
 *
 *   npx shadcn@latest add <SITE_URL>/r/button.json
 *
 * Shape:
 *   - registry.json               the index (names, titles, descriptions)
 *   - <slug>.json                 one item per public component, its
 *                                 source files EMBEDDED (tsx + css, the
 *                                 whole relative-import closure inside
 *                                 its folder)
 *   - base.json                   the shared layer every item depends
 *                                 on: tokens.css and its imports, the
 *                                 generated theme presets, the icon
 *                                 font's CSS, the JS motion constants and breakpoints,
 *                                 and src/behaviors/, less any shared file
 *                                 that draws a component, which travels with
 *                                 the items that use it
 *   - assets/<name>.woff2         font binaries, copied so the site can
 *                                 serve them (JSON can only embed text)
 *
 * Two load-bearing decisions:
 *   1. NO import rewriting. Every file's target preserves its src/
 *      layout under a brand-named folder in the consumer's project
 *      (src/components/Button/Button.tsx ->
 *      rift/components/Button/Button.tsx), so the library's own
 *      relative imports resolve verbatim after install. Cross-component
 *      imports become registryDependencies instead, as absolute URLs so
 *      they resolve without namespace configuration.
 *   2. The ONE rewrite is url(*.woff2) in CSS copies: JSON cannot carry
 *      the binaries, so they are copied to assets/ and the registry's
 *      CSS copies point at `${SITE_URL}/r/assets/<file>`. The package's
 *      own stylesheets are untouched.
 *
 * Advertised in llms.txt and on get-started. End-to-end installs need the
 * deployed site, because every dependency URL bakes in SITE_URL; a local
 * proof installs from a copy with those URLs rewritten, never from the
 * committed files. Fetches of the items are counted by website/src/proxy.ts
 * through website/src/lib/registry-downloads.ts, whose doc block owns
 * what is stored.
 *
 * The whole surface is generated, committed, and byte-compared in both
 * directions by validate-generated-files.mjs; validate-shadcn-registry.mjs
 * screens it for leaks and closure (file contents ship verbatim to
 * strangers, so corpus rules apply).
 * Runs in the validate-registry chain and the website's predev/prebuild.
 * Never hand-edit the files.
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUTHOR_NAME, AUTHOR_URL, BRAND_SHORT, SITE_URL } from './brand.mjs';
import { chatRegistry } from './component-docgen.mjs';
import { OPTIONAL_PEER_PACKAGES } from './optional-peers.mjs';
import { isEntryScript } from './lib/report.mjs';

/* The package's runtime dependencies (TanStack under DataTable): an item
   whose source imports one declares it, as an optional peer is declared,
   or `shadcn add` installs source that cannot resolve its imports. */
const RUNTIME_PACKAGES = Object.keys(
  JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).dependencies ?? {},
);
/* What the consumer brings: React itself. Any other bare import must be a
   peer or a runtime dependency an item can declare. */
const CONSUMER_PACKAGES = ['react', 'react-dom'];

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(repoRoot, 'src');
export const outputDir = join(repoRoot, 'website', 'public', 'r');

const registry = JSON.parse(
  readFileSync(join(srcDir, 'components', 'registry.json'), 'utf8')
);

const ITEM_SCHEMA = 'https://ui.shadcn.com/schema/registry-item.json';

/* Every item carries the author, in the registry-item schema's own
   recommended `name <url>` form. An item hands library source verbatim
   to a stranger's project, so the credit travels with the code rather
   than staying on the site it came from. The registry index has no
   author field in the schema, so it carries none. */
const ITEM_AUTHOR = `${AUTHOR_NAME} <${AUTHOR_URL}>`;
/** Consumer-side folder name, derived so it can never drift from the brand. */
const TARGET_ROOT = BRAND_SHORT.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** repo path under src/ -> the consumer-side target path. */
const targetFor = (absPath) => `${TARGET_ROOT}/${relative(srcDir, absPath).replace(/\\/g, '/')}`;

/** Resolve a relative import specifier the way a bundler would. */
function resolveSpecifier(fromFile, spec) {
  const base = resolve(dirname(fromFile), spec);
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}.css`, join(base, 'index.ts')]) {
    if (existsSync(candidate) && !readdirSyncSafe(candidate)) return candidate;
  }
  return null;
}
const readdirSyncSafe = (p) => {
  try {
    readdirSync(p);
    return true; // a directory, not a file
  } catch {
    return false;
  }
};

/** Every import/export specifier in a TS/TSX source: `from '...'` covers
    named and re-export forms (multiline included), the second pattern the
    side-effect `import './x.css'` form. */
const specifiersIn = (source) => [
  ...[...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]),
  ...[...source.matchAll(/(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g)].map((m) => m[1]),
];

/** @import targets in a CSS source. */
const cssImportsIn = (source) =>
  [...source.matchAll(/@import\s+(?:url\()?['"]([^'"]+)['"]\)?/g)].map((m) => m[1]);

/** url(...) font references in a CSS source. */
const fontUrlsIn = (source) =>
  [...source.matchAll(/url\(['"]?([^'")]+\.woff2)['"]?\)/g)].map((m) => m[1]);

/** slug per component folder name, for cross-component dependency edges. */
const slugByFolder = new Map(registry.components.map((c) => [c.folder ?? c.name, c.slug]));

const binaries = new Map(); // assets/<name> -> Buffer

/**
 * Walk one entry file's relative-import closure. Returns
 * { files: Map<abs path, content>, deps: Set<slug>, npm: Set<pkg>, external: Set<abs path> }
 * where `external` collects files outside the component's own folder
 * (behaviors, fonts css, tokens/motion) that the base item must carry.
 */
function walkClosure(entryFiles, ownDir) {
  const files = new Map();
  const deps = new Set();
  const npm = new Set();
  const external = new Set();
  const queue = [...entryFiles];
  const seen = new Set();
  while (queue.length > 0) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    seen.add(file);
    const inOwnDir = ownDir && file.startsWith(ownDir + sep);
    const rel = relative(srcDir, file).replace(/\\/g, '/');
    const inComponents = rel.startsWith('components/');
    if (inComponents && !inOwnDir) {
      // Another component's file: a dependency edge, not a copy.
      const folder = rel.split('/')[1];
      const slug = slugByFolder.get(folder);
      if (!slug) throw new Error(`${rel} is imported but ${folder} is not a registered component`);
      deps.add(slug);
      continue;
    }
    if (!inOwnDir) external.add(file);
    // Normalize CRLF so Windows checkouts embed byte-identical source to CI.
    let content = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const isCss = file.endsWith('.css');
    const specs = isCss ? cssImportsIn(content) : specifiersIn(content);
    for (const spec of specs) {
      if (!spec.startsWith('.')) {
        // The optional peers and the runtime dependencies become npm
        // dependencies of the item that reaches them; react and react-dom
        // are the consumer's already. Anything else would install broken.
        const owns = (name) => spec === name || spec.startsWith(`${name}/`);
        const declared = [...OPTIONAL_PEER_PACKAGES, ...RUNTIME_PACKAGES].find(owns);
        if (declared) npm.add(declared);
        // The specifier scan is textual, so it only judges what reads as a package name.
        else if (/^(@[a-z0-9-]+\/)?[a-z0-9][\w.-]*(\/[\w./-]*)?$/.test(spec) && !CONSUMER_PACKAGES.some(owns))
          throw new Error(`${rel}: imports "${spec}", which is neither a dependency nor a peer an item can declare`);
        continue;
      }
      const resolved = resolveSpecifier(file, spec);
      if (!resolved) throw new Error(`${rel}: unresolvable import "${spec}"`);
      queue.push(resolved);
    }
    if (isCss) {
      for (const fontUrl of fontUrlsIn(content)) {
        const fontPath = resolve(dirname(file), fontUrl);
        const name = basename(fontPath);
        binaries.set(name, readFileSync(fontPath));
        content = content.replaceAll(fontUrl, `${SITE_URL}/r/assets/${name}`);
      }
    }
    if (inOwnDir || !ownDir) files.set(file, content);
  }
  return { files, deps, npm, external };
}

/**
 * A shared file that itself imports a component (a behaviour drawing a Badge)
 * cannot ride in the base, which every component installs before any other
 * exists. It travels with each item that reaches it instead: that item already
 * names the component as a dependency, and the same file twice is one file.
 */
const reaching = new Map();
const reachesComponent = (file) => {
  if (!reaching.has(file)) reaching.set(file, walkClosure([file], null).deps.size > 0);
  return reaching.get(file);
};

/** Split what an item reached outside its folder: the base's share is recorded, its own is returned. */
function carriedBy(external, baseExternal) {
  const carried = new Map();
  for (const file of external) {
    if (reachesComponent(file)) carried.set(file, readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
    else baseExternal.add(file);
  }
  return carried;
}

const stringify = (obj) => JSON.stringify(obj, null, 2) + '\n';

const fileEntry = (absPath, content) => ({
  path: relative(repoRoot, absPath).replace(/\\/g, '/'),
  type: 'registry:file',
  target: targetFor(absPath),
  content,
});

/** Every file of the surface, as name -> content (string, or Buffer for assets). */
export function assembleShadcnRegistry() {
  binaries.clear();
  const out = new Map();
  const baseExternal = new Set();

  const items = [];
  for (const component of [...registry.components].sort((a, b) => a.slug.localeCompare(b.slug))) {
    const folder = component.folder ?? component.name;
    const ownDir = join(srcDir, 'components', folder);
    const entry = join(ownDir, `${component.name}.tsx`);
    if (!existsSync(entry)) throw new Error(`No entry file for ${component.name} at ${entry}`);
    const { files, deps, npm, external } = walkClosure([entry], ownDir);
    for (const [file, content] of carriedBy(external, baseExternal)) files.set(file, content);
    const item = {
      $schema: ITEM_SCHEMA,
      name: component.slug,
      type: 'registry:ui',
      title: component.label,
      description: component.description,
      author: ITEM_AUTHOR,
      ...(npm.size > 0 ? { dependencies: [...npm].sort() } : {}),
      registryDependencies: [
        `${SITE_URL}/r/base.json`,
        ...[...deps].sort().map((slug) => `${SITE_URL}/r/${slug}.json`),
      ],
      files: [...files.keys()]
        .sort()
        .map((absPath) => fileEntry(absPath, files.get(absPath))),
    };
    out.set(`${component.slug}.json`, stringify(item));
    items.push({ name: item.name, type: item.type, title: item.title, description: item.description });
  }

  /* The chat widget: one lib item carrying all of src/chat (its four barrels'
     closure), with the components it composes as dependency edges and its
     optional peers as npm dependencies, so `shadcn add .../r/chat.json`
     installs the whole widget as source beside the components it needs. */
  for (const widget of chatRegistry.widgets) {
    const ownDir = join(srcDir, 'chat');
    const entries = ['index.ts', 'server.ts', 'upstash.ts', 'demo.ts'].map((name) => join(ownDir, name));
    for (const entry of entries) {
      if (!existsSync(entry)) throw new Error(`No chat entry file at ${entry}`);
    }
    const { files, deps, npm, external } = walkClosure(entries, ownDir);
    for (const [file, content] of carriedBy(external, baseExternal)) files.set(file, content);
    const item = {
      $schema: ITEM_SCHEMA,
      name: widget.slug,
      type: 'registry:lib',
      title: `${BRAND_SHORT} ${widget.label.toLowerCase()}`,
      description: widget.description,
      author: ITEM_AUTHOR,
      ...(npm.size > 0 ? { dependencies: [...npm].sort() } : {}),
      registryDependencies: [
        `${SITE_URL}/r/base.json`,
        ...[...deps].sort().map((slug) => `${SITE_URL}/r/${slug}.json`),
      ],
      files: [...files.keys()]
        .sort()
        .map((absPath) => fileEntry(absPath, files.get(absPath))),
    };
    out.set(`${widget.slug}.json`, stringify(item));
    items.push({ name: item.name, type: item.type, title: item.title, description: item.description });
  }

  /* The base item: the token layer whole (tokens.css closure + the
     generated presets), the icon font's CSS, the JS motion constants and breakpoints,
     every .ts module of src/behaviors/ (the link provider is .tsx and
     rides in through the components that import it), and whatever else a component reached
     outside its own folder. */
  const baseEntries = [
    join(srcDir, 'tokens', 'tokens.css'),
    join(srcDir, 'tokens', 'presets', 'presets.css'),
    join(srcDir, 'tokens', 'motion.ts'),
    join(srcDir, 'tokens', 'breakpoints.ts'),
    join(srcDir, 'fonts', 'material-symbols.css'),
    ...readdirSync(join(srcDir, 'behaviors'))
      // A behaviour's unit test is not source a consumer installs.
      .filter((n) => n.endsWith('.ts') && !n.endsWith('.test.ts'))
      .map((n) => join(srcDir, 'behaviors', n)),
    ...baseExternal,
  ];
  const base = walkClosure([...new Set(baseEntries)].sort(), null);
  if (base.deps.size > 0)
    throw new Error(`The base item reaches ${[...base.deps].join(', ')}, which a single component would install without`);
  const baseItem = {
    $schema: ITEM_SCHEMA,
    name: 'base',
    type: 'registry:lib',
    title: `${BRAND_SHORT} base`,
    description:
      'The shared layer every component builds on: the token stylesheets, the generated theme presets, the icon font, the motion constants and breakpoints, and the overlay behavior hooks.',
    author: ITEM_AUTHOR,
    files: [...base.files.keys()]
      .sort()
      .map((absPath) => fileEntry(absPath, base.files.get(absPath))),
  };
  out.set('base.json', stringify(baseItem));

  out.set(
    'registry.json',
    stringify({
      $schema: 'https://ui.shadcn.com/schema/registry.json',
      name: TARGET_ROOT,
      homepage: SITE_URL,
      items: [
        { name: baseItem.name, type: baseItem.type, title: baseItem.title, description: baseItem.description },
        ...items,
      ],
    })
  );

  for (const [name, buffer] of [...binaries.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    out.set(`assets/${name}`, buffer);
  }
  return out;
}

/** What this generator writes, for the freshness check (scripts/lib/fresh.mjs). */
export function surface() {
  const files = assembleShadcnRegistry();
  return {
    regenerate: 'node scripts/generate-shadcn-registry.mjs',
    files: [...files].map(([name, content]) => [join(outputDir, ...name.split('/')), content]),
    folders: [{ dir: outputDir, entries: new Set(files.keys()), recursive: true }],
  };
}

/** Write the generated files. The chain runner calls this; run alone, the script does. */
export async function main() {
  const files = assembleShadcnRegistry();
  mkdirSync(join(outputDir, 'assets'), { recursive: true });

  let written = 0;
  for (const [name, content] of files) {
    const dest = join(outputDir, name);
    mkdirSync(dirname(dest), { recursive: true });
    const existing = !existsSync(dest)
      ? null
      : Buffer.isBuffer(content)
        ? readFileSync(dest)
        : // A CRLF checkout of an unchanged file is not a change; leave it alone.
          Buffer.from(readFileSync(dest, 'utf8').replace(/\r\n/g, '\n'));
    const next = Buffer.isBuffer(content) ? content : Buffer.from(content);
    if (existing === null || !existing.equals(next)) {
      writeFileSync(dest, next);
      written++;
    }
  }

  /* A component leaving the registry takes its item with it. */
  let pruned = 0;
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else {
        const key = relative(outputDir, path).replace(/\\/g, '/');
        if (!files.has(key)) {
          rmSync(path);
          pruned++;
        }
      }
    }
  };
  walk(outputDir);

  console.log(
    written + pruned > 0
      ? `✓ shadcn registry regenerated — ${files.size} files (${written} written, ${pruned} pruned).`
      : `✓ shadcn registry up to date — ${files.size} files.`
  );
}

if (isEntryScript(import.meta.url)) await main();
