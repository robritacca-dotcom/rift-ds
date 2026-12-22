#!/usr/bin/env node
/**
 * validate-blocks.mjs
 *
 * Guards the blocks: the whole starting pages `npx rift-ds init block`
 * copies into a consumer's app, held at their target paths under
 * src/cli/templates/blocks/ and listed in that folder's registry.json, the
 * one home of the list. Checks:
 *
 *   1. Structure: every block carries a kebab-case unique name, a label, a
 *      description of at most 160 characters ending in a full stop, a route
 *      starting with a slash, and a non-empty file list. The description
 *      ships verbatim on /blocks and in the bin's listing.
 *   2. Files, both directions: every listed file exists and sits under
 *      app/ or components/ (the two places the bin knows how to write),
 *      and every file in the tree is listed by some block, so a file the
 *      bin would never write cannot sit in the package unseen.
 *   3. Closure: every relative import in a block's files resolves to a file
 *      that block also lists. A block that imports a shared file it does
 *      not write would install into an app as a broken import.
 *   4. The catalogue: a block sits in one of the registry's categories, or
 *      names the page that documents it; its parts are files it writes
 *      under components/; an alias is never a live block's name.
 *   5. The site and Storybook, both directions: a preview
 *      (website/src/data/block-previews.tsx) for every page of every block that is not deprecated,
 *      and a "Make it live" guide (website/src/data/block-guides.ts) and a
 *      story (src/stories/Blocks.stories.tsx) for every one in the catalogue.
 *   6. Every identifier a guide's step names is in that block's files.
 *   7. No control in a block has an empty handler: a button works on the
 *      sample data, or is drawn only once the app passes what it does.
 *
 * Package subpath imports and git tracking are checked with the other
 * scaffold templates in validate-chat-widget.mjs, which covers this folder
 * beside chat/ and app/, and the consumer smoke (smoke-consumer.mjs)
 * installs every block into a scratch app and type-checks it. Runs in the validate-registry chain: it reads
 * source files only, no build output.
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import { read, repoRoot } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';

const toPosix = (p) => p.split('\\').join('/');

const blocksDir = join(repoRoot, 'src', 'cli', 'templates', 'blocks');
const registry = JSON.parse(read(join(blocksDir, 'registry.json')));
const { blocks } = registry;
const errors = [];

/* 1. Structure. */
const names = new Set();
for (const block of blocks) {
  const where = `blocks registry → ${block.name ?? '(missing name)'}`;
  for (const field of ['name', 'label', 'description', 'route']) {
    if (typeof block[field] !== 'string' || block[field].trim() === '') {
      errors.push(`${where}: "${field}" must be a non-empty string`);
    }
  }
  if (typeof block.name === 'string' && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(block.name)) {
    errors.push(`${where}: the name must be kebab-case`);
  }
  if (names.has(block.name)) errors.push(`${where}: duplicate name`);
  names.add(block.name);
  if (typeof block.description === 'string') {
    if (block.description.length > 160) errors.push(`${where}: the description runs past 160 characters`);
    if (!block.description.endsWith('.')) errors.push(`${where}: the description must end in a full stop`);
  }
  if (typeof block.route === 'string' && !block.route.startsWith('/')) {
    errors.push(`${where}: the route must start with a slash`);
  }
  if (!Array.isArray(block.files) || block.files.length === 0) {
    errors.push(`${where}: "files" must list at least one file`);
  }
}

/* 2. Files, both directions. */
const treeFiles = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else treeFiles.push(toPosix(relative(blocksDir, full)));
  }
};
walk(blocksDir);
const claimed = new Set();
for (const block of blocks) {
  for (const file of block.files ?? []) {
    claimed.add(file);
    if (!/^(app|components)\//.test(file)) {
      errors.push(`${block.name}: "${file}" must sit under app/ or components/, the two places init block writes`);
    }
    if (!existsSync(join(blocksDir, ...file.split('/')))) {
      errors.push(`${block.name}: lists "${file}", which src/cli/templates/blocks/ does not hold`);
    }
  }
}
for (const file of treeFiles) {
  if (file === 'registry.json') continue;
  if (!claimed.has(file)) errors.push(`src/cli/templates/blocks/${file} is listed by no block, so init block never writes it`);
}

/* 3. Closure: relative imports stay inside the block's own files. */
const importRe = /(?:from|import)\s+['"](\.{1,2}\/[^'"]+)['"]/g;
const EXTENSIONS = ['', '.tsx', '.ts', '.css'];
for (const block of blocks) {
  const own = new Set(block.files ?? []);
  for (const file of block.files ?? []) {
    const full = join(blocksDir, ...file.split('/'));
    if (!existsSync(full) || !/\.(tsx?|css)$/.test(file)) continue;
    for (const match of read(full).matchAll(importRe)) {
      const base = posix.normalize(posix.join(posix.dirname(file), match[1]));
      const target = EXTENSIONS.map((ext) => base + ext).find(
        (candidate) => existsSync(join(blocksDir, ...candidate.split('/'))) && statSync(join(blocksDir, ...candidate.split('/'))).isFile()
      );
      if (!target) {
        errors.push(`${block.name}: ${file} imports "${match[1]}", which resolves to nothing in the blocks tree`);
      } else if (!own.has(target)) {
        errors.push(`${block.name}: ${file} imports ${target}, which the block does not list, so it would install as a broken import`);
      }
    }
  }
}

