#!/usr/bin/env node
/**
 * generate-agent-skill.mjs
 *
 * Builds the consumer agent skills: the folders a consumer of the package
 * drops into their own .claude/skills/ so their coding agent knows the
 * library, can restyle existing screens onto it, and can audit styles
 * against its tokens, and can write a shader scene for ShaderScene. Served from website/public/skill/<name>/ beside a
 * manifest.json that lists every skill and its files (the blueprints
 * precedent: generated, tracked, drift-guarded), advertised in llms.txt
 * and on the get-started page.
 *
 * Which skills exist is AGENT_SKILLS in scripts/brand.mjs (the folder
 * names are brand facts). Which files each one holds is decided here, by
 * the builder bound to the row's role, and published through the
 * manifest: the init bin and the website both read the list from there,
 * so nothing restates it. A row with no builder, or a builder with no
 * row, fails generation.
 *
 * These are for people using the package, not for this repo (whose own
 * skills live in .claude/skills/ and publish through /skills), which is
 * why they are served under /skill/, singular. The style-audit skill is a
 * consumer rewrite of the repo's token-audit skill, maintained separately
 * on purpose: the repo skill leans on validators and the ds-allow grammar
 * a consumer does not have. The library skill carries the two references
 * the other skills read, the component catalogue and references/tokens.md
 * (every semantic token with the value it resolves to per theme and
 * breakpoint). Every fact
 * derives from an existing source of truth: the component registry and
 * prop JSDoc via assembleComponentApi(), the token registry, the token
 * CSS (resolved values, through token-values.mjs), the root agent-ready.md
 * (the agent-ready skill is that file up to its "In this repository"
 * section, so the rules a consumer gets are the rules this repo keeps), the generated preset
 * stylesheets, the package manifest, and the site origin. The
 * instructional prose is hand-written here, but every token and component
 * it names passes through token() or component(), which throw on a name
 * the registries do not hold, so a rename cannot leave a skill teaching a
 * name that no longer exists. Props are deliberately not restated: the
 * catalogue points at the shipped .d.ts, the per-component .md pages and
 * the MCP endpoint instead, so a truncated copy can never shadow the real
 * contract.
 *
 * It also writes the agent starter, website/public/<AGENT_STARTER_FILE>:
 * the library skill cut to one short file a consumer saves at their
 * project root or pastes into any agent, for the agent that has nothing
 * installed, plus website/src/data/agent-starter.generated.ts, the same
 * text as a module for the get-started page's copy frame. Same lookups,
 * same version stamp, held by the same validator. The starter is written
 * to the agent, never to the person (the page around it tells them how to
 * save it), and carries the install and its peers (read from the shipped
 * manifest), the chat command (from the chat registry), the setup and the
 * rules generic React habits break. Keep it short but complete for setup:
 * it points at the references, the MCP endpoint and `init` rather than
 * restating them, so it never becomes a second copy of the skill.
 *
 * Deterministic (version-stamped with PACKAGE_VERSION, no timestamps) and
 * byte-compared by validate-generated-files.mjs through the `surface()`
 * this file exports. A file the builders stop
 * emitting is pruned on the next run. Runs via the validate-registry
 * chain and the website's predev/prebuild; never edit the output by hand.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  rmdirSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { chatRegistry, registry, repoRoot } from './component-docgen.mjs';
import { assembleComponentApi } from './generate-component-api.mjs';
import { isEntryScript } from './lib/report.mjs';
import { parsePasses } from './lib/shader-sources.mjs';
import { siteUrl } from './generate-component-md.mjs';
import { CATEGORY_PREFIXES } from './generate-token-registry.mjs';
import {
  PACKAGE_NAME,
  PACKAGE_VERSION,
  distManifest,
  sourceExports,
} from './package-manifest.mjs';
import {
  AGENT_SKILLS,
  AGENT_STARTER_FILE,
  AUTHOR_NAME,
  AUTHOR_URL,
  BIN_NAME,
  MCP_SERVER_NAME,
} from './brand.mjs';
import { resolveTokenValues } from './token-values.mjs';

/** The folder every skill folder and the manifest are written into. */
export const skillRoot = join(repoRoot, 'website', 'public', 'skill');
/** The manifest's path under skillRoot. */
export const MANIFEST_FILE = 'manifest.json';
/** Where the agent starter is written: the site root, beside llms.txt's siblings. */
export const starterPath = join(repoRoot, 'website', 'public', AGENT_STARTER_FILE);
/** The same text as a module, so the get-started page renders it without a fetch. */
export const starterModulePath = join(repoRoot, 'website', 'src', 'data', 'agent-starter.generated.ts');

/** The TypeScript module that carries the starter's text to the website. */
export function buildStarterModule(starter = assembleAgentStarter()) {
  return `// AUTO-GENERATED by scripts/generate-agent-skill.mjs — do not edit by hand.
// The agent starter's text, the same bytes as public/${AGENT_STARTER_FILE}.

export const AGENT_STARTER = ${JSON.stringify(starter)};
`;
}

const tokenRegistry = JSON.parse(
  readFileSync(join(repoRoot, 'src', 'tokens', 'registry.json'), 'utf8')
);
const tokenNames = new Set(Object.values(tokenRegistry.categories).flat());
const componentNames = new Set(registry.components.map((entry) => entry.name));

/** A semantic token name, checked against the registry. */
function token(name) {
  if (!tokenNames.has(name)) {
    throw new Error(
      `generate-agent-skill.mjs names ${name}, which is not in src/tokens/registry.json. ` +
        `Update the skill prose to the token's current name.`
    );
  }
  return `\`${name}\``;
}

/** A component name, checked against the registry. */
function component(name) {
  if (!componentNames.has(name)) {
    throw new Error(
      `generate-agent-skill.mjs names the component ${name}, which is not in ` +
        `src/components/registry.json. Update the skill prose to its current name.`
    );
  }
  return `\`${name}\``;
}

/** A category's prefixes as wildcard patterns: `--gap-*`, `--padding-*`. */
function prefixes(category) {
  const row = CATEGORY_PREFIXES.find(([id]) => id === category);
  if (!row) throw new Error(`generate-agent-skill.mjs: no token category "${category}"`);
  return row[1].map((prefix) => `\`${prefix}*\``).join(', ');
}

const skillName = (role) => {
  const row = AGENT_SKILLS.find((skill) => skill.role === role);
  if (!row) throw new Error(`generate-agent-skill.mjs: AGENT_SKILLS has no "${role}" row`);
  return row.name;
};

/** The shipped preset ids, from the generated stylesheets (one per preset). */
function presetIds() {
  return readdirSync(join(repoRoot, 'src', 'tokens', 'presets'))
    .filter((name) => name.endsWith('.css') && name !== 'presets.css')
    .map((name) => name.replace(/\.css$/, ''))
    .sort();
}

/** Each preset's display name by id, from the generated token values, so a
    reader told "use Signal" finds the id it ships under. */
function presetLabels() {
  const { themes } = JSON.parse(readFileSync(join(repoRoot, 'src', 'tokens', 'values.json'), 'utf8'));
  return Object.fromEntries(Object.entries(themes).map(([id, theme]) => [id, theme.label]));
}

/** Each theme's tier by id (`core` or `example`), from the generated token values. */
function presetTiers() {
  const { themes } = JSON.parse(readFileSync(join(repoRoot, 'src', 'tokens', 'values.json'), 'utf8'));
  return Object.fromEntries(Object.entries(themes).map(([id, theme]) => [id, theme.tier]));
}

/** The shipped themes a consumer picks from, each with its shown name and
    the id it ships under, in name order: every preset whose shown name has
    a stylesheet of its own (the base theme has none). */
