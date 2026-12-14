#!/usr/bin/env node
/**
 * generate-component-md.mjs
 *
 * Builds website/public/components/<slug>.md — one markdown page per public
 * component, served beside the live docs page (append .md to a component
 * URL), the chat widget's page under /components included. The content is the prop contract for an agent to read
 * or a visitor to copy: registry metadata, import lines, the component's
 * alternatives, the documented props of every export and its tested keys, from the same assembleComponentApi() pass that
 * feeds Storybook's props tables, the shipped .d.ts and the /api/mcp
 * get_component tool. No hand-written facts live here, so the files cannot
 * drift from the source: validate-generated-files.mjs regenerates in memory
 * and byte-compares on every build. These point at the files: the
 * "For agents" dialog on component pages
 * (website/src/components/PageLinks/PageAgentDocs.tsx), the plain link
 * ComponentInstallStrip closes each page with, the page's text/markdown
 * alternate (componentPageMetadata), the MCP get_component response's
 * markdownUrl, and each file's own Alternatives links.
 *
 * Deterministic and public-only, like every generated surface: no network,
 * no timestamps (the version stamp is PACKAGE_VERSION, which only moves on
 * a release), and nothing that is not already published through the
 * registries and the prop JSDoc. Runs via the validate-registry chain and
 * the website's predev/prebuild — never edit the generated files by hand.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assembleComponentApi } from './generate-component-api.mjs';
import { PACKAGE_NAME, PACKAGE_VERSION } from './package-manifest.mjs';
import { SITE_URL } from './brand.mjs';
import { chatRegistry, repoRoot } from './component-docgen.mjs';
import { isEntryScript } from './lib/report.mjs';
import { alternativesFor, keyboardFor, keyLabel, keysOf } from './keyboard-patterns.mjs';
import { sizeOf } from './component-sizes.mjs';

/** The component pages' folder, the chat widget's page included. */
export const outputDir = join(repoRoot, 'website', 'public', 'components');

/**
 * The canonical site origin — scripts/brand.mjs is the one home for it,
 * and the website reads the same value through its generated mirror, so
 * every generated file and the site agree by construction. Kept as a
 * function because every generator calls it that way.
 */
export function siteUrl() {
  return SITE_URL;
}

/**
 * One markdown table cell: pipes escaped, and every run of whitespace that
 * holds a line break folded to one space, so a JSDoc paragraph break reads
 * as a sentence gap rather than a double space.
 */
const cell = (value) =>
  String(value ?? '').replace(/\|/g, '\\|').replace(/[ \t]*\r?\n\s*/g, ' ').trim();

/**
 * A code span that survives backticks inside it: the fence is one backtick
 * longer than the longest run in the text, padded with a space when the
 * text starts or ends with one (`remainingLabel`'s default is a template
 * string, and a single-backtick fence closed it after `(remaining: number) => `).
 */