/* 4. The catalogue: a category or the page that documents it, parts and pages the block writes. */
const categoryIds = new Set(registry.categories.map((category) => category.id));
const catalogue = blocks.filter((block) => block.category);
const pagesOf = (block) => block.pages ?? [{ key: block.name, label: block.label, route: block.route }];
for (const block of blocks) {
  if (block.deprecated) {
    if (block.category) errors.push(`${block.name}: a deprecated block has no "category", so the site and init's list leave it out`);
  } else if (block.category ? !categoryIds.has(block.category) : !block.documentedAt) {
    errors.push(`${block.name}: needs a "category" from the registry's list, or "documentedAt", the page that documents it`);
  }
  if (!Array.isArray(block.parts) || block.parts.length === 0) errors.push(`${block.name}: "parts" must name at least one file`);
  for (const part of block.parts ?? []) {
    if (!block.files?.includes(part) || !part.startsWith('components/')) errors.push(`${block.name}: the part "${part}" is not a file under components/ the block lists`);
  }
  if (pagesOf(block)[0].key !== block.name) errors.push(`${block.name}: the key of its first page must be the block's own name`);
  if (pagesOf(block)[0].route !== block.route) errors.push(`${block.name}: the first of its "pages" must be the one at "route"`);
  for (const alias of block.aliases ?? []) if (names.has(alias)) errors.push(`${block.name}: the alias "${alias}" is a block's own name`);
}
for (const id of categoryIds) if (!catalogue.some((block) => block.category === id)) errors.push(`the category "${id}" holds no block`);

/* 5. The site: a preview, a story and a guide for each, and none for anything else. */
const compare = (what, have, want) => {
  for (const key of want) if (!have.has(key)) errors.push(`${what} has no entry for "${key}"`);
  for (const key of have) if (!want.has(key)) errors.push(`${what} has "${key}", which no block in the registry is named`);
};
const keysOf = (file, name) => {
  const source = read(join(repoRoot, ...file.split('/')));
  return new Set([...source.slice(source.indexOf(`const ${name}`)).matchAll(/^ {2}"?([a-z0-9-]+)"?:\s/gm)].map((m) => m[1]));
};
const pageKeys = (list) => new Set(list.flatMap((block) => pagesOf(block).map((page) => page.key)));
const pascal = (key) => key.replace(/(^|-)([a-z0-9])/g, (_, __, letter) => letter.toUpperCase());
compare('BLOCK_PREVIEWS in website/src/data/block-previews.tsx', keysOf('website/src/data/block-previews.tsx', 'BLOCK_PREVIEWS'), pageKeys(blocks.filter((block) => !block.deprecated)));
compare('BLOCK_GUIDES in website/src/data/block-guides.ts', keysOf('website/src/data/block-guides.ts', 'BLOCK_GUIDES'), new Set(catalogue.map((block) => block.name)));
const stories = read(join(repoRoot, 'src', 'stories', 'Blocks.stories.tsx'));
compare(
  'src/stories/Blocks.stories.tsx',
  new Set([...stories.matchAll(/^export const (\w+): Story/gm)].map((m) => m[1])),
  new Set([...pageKeys(catalogue)].map((key) => pascal(key)))
);

/* 6. A guide's steps name things the block's files hold, so a step cannot outlive what it is about. */
const guides = read(join(repoRoot, 'website', 'src', 'data', 'block-guides.ts'));
for (const block of catalogue) {
  const own = guides.match(new RegExp(`^ {2}"?${block.name}"?: \\[([\\s\\S]*?)^ {2}\\],`, 'm'))?.[1] ?? '';
  const source = block.files.filter((file) => existsSync(join(blocksDir, ...file.split('/')))).map((file) => read(join(blocksDir, ...file.split('/')))).join('\n');
  for (const [, list] of own.matchAll(/names: \[([^\]]*)\]/g)) {
    for (const [, name] of list.matchAll(/"([^"]+)"/g)) {
      if (!new RegExp(`\\b${name}\\b`).test(source)) errors.push(`BLOCK_GUIDES → ${block.name} names ${name}, which none of the block's files hold`);
    }
  }
}

/* 7. No button that does nothing: a block never ships an empty handler on a control. */
for (const file of treeFiles.filter((name) => name.endsWith('.tsx'))) {
  const inert = read(join(blocksDir, ...file.split('/'))).match(/\bon(?:Click|Select|Search|Help|Chat|Press)[=:]\s*\{?\(\)\s*=>\s*\{\s*\}/);
  if (inert) errors.push(`${file}: ${inert[0]} is a control that does nothing. Make it work on the sample data, or draw it only when the app passes a handler`);
}

finish(
  '✗ Blocks validation failed:',
  errors,
  `✓ Blocks valid — ${catalogue.length} in the catalogue, ${blocks.length} in all, ${claimed.size} files, previews, stories and guides in step.`
);