function shippedThemes() {
  const files = new Set(presetIds());
  return Object.entries(presetLabels())
    .filter(([, label]) => files.has(label.toLowerCase()))
    .map(([id, label]) => ({ id, label, tier: presetTiers()[id] }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** The base theme's shown name: the first theme in the generated values,
    the look the token files carry with no preset. */
function baseThemeLabel() {
  return Object.values(presetLabels())[0];
}

/**
 * The peers `init app --ai` needs, read from the init bin, which prints the
 * same set: recharts is only the plain chat's scripted demo's.
 */
function chatPeerNames() {
  const list = /const CHAT_PEERS = \[([\s\S]*?)\];/.exec(readFileSync(join(repoRoot, 'src', 'cli', 'init.mjs'), 'utf8'));
  if (!list) throw new Error('generate-agent-skill.mjs: CHAT_PEERS is not where src/cli/init.mjs declares it.');
  return [...list[1].matchAll(/'([^']+)'/g)].map((match) => match[1]).filter((name) => name !== 'recharts');
}

/**
 * The four choices that make a first build look like a product rather
 * than a component demo, shared by the agent starter and the library
 * skill so the two never say it differently. Learnt from consumer apps
 * built in one shot from the starter: the ones that came out well picked
 * a theme, started from a shell, kept to a handful of screens and wrote
 * their own layout CSS; the one that did none of these came out flat.
 */
function designChoices(origin) {
  // Each theme with the id it ships under, since most ids are not the name.
  // Core themes first; the rest are examples, marked once as a group.
  const named = ({ id, label }) => `${label} (\`${id}\`)`;
  const andList = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0]);
  const core = shippedThemes().filter((t) => t.tier === 'core').map(named);
  const examples = shippedThemes().filter((t) => t.tier !== 'core').map(named);
  const themeList = examples.length
    ? `${andList(core)}; and, contrast not guaranteed, ${andList(examples)}`
    : andList(core);
  const renamed = shippedThemes().find(({ id, label }) => label.toLowerCase() !== id);
  const alias = renamed
    ? ` A theme also answers to its name in lower case (${renamed.label} applies as \`${renamed.id}\` or \`${renamed.label.toLowerCase()}\`), as an attribute and as a stylesheet.`
    : '';
  return `A screen that only follows the rules reads as a component demo. These four choices make it read as a product, and they come before the first page:

1. **Pick a shipped theme.** The base theme, ${baseThemeLabel()}, is a neutral starting point, not a look; it needs no stylesheet and no \`data-brand\`. Choose the shipped theme that fits the product, each given here with its id: ${themeList}.${alias} Import its stylesheet once, \`${PACKAGE_NAME}/tokens/presets/<id>.css\` after \`tokens.css\`, and set \`data-brand="<id>"\` on \`<html>\`. Compare them in the playground at ${origin}/playground.
2. **Start from a shell.** Every app screen sits inside the one shell the project has: \`AppFrame\` when \`init app --ai\` wrote it, the \`AppShell\` the app shell and dashboard blocks write when it did not, or a shell of your own on ${component('AppSidebar')} or ${component('AppLayout')}. The top bar carries search, the account and the app-wide actions; the page column carries only that page. Never stack the app's controls at the top of the content.
3. **Build a few screens, fully.** The first cut is three to five screens, each worked through: real states, real tables, totals that add up from the records beneath them. Leave the rest of the product out of the nav until it is built. A page that is a title and two numbers reads as unfinished, and a whole sitemap of them reads as a wireframe.
4. **Lay out the page in CSS of your own.** ${component('Stack')} and ${component('Grid')} handle simple flow. A product screen needs more: a side rail, columns of different widths, a bar docked to the bottom, a sticky header. Write those in a CSS module beside the page, with a token for every value. The rule against restyling covers the library's components, never your page's layout.`;
}

/** Inline code in markdown. */
const c = (text) => `\`${text}\``;

/**
 * One line per skill, keyed by role: what it is for, as a fragment ending
 * in a full stop. Published through the manifest, and from there into
 * llms.txt, the get-started page and the MCP setup text.
 */
const SUMMARIES = {
  library:
    'Install, theming and dark mode rules, the component catalogue and the token reference.',
  'apply-theme': 'Restyles existing screens onto the tokens and components.',
  'style-audit': "Audits a project's styles for hardcoded values that should be tokens.",
  'shader-scene': 'Writes a WebGL shader scene of your own for the Shader scene component.',
  'agent-ready': 'The rules for an app a person, its assistant and an outside agent can all use, with a check to run.',
};

/** One markdown table cell: pipes escaped. */
const cell = (value) => String(value).replace(/\|/g, '\\|');

/**
 * references/tokens.md: every semantic token with its category and what
 * it resolves to. A category whose tokens resolve identically in both
 * themes gets one Value column; the theme-split ones get Light and Dark.
 * Any @media block that changes a token in the category adds a column
 * named for its condition.
 */
function buildTokensMd(origin) {
  const values = resolveTokenValues(tokenNames);
  const show = ({ value, primitive }) =>
    primitive ? `\`${cell(value)}\` (\`${primitive}\`)` : `\`${cell(value)}\``;

  const themed = [];
  const sections = CATEGORY_PREFIXES.map(([category]) => {
    const names = tokenRegistry.categories[category];
    const split = names.some((name) => {
      const entry = values.get(name);
      return entry.light.value !== entry.dark.value;
    });
    if (split) themed.push(category);
    const preludes = [
      ...new Set(names.flatMap((name) => Object.keys(values.get(name).media))),
    ];
    const condition = (prelude) => prelude.replace(/^@media\s*\(\s*|\s*\)$/g, '');
    const columns = [
      'Token',
      ...(split ? ['Light', 'Dark'] : ['Value']),
      ...preludes.map((prelude) => `At ${condition(prelude)}`),
    ];
    const rows = names.map((name) => {
      const entry = values.get(name);
      const cells = [
        `\`${name}\``,
        ...(split ? [show(entry.light), show(entry.dark)] : [show(entry.light)]),
        ...preludes.map((prelude) => (entry.media[prelude] ? show(entry.media[prelude]) : '')),
      ];
      return `| ${cells.join(' | ')} |`;
    });
    return [
      `## ${category[0].toUpperCase()}${category.slice(1)} (${names.length})`,
      '',
      `Prefix: ${prefixes(category)}.`,
      '',
      `| ${columns.join(' | ')} |`,
      `| ${columns.map(() => '---').join(' | ')} |`,
      ...rows,
    ].join('\n');
  });

  return `# ${PACKAGE_NAME} token reference

Generated from the token registry and the token stylesheets at version ${PACKAGE_VERSION}. One row per semantic token, grouped by category, with the value it resolves to in the base theme. A name in brackets is the primitive the token points at.

How to read it:

- These are the base theme's values. A project that overrides tokens (a \`theme.css\` from the playground, a \`data-brand\` preset, its own overrides) changes what a token resolves to. The token names stay the same, so match on the role first and treat these values as the default.
- The ${themed.join(' and ')} categories differ between light and dark, so they list both. Every other category holds one value in both themes.
- A column headed "At" gives the value inside that media condition, where it differs.
- Use the semantic token in your code, never the primitive. Override a primitive to re-theme.

The live reference with swatches is at ${origin}/foundations, and the MCP endpoint's \`list_tokens\` tool serves the names.

${sections.join('\n\n')}
`;
}

/** The files of every skill as { skill, path, content }; paths are relative to the skill's folder, forward-slashed. */
export function assembleAgentSkill() {
  const origin = siteUrl();
  // Components only: the chat widget rides the same API data but is its own
  // kind, with its own section below.
  const api = assembleComponentApi().filter((entry) => entry.kind === 'component');
  const widget = chatRegistry.widgets[0];
  const categories = registry.categories;
  const countFor = (id) => api.filter((entry) => entry.category === id).length;
  const tokenCount = tokenNames.size;
  const librarySkill = skillName('library');
  const applySkill = skillName('apply-theme');
  const auditSkill = skillName('style-audit');
  const tokensRef = `the \`${librarySkill}\` skill's \`references/tokens.md\``;
  const componentsRef = `the \`${librarySkill}\` skill's \`references/components.md\``;
  const refUrl = (file) => `${origin}/skill/${librarySkill}/references/${file}`;
  const siblingNote = `Both files install beside this skill with \`npx ${BIN_NAME} init\`. If they are missing, run that command, or read them at ${refUrl('tokens.md')} and ${refUrl('components.md')}.`;
  const tokensNote = `That file installs beside this skill with \`npx ${BIN_NAME} init\`. If it is missing, run that command, or read it at ${refUrl('tokens.md')}.`;

  const categoryLines = categories.map(
    (category) =>
      `- ${category.label} (${countFor(category.id)}): ${category.description}`
  );

  const skillMd = `---
name: ${librarySkill}
description: Build React UI with ${PACKAGE_NAME}. Use when installing the package, composing its components, theming with its design tokens, or reading a component's exact prop contract.
---

# Using ${PACKAGE_NAME}

Generated from the library's registries at version ${PACKAGE_VERSION}, alongside every deploy of ${origin}. The library is ${api.length} React components across ${categories.length} categories, themed by ${tokenCount} semantic design tokens, published to npm. Designed and built by ${AUTHOR_NAME} (${AUTHOR_URL}), MIT licensed.

## Install

\`\`\`bash
npm install ${PACKAGE_NAME}
\`\`\`

Import the token stylesheet once, then components from the barrel or by deep subpath:

\`\`\`tsx
import '${PACKAGE_NAME}/tokens/tokens.css';
import '${PACKAGE_NAME}/tokens/base.css'; // the reset and page the components are tuned against
import { Button } from '${PACKAGE_NAME}';
import { Input } from '${PACKAGE_NAME}/components/Input/Input';
\`\`\`

In a Next.js app router project, \`npx ${PACKAGE_NAME} init app\` scaffolds the root wrapper (\`LinkProvider\` with Next's \`Link\`), the colour-mode script and the base theme's font, and writes the root layout that uses them in place of create-next-app's own (a layout someone has changed is left alone, and the one to use is printed); then \`npx ${PACKAGE_NAME} init block dashboard\` adds a first page, and \`npx ${PACKAGE_NAME} init mcp\` connects the MCP endpoint for the project. Start a new screen from a block (\`npx ${PACKAGE_NAME} init block\` lists them) rather than from a blank file.

The package is ESM-only, resolved via exports subpaths: use a bundler that handles CSS and font imports from node_modules (Vite, Next.js, webpack) and set TypeScript's \`moduleResolution\` to \`"bundler"\` (or \`"nodenext"\`). Components are provider-free with one exception: wrap the tree in \`ToastProvider\` if (and only if) the toast queue is used via \`useToast\`, which throws without one; \`useOptionalToast\`, from the same module, returns null instead, for a component that may render outside the provider. One more is optional: in a routed app, \`LinkProvider\` from \`${PACKAGE_NAME}/behaviors/LinkProvider\` hands every client-rendered component your router's link, so its links navigate without a reload (in Next.js, mount it from a \`'use client'\` file, since the root layout is a Server Component); a component rendered on the server takes \`linkComponent\` on the instance instead. Another is optional too: \`LocaleProvider\` from \`${PACKAGE_NAME}/behaviors/LocaleProvider\` sets the locale every client-rendered component writes numbers, dates and calendars in (without it, \`en-US\`, never the browser's), and a component rendered on the server takes \`locale\` on the instance instead. The locale formats; it never translates, because every word a component writes is a prop of its own. Key bindings go through \`useShortcut\` from \`${PACKAGE_NAME}/behaviors/shortcuts\`, the listener the components use, never a document keydown listener. For a right-to-left language set \`dir="rtl"\` on \`<html>\` and every component mirrors itself; use \`start\`/\`end\` rather than \`left\`/\`right\` where a prop offers both.

## Before the first screen

${designChoices(origin)}

## Dark mode

Set \`data-theme="dark"\` on the root element. Every semantic colour token has a light and a dark value; components never query \`prefers-color-scheme\` themselves.

The token stylesheet defines custom properties and styles no element, so paint the page yourself or a dark theme renders dark components on a white page: set \`background: var(--color-bg-page-primary)\`, \`color: var(--color-text-primary)\` and \`font-family: var(--font-family-primary)\` on \`body\`. \`${PACKAGE_NAME}/tokens/base.css\`, imported after the tokens, does that for you, so an app that imports it (as \`init app\` sets up) paints nothing itself.

## Theming

Components read semantic tokens (\`--color-*\`, \`--radius-*\`, \`--font-*\`, \`--motion-*\`, ...), and every semantic colour token references a \`--primitive-*\` value. Re-theme by overriding primitives: one override cascades through both themes at once. A shipped theme (\`data-brand\`) is a starting point, never a locked set: the token and theme stylesheets sit in cascade layers (\`rift.tokens\`, then \`rift.preset\`), so a plain \`:root\` rule of your own outranks them whatever its selector, and overriding one token (the face, say) keeps the rest of the theme in light and dark alike. Never hardcode a colour beside the components; override the token it should come from. references/tokens.md lists every semantic token with the value it resolves to in light and dark; the live reference is at ${origin}/foundations, and the MCP endpoint's \`list_tokens\` tool serves the registry. Never write a token name from memory: look it up there, or read the names from \`tokenRegistry\` in \`${PACKAGE_NAME}/tokens/registry\`, since a misspelt \`var()\` resolves to nothing and fails silently. For the resolved values of every theme in code, read \`${PACKAGE_NAME}/tokens/values\`; the same values are served as DTCG files under \`${origin}/schema/tokens/\`.

## Charts

Components that import recharts ship from \`${PACKAGE_NAME}/charts\` and need the optional recharts peer dependency. Everything in the main barrel needs no optional peer: its two runtime dependencies, TanStack Table and TanStack Virtual under DataTable, install with the package.

## Fonts

The primary typeface is not bundled: set \`--font-family-primary\` to your own (the system is designed around Nunito Sans). A plain \`:root\` rule also replaces a shipped theme's face; to give the base theme a face that the shipped themes still replace with their own, declare it inside \`@layer rift.tokens { :root { … } }\`. The Material Symbols icon font ships inside the package, and any component import loads it.

## The chat widget

${widget.description} It is the package's one widget, separate from the components: \`${widget.name}\`, \`ChatProvider\` and \`ChatLauncher\` over a \`useChat\` engine, with the server half as web-standard request handlers. Scaffold it into a Next.js app router project with one command, which writes the three routes, the mount and an env example and never overwrites a file. The routes work with Anthropic's Claude on your own key; other providers are not supported yet.

\`\`\`bash
npx ${BIN_NAME} ${widget.command}
\`\`\`

For a chat that acts in an app with records, start from the next section instead. Add \`--actions\` to wire one by hand, a chat that proposes changes the reader confirms: the same files with a propose-and-confirm example in place of the plain route and mount, the actions defined once for the page and the route, the tool that proposes them on an ActionCard, the card that confirms them and the record each reply opens with. The route still writes nothing.

Its subpaths, each with the optional peers it needs:

${Object.entries(widget.subpaths)
  .map(([subpath, what]) => {
    const peers = widget.peers[subpath];
    return `- \`${PACKAGE_NAME}${subpath.slice(1)}\`: ${what}${peers ? ` Peers: ${peers.join(', ')}.` : ''}`;
  })
  .join('\n')}