const code = (text) => {
  const longest = Math.max(0, ...[...text.matchAll(/`+/g)].map((run) => run[0].length));
  const fence = '`'.repeat(longest + 1);
  const pad = longest > 0 ? ' ' : '';
  return `${fence}${pad}${text}${pad}${fence}`;
};

/** The widget's route and import lines come from its registry, never from a rule restated here. */
const widgetFor = (entry) => chatRegistry.widgets.find((widget) => widget.name === entry.name);

/** The markdown document for one component-api entry. */
export function buildComponentMarkdown(entry, origin) {
  const isWidget = entry.kind === 'widget';
  const usage = isWidget
    ? `import { ${entry.exports.map((e) => e.component).join(', ')} } from '${entry.importPath}';`
    : entry.barrel === 'charts'
      ? `import { ${entry.name} } from '${PACKAGE_NAME}/charts'; // needs the optional recharts peer`
      : `import { ${entry.name} } from '${PACKAGE_NAME}';`;
  const rendering = entry.client
    ? `client component (declares 'use client')`
    : `server-renderable (no 'use client')`;
  const docsPath = `/components/${entry.slug}`;

  const lines = [
    `# ${entry.label}`,
    '',
    ...(entry.deprecated ? [`**Deprecated.** ${entry.deprecated}`, ''] : []),
    entry.description,
    '',
    `Generated from the ${PACKAGE_NAME} registry and prop JSDoc, version ${PACKAGE_VERSION}. ` +
      `The same data ships in the package's .d.ts and is served by the MCP endpoint at ${origin}/api/mcp.`,
    '',
    `- Category: ${entry.category}`,
    `- Import: \`${usage}\``,
  ];
  if (isWidget) {
    const widget = widgetFor(entry);
    for (const [subpath, what] of Object.entries(widget.subpaths)) {
      const peers = widget.peers[subpath];
      lines.push(
        `- Subpath \`${PACKAGE_NAME}${subpath.slice(1)}\`: ${what}` +
          (peers ? ` Optional peers: ${peers.join(', ')}.` : '')
      );
    }
    lines.push(`- Scaffold: \`npx ${PACKAGE_NAME} ${widget.command}\``);
    lines.push(`- Composes: ${widget.parts.join(', ')}`);
  } else {
    lines.push(`- Deep import: \`import { ${entry.name} } from '${entry.importPath}';\``);
  }
  lines.push(
    `- Rendering: ${rendering}`,
    ...(sizeOf(entry.name) !== undefined
      ? [`- Size: ${(sizeOf(entry.name) / 1000).toFixed(1)} kB gzipped with everything it imports, peer dependencies not counted`]
      : []),
    `- Live docs: ${origin}${docsPath}`,
    `- Schema: ${origin}/schema/components/${entry.slug}.json (JSON, validates against ${origin}/schema/component.schema.json)`
  );

  for (const exported of entry.exports) {
    lines.push('', `## ${exported.component} props`, '');
    if (exported.deprecated && exported.component !== entry.name) {
      lines.push(`**Deprecated.** ${exported.deprecated}`, '');
    }
    if (exported.props.length === 0) {
      lines.push('No own props; native attributes pass through.');
      continue;
    }
    lines.push(
      '| Prop | Type | Required | Default | Description |',
      '| --- | --- | --- | --- | --- |'
    );
    for (const prop of exported.props) {
      const description = prop.deprecated
        ? `${cell(prop.description)} Deprecated: ${cell(prop.deprecated)}`
        : cell(prop.description);
      lines.push(
        `| ${cell(prop.name)} | ${code(cell(prop.type))} | ${prop.required ? 'yes' : 'no'} | ` +
          `${prop.defaultValue != null ? code(cell(prop.defaultValue)) : ''} | ${description} |`
      );
    }
  }

  // The keys the keyboard contract story presses against this component.
  const keyboard = keyboardFor(entry.name);
  if (keyboard.length > 0) {
    lines.push(
      '',
      '## Keyboard',
      '',
      'Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.'
    );
    for (const pattern of keyboard) {
      const subject = pattern.part ? `The ${pattern.part} follows` : 'Follows';
      lines.push(
        '',
        `${subject} the WAI-ARIA ${pattern.label.toLowerCase()} pattern (${pattern.apg}).`,
        '',
        '| Key | What it does |',
        '| --- | --- |'
      );
      for (const row of pattern.rows) {
        const key = row.keys.length > 0 ? keyLabel(row.keys) : row.when;
        const mirrored = row.inline ? ' The opposite arrow in a right-to-left layout.' : '';
        lines.push(`| ${cell(key)} | ${cell(row.text + mirrored)} |`);
      }
    }
  }

  // Keys no pattern covers: the component's own, or the platform's.
  const keys = keysOf(entry.name);
  if (keys?.note) {
    if (keyboard.length === 0) lines.push('', '## Keyboard');
    lines.push(
      '',
      keys.by === 'platform'
        ? `${keys.note} Those keys belong to the platform, so no test of this library presses them.`
        : `${keys.note} ${keys.see ? `${keys.see}'s stories` : "The component's own stories"} test these keys.`
    );
  } else if (keys?.by === 'none') {
    lines.push('', '## Keyboard', '', 'Nothing here takes focus, so there are no keys. A test holds that.');
  }

  // The types the props reference, so the page is a closed contract like
  // the schema and the MCP response: every type named in a table above is
  // defined here, or named with the package that defines it.
  const types = Object.entries(entry.types ?? {});
  if (types.length > 0) {
    lines.push('', '## Types', '');
    for (const [name, type] of types) {
      lines.push(`### ${name}`, '');
      if (type.kind === 'component-props') {
        lines.push(
          name === `${type.component}Props`
            ? `The props of ${type.component}: \`${type.see}\`.`
            : `Declared by ${type.component}: \`${type.see}\`.`,
          '',
        );
        continue;
      }
      if (type.description) lines.push(type.description, '');
      lines.push('```ts', type.definition, '```', '');
    }
    lines.pop();
  }
  const external = Object.entries(entry.externalTypes ?? {});
  if (external.length > 0) {
    lines.push(
      '',
      `Types from other packages: ${external.map(([name, from]) => `\`${name}\` (${from})`).join(', ')}.`
    );
  }

  // The look-alikes, each with the condition that picks it: the same
  // sentences the component's page prints. They sit above the props, since
  // "is this the right component" comes before "how do I use it".
  const alternatives = alternativesFor(entry.name);
  if (alternatives.length > 0) {
    const firstSection = lines.findIndex((line) => line.startsWith('## '));
    lines.splice(
      firstSection === -1 ? lines.length : firstSection,
      0,
      '## Alternatives',
      '',
      ...alternatives.map(
        (alt) => `- Use [${alt.label}](${origin}/components/${alt.slug}.md) instead when ${alt.when}.`
      ),
      ''
    );
  }

  lines.push('');
  return lines.join('\n');
}

/**
 * Every generated file as { slug, dir, content }, in registry order, all
 * into outputDir: the chat widget's page sits under /components too.
 */
export function assembleComponentMdFiles() {
  const origin = siteUrl();
  return assembleComponentApi().map((entry) => ({
    slug: entry.slug,
    dir: outputDir,
    content: buildComponentMarkdown(entry, origin),
  }));
}

/** What this generator writes, for the freshness check (scripts/lib/fresh.mjs). */
export function surface() {
  const files = assembleComponentMdFiles();
  return {
    regenerate: 'node scripts/generate-component-md.mjs',
    files: files.map((file) => [join(file.dir, `${file.slug}.md`), file.content]),
    folders: [{ dir: outputDir, entries: new Set(files.filter((f) => f.dir === outputDir).map((f) => `${f.slug}.md`)) }],
  };
}

/** Write the generated files. The chain runner calls this; run alone, the script does. */
export async function main() {
  mkdirSync(outputDir, { recursive: true });
  const files = assembleComponentMdFiles();

  let written = 0;
  for (const file of files) {
    const dest = join(file.dir, `${file.slug}.md`);
    const existing = existsSync(dest) ? readFileSync(dest, 'utf8') : null;
    if (existing !== file.content) {
      writeFileSync(dest, file.content);
      written++;
    }
  }

  // A component leaving the registry takes its markdown page with it. Only
  // the components folder is pruned: the site root holds other files.
  const wanted = new Set(files.filter((f) => f.dir === outputDir).map((file) => `${file.slug}.md`));
  let pruned = 0;
  for (const name of readdirSync(outputDir)) {
    if (!wanted.has(name)) {
      rmSync(join(outputDir, name));
      pruned++;
    }
  }

  console.log(
    written + pruned > 0
      ? `✓ Component markdown regenerated — ${files.length} files (${written} written, ${pruned} pruned).`
      : `✓ Component markdown up to date — ${files.length} files.`
  );
}

if (isEntryScript(import.meta.url)) await main();