Every prop is documented at ${origin}/components/${widget.slug} (the contract as markdown at ${origin}/components/${widget.slug}.md, and through the MCP \`get_component\` tool by the name \`${widget.name}\`); how to add it, the protocol and the server options are at ${origin}/docs/agents. A scripted transport (\`scriptChat()\`, and the ready-made story in \`${PACKAGE_NAME}/chat/demo\`) runs the widget with no model, route or key, for previews and tests.

## An app with an assistant

When the app has records and things to do to them, declare them once and wire nothing. In a Next.js app router project:

\`\`\`bash
npx ${BIN_NAME} init app --ai        # a working app: chat, MCP, permissions, activity log, pages
npm install ${chatPeerNames().join(' ')}
npx ${BIN_NAME} init feature orders  # one feature, in all of them
\`\`\`

It is a whole app with a frame of its own (\`AppFrame\`), so it takes the place of plain \`init app\` and of a block's \`AppShell\`: use one or the other. Its Products feature is a sample to copy, then take out.

A feature is one file, \`features/<name>.ts\`: \`defineEntity\` (its words, its fields), then \`defineFeature\` with \`records\` and \`actions\` (\`${PACKAGE_NAME}/app\`). \`defineApp\` in \`features/index.ts\` lists the features and, in \`pages\`, every page that is not a feature's own; a kind of record with a place of its own says where in \`defineEntity\`'s \`page\`. A page left out is one the assistant cannot open, so a new route gets a row. From that alone each action has a permission (starting on Ask first when its \`impact\` is \`high\` or not given, on Always allow when it is less: Ask first shows each change to confirm, Always allow makes it at once), the chat finds the records, proposes the actions, opens any page or record and sets any control on screen (the shell's and the tables' register themselves under \`AppControlsProvider\`; one you draw registers with \`useAppControl\`), an outside agent does the same over MCP, the cards show what moves from → to, and every change and undo is in the log. To change what the app can do, edit the feature: never add a chat tool, a permission row, a card or a log line by hand.

- An action is \`records.action({ id, label, description, done, icon, impact, params, skip, apply })\`. \`impact\` (\`none\`, \`low\`, \`medium\` or \`high\`) is the most harm it can do: \`high\`, or none given, starts on Ask first, the rest on Always allow, and one that cannot be undone must be \`high\`. \`create\` makes a record instead, \`find\` picks the records when none are named, \`also\` (with \`reads\`) changes other kinds in the same change, \`uses\` names an action whose work it also does, and \`undo: { irreversible: 'why' }\` is for one that cannot be taken back. Write \`description\` for a model choosing between actions.
- Permissions are per connection: the app's own assistant (named by \`defineApp\`'s \`assistant\`) and each connected agent has its own, and a new one starts from each action's \`impact\`.
- A page reads records with \`useAppRecords(kind)\` and runs an action with \`<AppActionButton action records label />\`, both from \`${PACKAGE_NAME}/app/client\`. Never write to the data from a page another way, or the change has no undo and no line in the log.
- \`server/app.ts\` is the one place that joins the app to a real one: \`person\` (the session), \`data\` (\`read\` and \`write\`), \`store\`, and \`handlers\` for an action your own code must make. Never trust a person, a permission or a confirmation from the request body.

The rules such an app keeps, and how to check them, are the \`${skillName('agent-ready')}\` skill. Read it before adding a page, a control or an action.

All of it is optional: the components, the chat widget over your own transport, and \`createChatHandler\` with your own tools each work without it. ${origin}/docs/agents has the guide.

## Timings in JavaScript

Timer-driven timings (hover delays, toast auto-dismiss, the streaming reveal's pacing) are exported as constants from \`${PACKAGE_NAME}/tokens/motion\`. Import the constant rather than writing a literal millisecond value.

## Money, durations and dates

Money is a decimal string, never a float. Parse, add and write it with \`${PACKAGE_NAME}/format\` (\`parseDecimal\`, \`addDecimal\`, \`formatMoney\`), which also writes durations and relative dates (\`formatDuration\`, \`formatRelative\`) and imports no React.

## Breakpoints

The widths the library's layouts switch at are exported from \`${PACKAGE_NAME}/tokens/breakpoints\`, each the last width of the narrower side. In JavaScript, build a query with \`mediaBelow(BREAKPOINT_MOBILE_PX)\` or \`mediaAbove(...)\` rather than writing the string. In CSS, a media query cannot read a variable, so write the number from that module, and match the library's steps where your layout meets its components.

## The catalog

references/components.md lists every component with its import line and description. The categories:

${categoryLines.join('\n')}

## Exact prop contracts

Do not guess props. These sources carry the same contract, generated from the JSDoc that ships in the package. The markdown, the schema and the MCP tool also carry the keys each component is tested against, and the markdown and schema its gzipped size:

- The \`.d.ts\` files in \`node_modules/${PACKAGE_NAME}\` once installed.
- \`${origin}/components/<slug>.md\`: one markdown contract per component, next to its live docs page.
- \`${origin}/schema/components/<slug>.json\`: the same contract as JSON, indexed at \`${origin}/schema/components.json\`.
- The MCP endpoint at \`${origin}/api/mcp\`: the \`get_component\` tool returns the full contract for one component.

## Related skills

The other skills \`npx ${BIN_NAME} init\` installs beside this one read this skill's references:

${AGENT_SKILLS.filter((skill) => skill.role !== 'library').map((skill) => `- \`${skill.name}\`: ${SUMMARIES[skill.role]}`).join('\n')}
`;

  const catalogSections = categories.map((category) => {
    const entries = api
      .filter((entry) => entry.category === category.id)
      .map((entry) => {
        const importLine =
          entry.barrel === 'charts'
            ? `\`import { ${entry.name} } from '${PACKAGE_NAME}/charts';\` (needs the optional recharts peer)`
            : `\`import { ${entry.name} } from '${PACKAGE_NAME}';\``;
        const rendering = entry.client
          ? `client component (declares 'use client')`
          : `server-renderable (no 'use client')`;
        // A deprecated component still ships, so it stays listed, but marked:
        // the guidance is the component's own @deprecated tag, read through
        // the generated API rather than restated here.
        return [
          `### ${entry.label}${entry.deprecated ? ' (deprecated)' : ''}`,
          '',
          entry.description,
          '',
          ...(entry.deprecated ? [`- Deprecated: not for new code. ${entry.deprecated}`] : []),
          `- Import: ${importLine}`,
          `- Rendering: ${rendering}`,
          `- Contract: ${origin}/components/${entry.slug}.md`,
        ].join('\n');
      });
    return `## ${category.label} (${entries.length})\n\n${category.description}\n\n${entries.join('\n\n')}`;
  });

  const componentsMd = `# ${PACKAGE_NAME} component catalog

Generated from the component registry at version ${PACKAGE_VERSION}. One entry per public component; each Contract link is the component's full prop table as markdown. A component marked deprecated still works in existing code; its Deprecated line names what to use instead.

${catalogSections.join('\n\n')}
`;

  // --- The apply-theme skill ---------------------------------------------

  const typeStyles = tokenRegistry.categories.typography
    .map((name) => name.match(/^--font-(.+)-size$/)?.[1])
    .filter((style) => style && tokenNames.has(`--font-${style}-weight`));
  const presets = presetIds();
  const labels = presetLabels();

  const applyMd = [
    '---',
    `name: ${applySkill}`,
    `description: Restyle existing screens onto the ${PACKAGE_NAME} design tokens and components. Use when asked to apply a theme, adopt the design system in an existing app, move hand-written styles onto tokens, or make a screen match THEME.md.`,
    '---',
    '',
    `# Applying a ${PACKAGE_NAME} theme`,
    '',
    `Generated from the library's registries at version ${PACKAGE_VERSION}. You take screens that already exist and move them onto the library's components and semantic tokens, so one theme styles all of them. Token names and values are in ${tokensRef}; the component catalogue is ${componentsRef}. ${siblingNote}`,
    '',
    '## Before you change anything',
    '',
    `1. Check the wiring. The package is installed and ${c(`${PACKAGE_NAME}/tokens/tokens.css`)} is imported once at the root of the app. If either is missing, follow the Install section of the ${c(librarySkill)} skill first.`,
    `2. Find the theme. The playground at ${origin}/playground exports a theme as an ${c('AGENTS.md')} with a theme section (its stylesheet saved as ${c('theme.css')}), or as a ${c('THEME.md')} beside a ${c('theme.css')}. If the project has either, read the theme: it describes the look in words, and where it disagrees with a default in this skill, it wins. If the root element carries a ${c('data-brand')} attribute, the project uses a shipped preset. With neither, the project is on the base theme.`,
    '3. Agree the scope with the user: one screen, one folder or the whole app. Work one screen at a time and keep each one working before you start the next.',
    '',
    '## Order of work',
    '',
    `1. Wire the theme. ${c('theme.css')}, when there is one, is imported after ${c('tokens.css')}. A shipped preset needs ${c(`${PACKAGE_NAME}/tokens/presets/presets.css`)} imported once and ${c('data-brand')} on the root element set to one of these ids (each theme's display name in brackets, where it differs; that name in lowercase works as well, as an attribute and as its own stylesheet): ${presets
      .map((id) => (labels[id] && labels[id].toLowerCase() !== id ? `${c(id)} (${labels[id]})` : c(id)))
      .join(', ')}. The same list, with each name, is ${c('SHIPPED_THEMES')} in ${c(`${PACKAGE_NAME}/tokens/values`)}. To change one part of a preset, override that token in the project's own CSS: it outranks the preset in both modes. Dark mode is ${c('data-theme="dark"')} on the root element.`,
    `2. Swap components first. Where the screen hand-builds a control the library ships (a button, an input, a dialog, a table), replace it with the library component. Find it in the catalogue, then read its prop contract before you write the JSX: do not guess props. Once a component is in place, do not restyle it from outside to recover the old look. If it looks wrong, the theme is wrong, and the fix is a token.`,
    '3. Then move what is left onto tokens. Every remaining raw colour, radius, spacing value, shadow, font value and timing becomes a semantic token, chosen by the rules below.',
    `4. Remove the duplicate dark styles. Each colour token already holds a light and a dark value, so a ${c('prefers-color-scheme')} branch or a second set of dark colours for a tokenised value is dead weight. Delete it.`,
    '5. Check the result in light and dark, then write the report.',
    '',
    '## Choosing a token',
    '',
    'Choose by role, never by the nearest value. A grey that is body text and the same grey used as a border are two different tokens, and they will part ways the first time the theme changes.',
    '',
    `- Text: ${token('--color-text-primary')} for body and headings, ${token('--color-text-secondary')} and ${token('--color-text-tertiary')} for supporting text. Icons take ${token('--color-icon-primary')} or ${token('--color-icon-secondary')}.`,
    `- Page and surfaces: the page is ${token('--color-bg-page-primary')}. A card, panel or sheet on it is ${token('--color-bg-container-primary')}, stepping to ${token('--color-bg-container-secondary')} and ${token('--color-bg-container-tertiary')} for surfaces nested inside. A surface border is ${token('--color-bg-container-border')}.`,
    `- Form fields: the ${c('--color-input-*')} family (${token('--color-input-bg-primary')}, ${token('--color-input-border-primary')}, ${token('--color-input-text-placeholder')} and the rest). Better still, use the library's ${component('Input')}.`,
    `- Status: success, warning, error, info and neutral states use the ${c('--color-status-*')} family, each with a bg, border, icon and text token (${token('--color-status-error-bg')}, ${token('--color-status-positive-bg')}). A status's text token is for text on that status's own fill; error text written straight on the page or a card, such as a field's message, takes ${token('--color-text-error')}. Never a hand-picked red or green.`,
    `- The action colour, ${token('--color-action-primary-bg')}, means "this is the main action or the current selection". Use it for a primary button, a focus ring, an active input border, a checked control and the selected item of a set. Never as decoration: an accent stripe or a coloured heading in the action colour teaches the user that it is not a signal.`,
    `- Shape: ${prefixes('radius')}. Shape belongs to the element type, not the instance: every button takes ${token('--radius-pill')} and every input takes ${token('--radius-300')}. Do not pick a radius per screen.`,
    `- Spacing: ${prefixes('spacing')}. Take the step that matches the old value. If the old value falls between two steps, take the nearer one and say so in the report.`,
    `- Depth: the only shadows are ${token('--shadow-floating')} for floating surfaces, ${token('--shadow-modal')} for modals and ${token('--shadow-shell')} for an app shell's raised edge. Everything else separates from the page through the container colours, so remove other shadows instead of mapping them.`,
    `- Type: each text style is a bundle of tokens, ${c('--font-<style>-family')}, ${c('-size')}, ${c('-weight')}, ${c('-line-height')} and ${c('-letter-spacing')}. The styles are ${typeStyles.map(c).join(', ')}. Apply a whole bundle. Do not mix one style's size with another's weight.`,
    `- Icons: set ${c('--icon-size')} on the icon to a step from ${prefixes('icons')}. Never set ${c('font-size')} on an icon.`,
    `- Control heights: ${prefixes('controls')}, the height every row control (field, button, picker, segmented control) takes at the default and compact sizes, border included. A control of your own that sits in a row takes the same token, so the row lines up.`,
    `- Motion: ${prefixes('motion')} for durations and easings in CSS. A timing that lives in a JavaScript timer comes from ${c(`${PACKAGE_NAME}/tokens/motion`)}.`,
    `- Stacking: ${prefixes('stacking')}. A surface that rises over the page (a menu, a dialog, a toast) takes the layer for its role instead of a picked z-index. Order inside one component (a label over a pill) can stay a small number under 10.`,
    '',
    'In Tailwind, point the theme at the tokens (a colour named for its role whose value is the token\'s `var()`), then use those names. An arbitrary value such as `bg-[#1a1a1a]` is a hardcoded value with extra steps. In CSS-in-JS and inline styles, write the same `var()` reference a stylesheet would.',
    '',
    '## When nothing fits',
    '',
    '- No token matches the role: keep the raw value, leave the code working, and list it in the report. Do not invent a token name, and do not borrow a token from another role because its value is close.',
    `- The user wants the old colour kept: that is a theme decision, not a per-screen one. Override the primitive or the token once, in the project's theme file, so every screen follows.`,
    '- A screen needs a component the library does not ship: build it from tokens alone, and say so in the report.',
    '',
    '## Report',
    '',
    'End with a short report in plain language:',
    '',
    '- The screens you changed.',
    '- The components you swapped in, as old to new.',
    '- The values you moved onto tokens, counted by category.',
    '- Every value you left raw, with its file and line and the reason.',
    '- Anything that now looks different and deserves a look from the user.',
    '',
    `Then offer to run the ${c(auditSkill)} skill over the same scope to catch what is left.`,
    '',
  ].join('\n');

  // --- The style-audit skill ---------------------------------------------

  const values = resolveTokenValues(tokenNames);
  // The worked examples use real tokens with their real base values, so
  // an agent reading them learns a true mapping. The near-twin is the
  // action colour moved one step on its last channel.
  const actionHex = values.get('--color-action-primary-bg').light.value;
  const textHex = values.get('--color-text-primary').light.value;
  if (!/^#[0-9a-f]{6}$/i.test(actionHex) || !/^#[0-9a-f]{6}$/i.test(textHex)) {
    throw new Error(
      'generate-agent-skill.mjs: the audit examples need --color-action-primary-bg and ' +
        '--color-text-primary to resolve to six-digit hexes in the light theme; pick other example tokens.'
    );
  }
  const lastChannel = parseInt(actionHex.slice(5), 16);
  const twinHex =
    actionHex.slice(0, 5) +
    (lastChannel === 255 ? 254 : lastChannel + 1).toString(16).toUpperCase().padStart(2, '0');

  const auditMd = [
    '---',
    `name: ${auditSkill}`,
    `description: Scan a project's styles for hardcoded values that should use the ${PACKAGE_NAME} design tokens, and report them, including near-twins of existing tokens. Use when asked to check for hardcoded values, raw colours or pixel values, or to audit token usage and design system compliance.`,
    '---',
    '',
    `# Auditing styles against ${PACKAGE_NAME} tokens`,
    '',
    `Generated from the library's registries at version ${PACKAGE_VERSION}. You scan the project's own styles for hardcoded values that should reference a design token, and you report them. You do not fix anything unless the user asks. Token names and values are in ${tokensRef}. ${tokensNote}`,
    '',
    '## Instructions',
    '',
    '1. **Determine the scope.** Accept one of:',
    '   - A single file or component',
    '   - A folder',
    '   - The whole project',
    '',
    `   Skip ${c('node_modules')}, build output, generated files and the package's own files. Scan every place the project writes a style:`,
    '   - Stylesheets: CSS, CSS modules, Sass and Less',
    '   - CSS-in-JS: styled-components and Emotion templates, style objects, theme objects',
    `   - Tailwind: arbitrary values in class names (${c('bg-[#1a1a1a]')}, ${c('p-[13px]')}) and raw values in the Tailwind theme config`,
    `   - Inline styles: ${c('style')} props and attributes`,
    '',
    `2. **Read the tokens first.** Read ${tokensRef} to know which tokens exist and what each resolves to in light and dark. Then read the project's own theme file if it has one (a ${c('theme.css')}, or wherever it overrides ${c('--primitive-*')} or semantic tokens). Where the project overrides a token, the project's value is the one that counts, and the reference's value is only the default.`,
    '',
    '3. **Scan each file** in scope for violations.',
    '',
    '   **Flag as violations:**',
    `   - Hardcoded hex colours: ${c('#rrggbb')}, ${c('#rgb')}, ${c('#rrggbbaa')}`,
    `   - Raw ${c('rgb()')}, ${c('rgba()')} or ${c('hsl()')} calls that could map to a semantic colour token`,
    `   - Pixel values for ${c('padding')}, ${c('margin')}, ${c('gap')}, ${c('border-radius')}, ${c('font-size')} and ${c('line-height')} that correspond to a token (${prefixes('spacing')}, ${prefixes('radius')}, ${prefixes('typography')})`,
    `   - Hardcoded font weights (${c('font-weight: 600')}) where a typography token exists`,
    `   - Icon sizing done wrong: ${c('font-size')} set directly on an icon, or raw pixel icon dimensions that match a step. The fix is setting ${c('--icon-size')} to a step from ${prefixes('icons')}`,
    `   - Hardcoded ${c('transition')} and ${c('animation')} durations and easings (${c('0.2s')}, ${c('ease')}, a literal cubic-bezier) where a ${prefixes('motion')} token matches`,
    `   - Shadows written by hand. The system's own are ${tokenRegistry.categories.shadow.map(token).join(', ')}`,
    '',
    '   **Do not flag:**',
    `   - The project's theme file, where it overrides tokens or primitives. That file defines the theme`,
    `   - ${c('0px')}, ${c('0')}, ${c('100%')}, ${c('50%')}. These are structural, not replaceable by a token`,
    `   - ${c('1px')} border widths`,
    `   - Values inside ${c('calc()')} that are real arithmetic, not replaceable by a single token`,
    `   - Custom property declarations themselves (lines starting with ${c('--')})`,
    '   - A value the project marks as deliberate in a comment beside it. Count it as an acceptable raw value and quote the reason',
    '',
    `   **Hunt near-twins, not only strays.** A raw value that is almost a token is a typo recorded as a decision, and a check that only asks "is this a token" never sees it. Compare every raw value you collect against the resolved token values and against the other raw values in scope. A colour within a few points per channel of a token is a near-twin, and so is the same colour written another way: a hex, an ${c('hsl()')} and an ${c('rgb()')} of one colour are one value written three times. A spacing value one pixel off a scale step is a near-twin too. Report a near-twin as its own class of finding, separate from a plain stray, and name what it is a twin of. A twin of a token is repaired by pointing at the token. Two raw values that are twins of each other collapse into one.`,
    '',
    `   **Colour literals in components count.** Hex, ${c('rgb()')} and ${c('hsl()')} literals also live in ${c('.ts')}, ${c('.tsx')}, ${c('.js')} and ${c('.jsx')} files: chart colours, canvas drawing, theme objects. Scan them too and judge each hit. Fixed data that is meant to stay the same in every theme can be legitimate, but a near-twin of a token in it is still a typo.`,
    '',
    '4. **For each violation**, give:',
    '   - The file path, relative to the project root',
    '   - The line number',
    '   - The offending value',
    '   - The recommended token, when the reference has a clear match',
    '',
    '   Format, with an invented file:',
    '',
    '   ```',
    `   src/components/GadgetTile.css:42 - ${textHex} → var(--color-text-primary)`,
    `   src/components/GadgetTile.css:17 - ${twinHex} → near-twin of var(--color-action-primary-bg), probably a mistyped copy`,
    '   ```',
    '',
    '   Recommend by role, not by value alone. When two tokens share a value, name the one whose role matches how the value is used, and say when you cannot tell.',
    '',
    '5. **Summarise** at the end:',
    `   - ${c('X violation(s) found')}`,
    `   - ${c('Y near-twin(s) found')}`,
    `   - ${c('Z acceptable raw value(s) noted')}`,
    '   - With zero violations: "No token violations found. The styles are token-compliant."',
    '',
    `If the user wants the findings fixed, the ${c(applySkill)} skill has the rules for choosing a token by role.`,
    '',
  ].join('\n');

  /* The shader-scene skill. What a scene's GLSL is handed comes from the
     library's one record of it (contract.json, held to the engine by
     validate-shader-contract.mjs), the passes from passes.ts, and the
     worked scene from the file the shader-scene block ships, so the skill
     teaches exactly what the engine does and the scaffold writes. */
  const sceneSkill = skillName('shader-scene');
  const shaderDir = join(repoRoot, 'src', 'components', 'ShaderScene');
  const contract = JSON.parse(readFileSync(join(shaderDir, 'contract.json'), 'utf8'));
  const passes = parsePasses();
  const starterSource = readFileSync(
    join(repoRoot, 'src', 'cli', 'templates', 'blocks', 'components', 'blocks', 'emberScene.ts'),
    'utf8'
  ).replace(/\r\n/g, '\n');
  const starterAt = starterSource.indexOf('import type');
  if (starterAt < 0) {
    throw new Error('generate-agent-skill.mjs: the shader-scene block\'s scene file no longer opens its code with its type import; update the slice here.');
  }
  const starterScene = starterSource.slice(starterAt).trim();
  const blocksRegistry = JSON.parse(
    readFileSync(join(repoRoot, 'src', 'cli', 'templates', 'blocks', 'registry.json'), 'utf8')
  );
  const shaderBlock = blocksRegistry.blocks.find((block) => block.name === 'shader-scene');
  if (!shaderBlock) {
    throw new Error('generate-agent-skill.mjs: the blocks registry has no "shader-scene" block for the shader skill to name.');
  }
  const sceneMd = [
    '---',
    `name: ${sceneSkill}`,
    `description: Write a WebGL shader scene of your own for the ${PACKAGE_NAME} ShaderScene component, in GLSL, reading the theme's colour roles. Use when asked to make a shader, a shader background, an animated or generative background, a custom scene, or to change one the project already has.`,
    '---',
    '',
    `# Writing a shader scene for ${PACKAGE_NAME}`,
    '',
    `Generated from the library's registries at version ${PACKAGE_VERSION}. ${component('ShaderScene')} paints a WebGL2 scene behind a page. Its ${c('scene')} prop takes the id of one the library ships or a scene of the project's own, a ${c('ShaderSceneSource')}. You write that source. The guide for people is ${origin}/docs/shaders, and the component's contract is ${origin}/components/shader-scene.md.`,
    '',
    '## Before you write one',
    '',
    `1. Check whether a shipped scene already fits. ${c('SHADER_SCENES')}, exported beside the component, lists every one with its settings, and ${origin}/components/shader-scene shows them. Picking one is ${c('<ShaderScene scene="horizon" />')}.`,
    `2. In a Next.js app router project with no scene yet, start from the block: ${c(`npx ${BIN_NAME} init block ${shaderBlock.name}`)} writes a scene file and a page that stages it with a slider for each setting. It never overwrites a file. Then edit the scene it wrote.`,
    '3. Otherwise write the scene in a file of its own, as below.',
    '',
    '## A scene',
    '',
    'A scene is three things: the colours it reads, its settings, and the GLSL that paints it. This is the one the block writes.',
    '',
    '```ts',
    starterScene,
    '```',
    '',
    'Use it by passing the object:',
    '',
    '```tsx',
    `import { ShaderScene } from '${PACKAGE_NAME}/components/ShaderScene/ShaderScene';`,
    '',
    "<div style={{ position: 'relative', overflow: 'hidden', height: 360 }}>",
    '  <ShaderScene scene={emberScene} params={{ glow: 1.4 }} onError={console.error} />',
    '</div>',
    '```',
    '',
    `The scene fills its positioned ancestor, so the ancestor places and clips it. It takes no pointer events and is hidden from assistive tech: it is scenery, and content goes over it. The source is compared by what it says, so an object written inline compiles once.`,
    '',
    '## What the GLSL gets',
    '',
    `Write one function, ${c(contract.entry)}, in ${contract.glsl}. ${contract.entryDescription} Everything below is declared before your code, so call it by name. Never declare a uniform yourself and never write ${c('main')}, ${c('#version')} or a ${c('precision')} line.`,
    '',
    '| Uniform | Type | What it holds |',
    '|---|---|---|',
    ...contract.uniforms.map(
      (uniform) =>
        `| ${c(uniform.name)} | ${c(uniform.type)} | ${cell(uniform.description)}${uniform.when ? ` Only for a scene that sets ${c(uniform.when)}.` : ''} |`
    ),
    '',
    `Each entry in ${c('params')} also arrives as ${c(contract.paramUniform)}.`,
    '',
    '| Function | What it gives |',
    '|---|---|',
    ...contract.helpers.map((helper) => `| ${c(helper.signature)} | ${cell(helper.description)} |`),
    '',
    '## Rules',
    '',
    `- **Return the ground plus light.** End with ${c('return u_ground + light;')} in linear colour. The fades, the grain and light mode all work from that sum, and a scene that returns a colour of its own cuts a hard box into the page.`,
    `- **Name colour roles, never values.** No ${c('vec3(1.0, 0.4, 0.1)')} for a colour. List custom properties in ${c('colours')} and read them as ${c('u_col[0]')}, ${c('u_col[1]')} and so on, in that order, ${contract.maxColours} at most. The ambient roles, ${token('--color-ambient-1')} onward, are made for this and follow the theme, the colour mode and any preset. A custom property of the project's own works too. Numbers that shape light (a falloff, a weight) are fine as literals.`,
    `- **Correct the aspect yourself.** ${c('uv')} is 0 to 1 on both axes, so a circle drawn in it is an ellipse on a wide stage. Start with ${c('float aspect = u_size.x / u_size.y;')} and scale x by it.`,
    `- **A param key is a GLSL identifier** and must not repeat a uniform in the table (so not ${c('time')}, ${c('size')}, ${c('ground')}, ${c('page')} or ${c('ratio')}) or start with a pass's name and an underscore.`,
    `- **Say ${c("mode: 'dark'")} for a scene that only adds light**, which is most of them. On a light page the component then lays that light on as colour, its brightest marks a deepened ink of the scene's first colour. A scene that paints both modes leaves it out and reads the ground: ${c('float day = smoothstep(0.1, 0.45, dot(u_ground, vec3(0.2126, 0.7152, 0.0722)));')} is 0 on a dark ground and 1 on a light one.`,
    `- **Keep a pixel cheap.** The component holds the frame rate and the resolution, so the cost left is yours. ${c('fbm')} is four noise lookups; a dozen calls a pixel is slow on a laptop across a full-width band. Loops need constant bounds.`,
    `- **Raise ${c('pixelRatio')} only for fine detail** (type, points), to 2, and multiply anything sized in CSS pixels by ${c('u_ratio')}. Soft light does not need it.`,
    `- **Move with ${c('t')}, slowly.** A background drifts on cycles of tens of seconds. Reduced motion holds ${c('t')} still for you, so never read a clock of your own.`,
    `- **Hold the scene at module scope** when it does not change, and set values through ${c('params')}, which compiles nothing. For sliders, write to a ref and pass it as ${c('liveRef')}, so a drag renders nothing.`,
    '',
    '## The finishing passes',
    '',
    `These run over every scene, the project's included, each switched and tuned through the ${c('passes')} prop, as in ${c("passes={{ fadeTop: { on: false }, grain: { params: { amount: 0.1 } } }}")}. The fades melt the scene into the page at its top and bottom; turn them off for a scene in a framed stage. A project cannot add a pass of its own.`,
    '',
    '| Pass | What it does | By default | Settings |',
    '|---|---|---|---|',
    ...passes.map(
      (pass) =>
        `| ${c(pass.id)} | ${cell(pass.label)} | ${pass.on ? 'On' : 'Off'} | ${pass.params.map((param) => `${c(param.key)} (${param.min} to ${param.max})`).join(', ')} |`
    ),
    '',
    '## Check your work',
    '',
    `1. Pass ${c('onError')} while you work. A scene that fails to compile paints nothing, reports ${c('unavailable')} through ${c('onStatusChange')} and ${c('data-status')}, and hands over the compiler's log. Its line numbers count from the first line of your ${c('glsl')}, written ${c('1:<line>')}.`,
    '2. Read the browser console in development: a key that is not an identifier, a uniform declared twice, too many colours and a colour with no value are each warned about by name.',
    `3. Look at it in light and dark (${c('data-theme')} on the root element), and in a preset if the project uses one. A scene that is right in one mode and a grey block in the other is missing ${c("mode: 'dark'")} or is not adding to ${c('u_ground')}.`,
    '4. Look at it on a wide stage and a narrow one. A shape that stretches needs the aspect correction.',
    `5. Leave a fallback. Where WebGL2 cannot run the scene stays empty and whatever sits under it shows, so the ancestor needs a background of its own, from a token.`,
    '',
    '## Report',
    '',
    'Say where the scene file is, which colour roles it reads, the settings it declares with their ranges, which passes you turned off and why, and what you checked in the browser and what you could not.',
    '',
  ].join('\n');

  /* The rules are written once, in the root agent-ready.md. What follows its
     "In this repository" heading is about this repo and stays here. */
  const RULES_END = '\n## In this repository\n';
  const rules = readFileSync(join(repoRoot, 'agent-ready.md'), 'utf8').replace(/\r\n/g, '\n');
  if (!rules.includes(RULES_END)) {
    throw new Error('generate-agent-skill.mjs: agent-ready.md has no "## In this repository" heading, which is where the consumer copy ends.');
  }
  const agentReadyMd = [
    '---',
    `name: ${skillName('agent-ready')}`,
    'description: The rules for building an app that a person, its own assistant and an outside agent can all use. Read it before adding a page, a control or an action to an app with an assistant or an MCP endpoint, and use it when asked to make an app agent ready, to check whether an agent can reach everything on screen, or to review an action, a permission or an undo.',
    '---',
    '',
    `${rules.slice(0, rules.indexOf(RULES_END)).trim()}\n`,
  ].join('\n');

  const built = {
    library: [
      { path: 'SKILL.md', content: skillMd },
      { path: 'references/components.md', content: componentsMd },
      { path: 'references/tokens.md', content: buildTokensMd(origin) },
    ],
    'apply-theme': [{ path: 'SKILL.md', content: applyMd }],
    'style-audit': [{ path: 'SKILL.md', content: auditMd }],
    'shader-scene': [{ path: 'SKILL.md', content: sceneMd }],
    'agent-ready': [{ path: 'SKILL.md', content: agentReadyMd }],
  };

  // The table and the builders must agree in both directions.
  const roles = AGENT_SKILLS.map((skill) => skill.role);
  const unbuilt = roles.filter((role) => !built[role]);
  const unlisted = Object.keys(built).filter((role) => !roles.includes(role));
  if (unbuilt.length > 0 || unlisted.length > 0 || Object.keys(SUMMARIES).sort().join() !== [...roles].sort().join()) {
    throw new Error(
      `generate-agent-skill.mjs: AGENT_SKILLS in scripts/brand.mjs and the builders here disagree ` +
        `(no builder: ${unbuilt.join(', ') || 'none'}; no table row: ${unlisted.join(', ') || 'none'}). ` +
        `Every role needs a row, a builder and a SUMMARIES entry.`
    );
  }

  return AGENT_SKILLS.flatMap((skill) =>
    built[skill.role].map((file) => ({ skill: skill.name, ...file }))
  );
}

/**
 * The agent starter: the library skill cut to what an agent needs before
 * its first line of code, as one file a consumer saves at their project
 * root or pastes into any agent, with nothing installed. Deliberately
 * short: it carries the setup and the rules that generic React habits
 * break, and points at the skills, the references and the MCP endpoint
 * for everything else, so it never grows into a second copy of them.
 */
export function assembleAgentStarter() {
  const origin = siteUrl();
  const listJoin = (items) =>
    items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
  const librarySkill = skillName('library');
  const refUrl = (file) => `${origin}/skill/${librarySkill}/references/${file}`;
  // A package subpath, checked against the exports map like token() checks
  // a token, so a moved subpath fails generation rather than the agent.
  const exportsMap = sourceExports();
  const subpath = (key) => {
    if (!exportsMap[key]) {
      throw new Error(`generate-agent-skill.mjs: the starter names ${key}, which the package does not export.`);
    }
    return `${PACKAGE_NAME}${key.slice(1)}`;
  };

  // Dependencies, read from the manifest that ships: the required peers are
  // the ones not marked optional, and the runtime dependencies are named so
  // an agent knows they arrive with the install rather than adding them. The
  // one known today is TanStack Table; a new one fails generation until the
  // sentence that explains it is written.
  const rootPkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));
  const shipped = distManifest(rootPkg);
  const runtimeDeps = Object.keys(shipped.dependencies ?? {});
  const EXPLAINED_DEPS = new Set(['@tanstack/react-table', '@tanstack/react-virtual']);
  const unexplained = runtimeDeps.filter((name) => !EXPLAINED_DEPS.has(name));
  if (unexplained.length > 0) {
    throw new Error(`generate-agent-skill.mjs: the shipped manifest depends on ${unexplained.join(', ')}, which the starter's Install section does not explain. Add it there and to EXPLAINED_DEPS.`);
  }
  const depList = listJoin(runtimeDeps.map((name) => `\`${name}\` ${shipped.dependencies[name]}`));
  const peers = shipped.peerDependencies;
  const optional = shipped.peerDependenciesMeta ?? {};
  const peer = (name) => {
    if (!peers[name]) throw new Error(`generate-agent-skill.mjs: the starter names the peer ${name}, which package.json does not declare.`);
    return `\`${name}\` ${peers[name]}`;
  };
  const required = Object.keys(peers).filter((name) => !optional[name]?.optional);
  const chatPeers = chatPeerNames();
  const widget = chatRegistry.widgets[0];
  // A Next.js app in this folder, whatever the folder is called and whether or not this file is in it.
  const createLine = '[ -f package.json ] || (npx create-next-app@latest new-app --yes --no-agents-md --skip-install && { mv -n new-app/* new-app/.[a-z]* .; rm -rf new-app; })';
  // The blocks the bin can copy in, read from the registry it ships.
  const { blocks } = JSON.parse(
    readFileSync(join(repoRoot, 'src', 'cli', 'templates', 'blocks', 'registry.json'), 'utf8')
  );
  const firstBlock = blocks.find((b) => b.name === 'dashboard') ?? blocks[0];

  // Written to the agent, never to the person: once the file is saved or
  // pasted, the agent is its only reader. How to save it is the page's job.
  return `# Building with ${PACKAGE_NAME}

You are building React UI with ${PACKAGE_NAME} ${PACKAGE_VERSION}. Follow this file before writing any code with it. It was generated from the library's registries, so every name in it exists.

## Set up

When the person asks you to set the project up, or it has no ${PACKAGE_NAME} yet, run one of these two blocks in the folder the app belongs in, from top to bottom. Every line is safe to run again and none overwrites a file someone wrote, so run them without asking.

**An app with an assistant.** Build this one, unless the person asked for a website or for an app with no assistant:

\`\`\`bash
${createLine}
npm install ${PACKAGE_NAME} ${chatPeers.join(' ')}
npx ${BIN_NAME} init app --ai
npx ${BIN_NAME} init && npx ${BIN_NAME} init mcp
npm run dev
\`\`\`

**A website, or an app with no assistant:**

\`\`\`bash
${createLine}
npm install ${PACKAGE_NAME}${firstBlock.peers?.length ? ` ${firstBlock.peers.join(' ')}` : ''}
npx ${BIN_NAME} init app && npx ${BIN_NAME} init block ${firstBlock.name}
npx ${BIN_NAME} init && npx ${BIN_NAME} init mcp
npm run dev
\`\`\`

The last line keeps running, so run it in the background. **Then open http://localhost:3000**, or the address it prints if that port is taken: the app is at \`/\`, with no key and no account. Look at it at a desktop and a phone width, and fix any error in the browser's console or the server's before you go on.

Take one block, never both: each is a whole app with a frame of its own. To add a chat to the second one, run \`npx ${BIN_NAME} ${widget.command}\` and follow what it prints (AI chat, below).

- The first line makes a Next.js app in this folder, and does nothing where there is a \`package.json\`. It works in an empty folder, and in one that already holds this file, a README or a \`.git\`, all of which stay as they are.
- If \`init app\` prints a root layout, the project had one of its own: make \`app/layout.tsx\` that, and keep what was yours. Otherwise the layout is already written.
- \`next dev\` adds a block of Next's own to \`AGENTS.md\`, between markers. That is expected: leave it, and commit it with the rest.
- A page someone wrote at \`/\` stays. Link it to the app.
- In a project that is not Next.js, use Install anywhere else and Setup by hand below in place of \`init app\`, and run the rest.

### Make it theirs

- **Name.** With an assistant, set \`name\` in \`features/index.ts\`; without, \`PRODUCT_NAME\` in \`components/blocks/AppShell.tsx\` and the \`title\` in \`app/layout.tsx\`. Write the \`description\` in \`app/layout.tsx\` too.
- **What it holds.** With an assistant, run \`npx ${BIN_NAME} init feature <name>\`, named in the plural, and say in \`features/<name>.ts\` what each one holds and what can be done to it. Products is a sample to copy: with a feature of the app's own in, take out its two lines in \`features/index.ts\`, \`features/products.ts\` and \`app/(app)/products/\`. Every new page goes under \`app/(app)/\`.
- **Pages.** Without an assistant, start each page from a block, \`npx ${BIN_NAME} init block <name>\`: ${listJoin(blocks.map((b) => `\`${b.name}\``))}. \`/\` shows the first one until you write \`app/page.tsx\`.
- **Theme.** Ask the person once which shipped theme to wear, recommending the one that fits the product (Before the first screen lists them). Import its stylesheet, set \`data-brand\` as that section says, and drop the layout's \`font.css\` and \`riftFont\` lines. With no view, keep the base theme and say so.

### Two MCP servers, two jobs

- **${PACKAGE_NAME}'s documentation**, ${origin}/api/mcp, is for you, the agent writing the code. \`init mcp\` adds it to the project as \`${MCP_SERVER_NAME}\`. It knows nothing about this app.
- **The app's own server**, \`/api/mcp\` on the app's address, lets Claude or another agent use the app: read its records and change them, within the permissions the person sets. \`init mcp\` does not connect it, and you cannot do it for them. The person opens Permissions in the running app, presses **Connect an agent**, names it and runs the \`claude mcp add\` command it shows. Only an app with an assistant has one.

### Tell the person

When it runs, say in a line each:

- The address to open, and that \`npm run dev\` starts it again. With an assistant, \`npm start\` and a deployed app show nobody the records until a real sign-in is added in \`server/app.ts\`, since the sample person is for development only.
- Which of the two apps it is, its theme and its pages, and that its data is a sample.
- With an assistant: how to connect their own agent, in the words above. Never report \`init mcp\` as that connection. The chat plays a script. A real model is optional: Anthropic's Claude, on their own key, with no other provider supported yet, set in \`.env.local\` as \`.env.chat.example\` says. Once it is on, the chat answers anyone who can open the app, signed in or not, so before putting it online they can add their sign-in to the routes in \`app/api/chat/\`, and turn on the usage limits by setting the Redis variables in the same file.
- What later sessions start with: the skills in \`.claude/skills/\` (Claude Code), \`AGENTS.md\` (other agents), and the documentation server, which loads in their next session, when Claude Code asks once to approve \`${MCP_SERVER_NAME}\`.
- Anything that did not finish, and why.

## Before the first screen

${designChoices(origin)}

## Install anywhere else

\`\`\`bash
npm install ${PACKAGE_NAME}
\`\`\`

- Required peers: ${listJoin(required.map(peer))}. It brings its own runtime dependencies, ${depList} (the engine and the windowing under \`DataTable\`), which install with it, so add nothing else for them.
- ${peer('recharts')} is optional. Install it only if you import from \`${subpath('./charts')}\`.
- It is ESM-only. Use a bundler that handles CSS and font imports (Vite, Next.js, webpack), with TypeScript's \`moduleResolution\` set to \`"bundler"\` or \`"nodenext"\`.

## Setup by hand

What \`init app\` does, for an app it does not cover:

\`\`\`tsx
import '${PACKAGE_NAME}/tokens/tokens.css'; // once, at the app root
import '${PACKAGE_NAME}/tokens/base.css'; // the reset and page the components are tuned against
import { Button } from '${PACKAGE_NAME}';
\`\`\`

- \`base.css\` paints the page (\`body\` on ${token('--color-bg-page-primary')}, ${token('--color-text-primary')} and ${token('--font-family-primary')}) and resets box sizing and margins; without it, components render too padded.
- The base theme's typeface is not bundled. It is designed around Nunito Sans: load that (or your own) and set ${token('--font-family-primary')} to it. A shipped theme bundles its own faces, and the icon font always ships. A plain \`:root\` rule outranks a shipped theme in both modes, which is how to keep a theme and change one part of it; a face that the shipped themes should still replace goes inside \`@layer rift.tokens { … }\` instead.
- Dark mode is \`data-theme="dark"\` on \`<html>\`. \`colorModeScript()\` from \`${PACKAGE_NAME}/components/ThemeToggle/colorMode\` applies the stored choice before first paint, and \`ThemeToggle\` changes it. A shipped theme is \`data-brand\` on \`<html>\`, with \`${subpath('./tokens/presets/*.css').replace('*', 'presets')}\` imported once.
- In a routed app, wrap the tree in \`LinkProvider\` from \`${subpath('./behaviors/LinkProvider')}\` with the router's link, or every component link reloads the page. A component rendered by a Server Component cannot read it, so pass \`linkComponent\` on that instance instead.
- For an app not in US English, wrap the tree in \`LocaleProvider\` from \`${subpath('./behaviors/LocaleProvider')}\` with its locale, or every number, date and calendar reads as \`en-US\`. A component rendered by a Server Component cannot read it, so pass \`locale\` on that instance instead. Translate the words through each component's label props.
- Bind keyboard shortcuts with \`useShortcut\` from \`${subpath('./behaviors/shortcuts')}\` (\`mod+k\` is Cmd+K on a Mac and Ctrl+K elsewhere), never a document keydown listener: it is the listener the components use, so a binding stays quiet in text fields and never takes Escape from an open overlay. Draw a shortcut with Kbd's \`keys\` prop, not hand-typed ⌘ glyphs.
- For a right-to-left language set \`dir="rtl"\` on \`<html>\` and the components mirror themselves. In your own CSS use logical properties (\`margin-inline-start\`, not \`margin-left\`), and pass \`start\`/\`end\`, not \`left\`/\`right\`, to Drawer's \`side\`, popup positions and column \`align\`, unless the side belongs to the screen.
- Wrap the tree in \`ToastProvider\` only if you call \`useToast\` (both from the ${component('Toast')} module). No other component needs a provider. \`useToast\` throws when no provider surrounds the caller; where one may be missing (a component shared with a page outside the provider, or a framework pass that renders a page without its root layout), call \`useOptionalToast\` from the same module, which returns null there, and guard the call: \`useOptionalToast()?.toast({ ... })\`.
- Money is a decimal string, never a float. Parse, add and write it, and write durations and relative dates, with \`${subpath('./format')}\` (\`parseDecimal\`, \`addDecimal\`, \`formatMoney\`, \`formatRelative\`), which has no React in it.

## An app with an assistant

The app \`init app --ai\` writes (Set up) declares each feature once and wires nothing by hand: one file under \`features/\` says what a record holds and what can be done to it, and its pages, the chat, the MCP endpoint, a permission for each action and a log of every change follow. \`npx ${BIN_NAME} init feature orders\` adds one. To change what the app can do, edit that file: never add a chat tool, a permission or a log line by hand. Both use \`${subpath('./app')}\`, which is optional, and ${origin}/docs/agents is the guide. The rules the app keeps, such as everything on screen being in the assistant's reach, are in ${origin}/skill/${skillName('agent-ready')}/SKILL.md. Read them before you add a page, a control or an action.

**Its own database.** The sample records are in memory. In \`server/app.ts\`, put your own \`data\` in place of \`createMemoryData\`, and drop each feature's \`sample\`:

- \`read(kind, person)\` returns every record of that kind the person may see, as \`{ id, values }\`.
- \`write(changes, { person, key })\` makes all the changes or none, so use one transaction. A change is an \`edit\` (write \`after\`, only where the row still holds \`before\`), a \`create\` or a \`remove\` (what undoing a create does). \`key\` is the same on every try at one change.
- To refuse with a reason, throw \`new AppError('invalid', 'That week is locked.')\` from \`${PACKAGE_NAME}/app/server\`: the page, the chat and an agent are all told those words. Any other error reads as a plain failure.
- Set \`KV_REST_API_URL\` and \`KV_REST_API_TOKEN\` to keep permissions and the log in Redis, or they are gone when the server restarts.

**Each person's own records.** \`person(request)\` says who is asking, from your sign-in's session and never from the request's body. Filter by that person in \`read\`: a record it leaves out does not exist for them, nor for the assistant or an agent acting for them. Hold \`write\` to the same person in its query. Give people who share a workspace the same \`team\` to share one log.

**Today's date.** For an action that dates something, give it a date param and fill it from the \`today\` its \`defaults\` is handed (\`create\`, \`also\`, \`find\` and \`check\` have it too), never from \`new Date()\`: it is the person's own date, from their browser, and the same for the page, the chat and an agent acting for them. To hold everyone to one zone, set \`timeZone: 'America/New_York'\` in \`server/app.ts\`.

## AI chat

For a chat on its own, do not build the UI by hand. \`npx ${BIN_NAME} ${widget.command}\` scaffolds the package's chat widget into a Next.js app router project: the routes, the mount and an env example. Its routes work with Anthropic's Claude on the project's own key; other providers are not supported yet. It never overwrites a file, and it ends by printing the optional peers to install and the steps to wire it in. Follow that output. For a chat that proposes changes the reader confirms, add \`--actions\` and build on the example it writes rather than inventing the flow. Put the pages inside the mount it writes, \`<ChatMount>{children}</ChatMount>\`: "this" then means the rows the reader ticked in a \`DataTable\`, the docked \`Drawer\` they have open or the record a page names with \`useReaderRecord\`, as well as the text they highlighted, which works either way. In any other framework, use the panel over your own endpoint or the headless engine instead: ${origin}/docs/agents covers both and the protocol, and every prop is on ${origin}/components/${widget.slug}.

## Rules

- Use a library component before building your own, and never restyle one from outside. If it looks wrong, change a token.
- Never write a raw colour, spacing, radius, font value or duration. Use the semantic token for the role, not the nearest value.
- Never write a token name from memory. Check it in the token reference below, or read the names from \`tokenRegistry\` in \`${subpath('./tokens/registry')}\`: a misspelt \`var()\` resolves to nothing and fails without a sound.
- ${token('--color-action-primary-bg')} marks the primary action, focus, and checked or selected state. Never decoration.
- Status colours come from the \`--color-status-*\` family, such as ${token('--color-status-error-bg')}; a status's text token belongs on that status's own fill, and error text on a plain surface takes ${token('--color-text-error')}.
- The only shadows are ${listJoin(tokenRegistry.categories.shadow.map(token))}.
- Size an icon by setting \`--icon-size\` to an \`--icon-size-*\` step, never \`font-size\`.
- Never guess a prop. Check it in the \`.d.ts\` files in \`node_modules/${PACKAGE_NAME}\`, which work offline, or in the component's contract, linked from the catalogue below.

## Check your work

If you have the MCP endpoint below, call its \`check_code\` tool on each CSS and TSX file you write, and fix what it finds before showing the screen. It checks the token names, raw values, restyling, hand-written controls, prop values and deprecated APIs below, and lists what it cannot judge.

If you do not have it yet, \`npx ${BIN_NAME} init mcp\` connects it for the project (Set up). It loads in the next session, so until then hold the code to the rules above by reading it. A client that \`init mcp\` does not configure takes ${origin}/api/mcp as an HTTP server named \`${MCP_SERVER_NAME}\` (${origin}/docs/get-started#agent-quickstart).

The library ships no checker that runs in the app itself: which rules an app holds itself to is the project's decision. Once the first screen works, offer to write the project a small check script of its own, and agree with the person which of these it covers before writing any. Each is a rule above with the published data that settles it:

- **Token names exist.** Every \`var(--…)\` in the project's CSS is a name in \`tokenRegistry\` from \`${subpath('./tokens/registry')}\`, or one the project declares itself.
- **No raw values.** A colour, a duration, or a spacing or radius length in the project's CSS is a finding. \`tokenValue\` from \`${PACKAGE_NAME}/tokens/values\` tells you whether a token already holds that value, so the message can name it.
- **No restyling from outside.** No selector in the project's CSS targets a \`ds-\` class, and no library component is passed a \`style\`.
- **A library component before your own.** A hand-written \`<button>\`, \`<input>\`, \`<select>\`, \`<table>\` or \`<dialog>\` in a screen is a finding when the catalogue has the component. ${origin}/schema/components.json lists every one.
- **Props are real.** The type check already proves this, so the script runs it and adds nothing.
- **The screen holds up.** If the project has a browser test runner, load each route at a phone and a desktop width, in light and dark, and fail on horizontal overflow or a console error.

Keep it light, however much it covers:

- One script, one command in \`package.json\`, run before every commit you make and in CI if the project has it.
- A failure names the rule, the file and the line, and says what to use instead.
- A deliberate exception is a comment on that line with its reason, which the script reads. Never loosen a check to pass.
- When a screen needs a part the library lacks, build it in the project, mark it with a comment saying the job it does and why no component fit, and have the script list every marked part. That list is what to raise with the library, or to fold into one shared component once the part repeats.
- A rule the project chose not to check is written down beside the script as unchecked, so nobody assumes it is held.

## Look it up

- Every component, with its import and a link to its prop contract: ${refUrl('components.md')}
- Every token, with its value in light and dark: ${refUrl('tokens.md')}
- Every component's contract as JSON: ${origin}/schema/components/<slug>.json
- Every token resolved per theme, in code: \`${PACKAGE_NAME}/tokens/values\`
- MCP endpoint, no key needed: ${origin}/api/mcp, connected by \`npx ${BIN_NAME} init mcp\`
- The full skills, installed by \`npx ${BIN_NAME} init\`: ${origin}/skill/manifest.json lists them.
`;
}

/**
 * manifest.json: every skill, a one-line summary, and its files. The init
 * bin fetches this to learn what to install, and the website reads it to
 * write its install snippets, so a new skill or file reaches both with no
 * second edit (and reaches `npx <pkg> init` users with no package release).
 * `schema` moves only if the shape changes in a way an older bin cannot read.
 */
export function assembleSkillManifest(files = assembleAgentSkill()) {
  const manifest = {
    schema: 1,
    skills: AGENT_SKILLS.map((skill) => ({
      name: skill.name,
      summary: SUMMARIES[skill.role],
      files: files.filter((file) => file.skill === skill.name).map((file) => file.path),
    })),
  };
  return JSON.stringify(manifest, null, 2) + '\n';
}

/** Every file under a folder, as forward-slashed paths relative to it. */
export function listFiles(dir, prefix = '') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? listFiles(join(dir, entry.name), `${prefix}${entry.name}/`)
      : [`${prefix}${entry.name}`]
  );
}

/** What this generator writes, for the freshness check (scripts/lib/fresh.mjs). */
export function surface() {
  const files = assembleAgentSkill();
  const starter = assembleAgentStarter();
  const wanted = new Map([
    ...files.map((file) => [`${file.skill}/${file.path}`, file.content]),
    [MANIFEST_FILE, assembleSkillManifest(files)],
  ]);
  return {
    regenerate: 'node scripts/generate-agent-skill.mjs',
    files: [
      ...[...wanted].map(([path, content]) => [join(skillRoot, ...path.split('/')), content]),
      [starterPath, starter],
      [starterModulePath, buildStarterModule(starter)],
    ],
    folders: [{ dir: skillRoot, entries: new Set(wanted.keys()), recursive: true }],
  };
}

/** Write the generated files. The chain runner calls this; run alone, the script does. */
export async function main() {
  const files = assembleAgentSkill();
  const outputs = new Map([
    ...files.map((file) => [`${file.skill}/${file.path}`, file.content]),
    [MANIFEST_FILE, assembleSkillManifest(files)],
  ]);

  let written = 0;
  for (const [path, content] of outputs) {
    const dest = join(skillRoot, ...path.split('/'));
    mkdirSync(dirname(dest), { recursive: true });
    const existing = existsSync(dest) ? readFileSync(dest, 'utf8') : null;
    if (existing !== content) {
      writeFileSync(dest, content);
      written++;
    }
  }

  // A skill leaving the table, or a file a builder stops emitting, takes
  // its published copy with it; a folder emptied that way goes too.
  let pruned = 0;
  for (const path of listFiles(skillRoot)) {
    if (outputs.has(path)) continue;
    const parts = path.split('/');
    rmSync(join(skillRoot, ...parts));
    pruned++;
    for (let depth = parts.length - 1; depth > 0; depth--) {
      const folder = join(skillRoot, ...parts.slice(0, depth));
      if (readdirSync(folder).length > 0) break;
      rmdirSync(folder);
    }
  }

  const starter = assembleAgentStarter();
  for (const [path, content] of [
    [starterPath, starter],
    [starterModulePath, buildStarterModule(starter)],
  ]) {
    if (!existsSync(path) || readFileSync(path, 'utf8') !== content) {
      writeFileSync(path, content);
      written++;
    }
  }

  console.log(
    written + pruned > 0
      ? `✓ Agent skills regenerated — ${AGENT_SKILLS.length} skills, ${outputs.size} files (${written} written, ${pruned} pruned).`
      : `✓ Agent skills up to date — ${AGENT_SKILLS.length} skills, ${outputs.size} files match the registries.`
  );
}

if (isEntryScript(import.meta.url)) await main();
