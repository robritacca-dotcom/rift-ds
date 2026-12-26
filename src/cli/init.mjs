#!/usr/bin/env node
/**
 * The package's one bin: `npx rift-ds init`, `npx rift-ds init app`,
 * `npx rift-ds init chat`, `npx rift-ds init block` and
 * `npx rift-ds init mcp`.
 *
 * `init` fetches the generated agent skills from the live site into the
 * project's .claude/skills/ folder, one folder per skill, then prints the
 * MCP connect line. Which skills exist and which files each holds comes
 * from the site's /skill/manifest.json, never from a list in this file:
 * the skills regenerate with every site deploy while the package moves
 * only on a release, so a bundled list (or a bundled copy of the files)
 * would always be the staler one. Re-running overwrites what is there;
 * that is the refresh story. It also leaves the agent starter at the
 * project root as AGENTS.md when there is none, for the agents that read
 * that file and not the skills folder; one that exists is never touched.
 *
 * `init chat` scaffolds the chat widget into a Next.js app router project:
 * the three route files under app/api/chat/, the guardrails module beside
 * them, the mount component and its model list under components/chat/, and
 * an .env.chat.example at the project root. These templates ride inside
 * the package (dist/bin/templates/chat/, copied from src/cli/templates/chat/
 * by build-package.mjs) rather than being fetched, because they import the
 * installed version's own subpaths and must match it. It never overwrites:
 * a file that exists is skipped and listed, so re-running is safe.
 *
 * `init app` sets a Next.js app router project up for the library the same
 * way, from dist/bin/templates/app/: a root wrapper that hands Next's Link
 * to every link-rendering component, a component that renders the
 * colour-mode script before first paint, and the base theme's face through
 * next/font, all under components/rift/. The root layout then imports
 * tokens.css, base.css and the font, renders the script and wraps the body:
 * create-next-app's own layout, while nobody has touched it, is replaced
 * with that one, and a layout someone wrote is never edited (its metadata
 * and providers are the app's own), so the layout to use is printed instead.
 *
 * `init block <name>` copies one block, a whole starting page, from
 * dist/bin/templates/blocks/: the files its registry.json entry lists,
 * held at their target paths so the relative imports between them resolve
 * as they do there. Blocks share files (the app shell), and the
 * never-overwrite rule means a shared file is written by whichever block
 * comes first. With no name it lists the blocks.
 *
 * `init mcp` connects the site's MCP endpoint for the project, so every
 * agent session opened in it can call the lookups and check_code: it
 * writes the project-scoped config each client reads (MCP_CONFIGS), the
 * Claude Code one always and the others when their folder shows the
 * client is in use. A config that exists gains this one server entry and
 * keeps everything else; one that already has the entry, or will not
 * parse as plain JSON (VS Code allows comments), is left as it is and the
 * entry to add is printed instead. It writes nothing secret: the endpoint
 * needs no key.
 *
 * The manifest is data from the network that decides where this command
 * writes, so every name and path in it is checked before anything touches
 * the disk: a skill name is one kebab-case folder, a file is a plain
 * relative path, and nothing may climb out of the target folder.
 *
 * A bin and never an exports subpath: nothing imports it, and build-package.mjs
 * ships it as dist/bin/<BIN_NAME>.mjs.
 *
 * Zero dependencies by design: global fetch plus node:fs, so npx never
 * installs anything beyond the package itself. SITE_ORIGIN, SKILL_NAME,
 * MCP_SERVER_NAME and PACKAGE_NAME are stamped by build-package.mjs from
 * scripts/brand.mjs (the one home for brand facts), and CHAT_SLUG from
 * the chat registry, the widget page's slug; running this file
 * straight from source fails fast rather than guessing a domain.
 * SKILL_NAME is the library skill, kept only for --out without --skill,
 * which has always meant that one.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_ORIGIN = '__SITE_URL__';
const SKILL_NAME = '__SKILL_NAME__';
const MCP_SERVER_NAME = '__MCP_SERVER_NAME__';
const PACKAGE_NAME = '__PACKAGE_NAME__';
const CHAT_SLUG = '__CHAT_SLUG__';
const MANIFEST_URL = `${SITE_ORIGIN}/skill/manifest.json`;
const DEFAULT_DIR = join('.claude', 'skills');
const STARTER_FILE = 'AGENTS.md';
const FETCH_TIMEOUT_MS = 20000;
const TEMPLATES_ROOT = join(dirname(fileURLToPath(import.meta.url)), 'templates');
const TEMPLATES_DIR = join(TEMPLATES_ROOT, 'chat');
/*
 * The chat templates' propose-and-confirm files, written only by
 * `init chat --actions`: a `<name>.actions.<ext>` file takes the place of
 * `<name>.<ext>`, and the proposals/ folder is added. They live beside the
 * plain chat's so their imports resolve and the library build type-checks
 * them; scripts/validate-chat-widget.mjs holds them to the docs page's
 * ACTIONS_SCAFFOLD_FILES.
 */
const ACTIONS_VARIANT = /\.actions(?=\.[a-z]+$)/;
const ACTIONS_FOLDER = 'components/chat/proposals/';
const isActionsOnly = (file) => ACTIONS_VARIANT.test(file) || file.startsWith(ACTIONS_FOLDER);
const MCP_ENDPOINT = `${SITE_ORIGIN}/api/mcp`;
/*
 * The project-scoped MCP config of each client, and the entry it takes.
 * `when` says whether the project uses the client: Claude Code's file is
 * always written (its CLI is the agent this command most often runs
 * under, and the file is harmless elsewhere); the others need their
 * folder. website/src/lib/mcp-clients.ts writes the same entries for the
 * get-started page.
 */
const MCP_CONFIGS = [
  {
    label: 'Claude Code',
    file: '.mcp.json',
    key: 'mcpServers',
    entry: { type: 'http', url: MCP_ENDPOINT },
    when: () => true,
  },
  {
    label: 'Cursor',
    file: join('.cursor', 'mcp.json'),
    key: 'mcpServers',
    entry: { url: MCP_ENDPOINT },
    when: () => existsSync('.cursor'),
  },
  {
    label: 'VS Code',
    file: join('.vscode', 'mcp.json'),
    key: 'servers',
    entry: { type: 'http', url: MCP_ENDPOINT },
    when: () => existsSync('.vscode'),
  },
];
const APP_TEMPLATES_DIR = join(TEMPLATES_ROOT, 'app');
const BLOCKS_DIR = join(TEMPLATES_ROOT, 'blocks');
const FRAMEWORK_DIR = join(TEMPLATES_ROOT, 'framework');
/* What `init app --ai` takes from the blocks: the Permissions and Activity parts its pages draw. */
const FRAMEWORK_BLOCK_FILES = ['AppPermissions.tsx', 'AppPermissionsPanel.tsx', 'AgentsTable.tsx', 'AgentsTable.module.css', 'ConnectAgent.tsx', 'inPage.tsx', 'AgentMark.tsx', 'AgentMark.module.css', 'PermissionsTable.tsx', 'PermissionsTable.module.css', 'AppActivity.tsx', 'ActivityLog.tsx', 'ActivityLog.module.css', 'periods.ts'].map((file) => `components/blocks/${file}`);

/* What `init chat` needs installed beside the package. The optional peers
   each chat subpath imports; the demo's recharts is only for the scripted
   preview and goes when the demo import does. */
const CHAT_PEERS = [
  'react-markdown',
  'remark-gfm',
  '@anthropic-ai/sdk',
  '@upstash/ratelimit',
  '@upstash/redis',
  'recharts',
];

const USAGE = `Usage: npx ${PACKAGE_NAME} init [--skill <name>] [--dir <dir>]
       npx ${PACKAGE_NAME} init app [--ai] [--app <dir>] [--dry-run]
       npx ${PACKAGE_NAME} init feature <name> [--one <word>] [--app <dir>] [--dry-run]
       npx ${PACKAGE_NAME} init chat [--actions] [--app <dir>] [--dry-run]
       npx ${PACKAGE_NAME} init block [<name>] [--app <dir>] [--dry-run]
       npx ${PACKAGE_NAME} init mcp [--dry-run]

init
  Fetches the agent skills for this package from ${SITE_ORIGIN} into
  ${DEFAULT_DIR}/, one folder per skill, so a skill-capable coding agent
  carries the library's install, theming and catalogue rules into every
  session. Re-run any time to refresh; the files regenerate with every
  site deploy. Leaves the same rules as AGENTS.md at the project root, for
  agents that read that file, unless the project has one.

  --skill <name>  Install one skill instead of all of them
  --dir <dir>     Folder that receives one folder per skill (default: ${DEFAULT_DIR})
  --out <dir>     Deprecated: write one skill's files straight into <dir>
                  (${SKILL_NAME} unless --skill names another). Use --dir.

init app
  Sets a Next.js app router project up for the library, under
  components/rift/: a root wrapper that routes every link through Next's
  Link, a component that applies the stored colour mode before first paint,
  and the base theme's font. The root layout create-next-app wrote is
  replaced with one that uses them, only while it is untouched; otherwise
  the layout to use is printed.
  Files you wrote are never overwritten. The untouched placeholder
  create-next-app leaves at / is taken out too, by --ai and by the first
  init block, so the app opens on a page of its own.

  --ai            Also write a working app: features you declare once, with
                  the chat, an MCP endpoint, permissions, the activity log and
                  a page for each already reading them. It runs with no key and
                  no database, on sample records and a scripted chat. It has a
                  frame of its own, so it is instead of init block, not before it
  --app <dir>     The app router folder (default: app/ or src/app/, whichever exists)
  --dry-run       Print what would be written and write nothing

init feature <name>
  Adds a feature to an app written by init app --ai: its file under features/,
  its page and its place in the app. The chat, MCP, permissions, the activity
  log and the nav have it with nothing else to do. Name it in the plural, as
  "orders".

  --one <word>    The word for a single record, when dropping the s is wrong
  --app <dir>     The app router folder (default: app/ or src/app/, whichever exists)
  --dry-run       Print what would be written and write nothing

init chat
  Scaffolds the chat widget into a Next.js app router project: the chat,
  follow-ups and feedback routes under app/api/chat/, the guardrails beside
  them, the mount and its model list under components/chat/, and an
  .env.chat.example. Existing files are never overwritten.

  --actions       Write the propose-and-confirm example instead of a plain
                  chat: changes defined once for the page and the route, a
                  tool that proposes them on a card, the card that confirms,
                  and the record the reply opens with
  --app <dir>     The app router folder (default: app/ or src/app/, whichever exists)
  --dry-run       Print what would be written and write nothing

init block [<name>]
  Copies a block into a Next.js app router project: a whole starting page
  (an app shell, a dashboard, a settings page and more) built from the
  library, its page under app/ and any shared parts under
  components/blocks/. The files are yours from then on. With no name,
  lists the blocks. Run init app first. Existing files are never
  overwritten.

  --app <dir>     The app router folder (default: app/ or src/app/, whichever exists)
  --dry-run       Print what would be written and write nothing

init mcp
  Connects ${MCP_ENDPOINT} for this project, so every agent session opened
  in it can look up exact props and tokens and check the code it writes.
  Writes .mcp.json (Claude Code), and .cursor/mcp.json or .vscode/mcp.json
  when the project has that folder. An existing config gains the one
  entry and keeps the rest. No key is needed.

  --dry-run       Print what would be written and write nothing

  --help          Show this message

The list of skills is at ${MANIFEST_URL}`;

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

async function get(url) {
  let response;
  try {
    /* A stalled connection would otherwise hang the command with no word. */
    response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  } catch (error) {
    const why = error?.name === 'TimeoutError' ? `no answer in ${FETCH_TIMEOUT_MS / 1000}s` : (error?.message ?? error);
    fail(`could not reach ${url} (${why}). Check your network and retry.`);
  }
  if (!response.ok) {
    fail(`${url} answered ${response.status}. The site may be mid-deploy; retry in a minute.`);
  }
  return response.text();
}

/** The manifest's skills, with every name and path checked before use. */
async function readManifest() {
  let manifest;
  try {
    manifest = JSON.parse(await get(MANIFEST_URL));
  } catch {
    fail(`${MANIFEST_URL} is not valid JSON. The site may be mid-deploy; retry in a minute.`);
  }
  const skills = manifest?.skills;
  if (!Array.isArray(skills) || skills.length === 0) {
    fail(`${MANIFEST_URL} lists no skills. Update the package (npm install ${PACKAGE_NAME}@latest) and retry.`);
  }
  const segment = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
  for (const skill of skills) {
    const filesOk =
      Array.isArray(skill?.files) &&
      skill.files.length > 0 &&
      skill.files.every(
        (file) => typeof file === 'string' && file.split('/').every((part) => segment.test(part))
      );
    if (typeof skill?.name !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(skill.name) || !filesOk) {
      fail(`${MANIFEST_URL} holds an entry this command will not write to disk. Nothing was installed.`);
    }
  }
  return skills;
}

async function init({ only, dir, out }) {
  const skills = await readManifest();
  const wanted = only ?? (out ? SKILL_NAME : null);
  const selected = wanted ? skills.filter((skill) => skill.name === wanted) : skills;
  if (selected.length === 0) {
    fail(`no skill named "${wanted}". Available: ${skills.map((skill) => skill.name).join(', ')}.`);
  }
  for (const skill of selected) {
    const target = out ?? join(dir, skill.name);
    for (const file of skill.files) {
      const text = await get(`${SITE_ORIGIN}/skill/${skill.name}/${file}`);
      const path = join(target, ...file.split('/'));
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
      console.log(`▸ ${path}`);
    }
  }
  const names = selected.map((skill) => skill.name).join(', ');
  console.log(
    selected.length === 1
      ? `✓ Agent skill installed: ${names}. Skill-capable agents load it automatically.`
      : `✓ ${selected.length} agent skills installed: ${names}. Skill-capable agents load them automatically.`
  );
  if (!wanted && !existsSync(STARTER_FILE)) {
    writeFileSync(STARTER_FILE, await get(`${SITE_ORIGIN}/${STARTER_FILE}`));
    console.log(`▸ ${STARTER_FILE} (the same rules, for agents that read this file)`);
  }
  if (out) {
    console.log(`\n--out is deprecated. Use --dir to choose the folder that holds the skill folders.`);
  }
  console.log(`\nFor on-demand lookups too, connect the MCP endpoint for this project:`);
  console.log(`  npx ${PACKAGE_NAME} init mcp`);
}

function initMcp({ dryRun }) {
  let changed = 0;
  for (const config of MCP_CONFIGS.filter((c) => c.when())) {
    const path = resolve(config.file);
    const shown = relative(process.cwd(), path);
    const entryText = JSON.stringify({ [config.key]: { [MCP_SERVER_NAME]: config.entry } }, null, 2);
    let data = {};
    if (existsSync(path)) {
      try {
        data = JSON.parse(readFileSync(path, 'utf8'));
      } catch {
        data = null;
      }
      if (data === null || typeof data !== 'object' || Array.isArray(data)) {
        console.log(`· ${shown} is not plain JSON, left as it is. Add this entry to it (${config.label}):`);
        console.log(entryText.replace(/^/gm, '    '));
        continue;
      }
      if (data[config.key]?.[MCP_SERVER_NAME]) {
        console.log(`· ${shown} already lists ${MCP_SERVER_NAME}, left as it is`);
        continue;
      }
    }
    const servers = data[config.key] && typeof data[config.key] === 'object' ? data[config.key] : {};
    data[config.key] = { ...servers, [MCP_SERVER_NAME]: config.entry };
    if (!dryRun) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
    }
    changed += 1;
    console.log(`${dryRun ? '○' : '▸'} ${shown} (${config.label})`);
  }
  console.log(
    dryRun
      ? `\n✓ Dry run: ${changed} MCP config${changed === 1 ? '' : 's'} would gain ${MCP_SERVER_NAME}.`
      : changed === 0
        ? `\n· ${MCP_SERVER_NAME} is already connected wherever this project configures MCP.`
        : `\n✓ MCP connected: ${MCP_ENDPOINT} as ${MCP_SERVER_NAME}, in ${changed} config${changed === 1 ? '' : 's'}.`
  );
  console.log(`\nNext:`);
  console.log(`  1. Start a new agent session in this project: clients load MCP servers when a session starts.`);
  console.log(`     Claude Code asks once to approve a server from .mcp.json; approve ${MCP_SERVER_NAME}.`);
  console.log(`  2. Commit the config, so everyone who opens the project has it.`);
  console.log(`  Another client: give it ${MCP_ENDPOINT} as an HTTP server (${SITE_ORIGIN}/docs/get-started#agent-quickstart).`);
}

/** Every template file under `base`, as a path relative to it (forward slashes). */
function templateFiles(base = TEMPLATES_DIR, dir = base) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...templateFiles(base, full));
    else out.push(relative(base, full).split('\\').join('/'));
  }
  return out.sort();
}

/** The app router folder: the one passed, else app/ or src/app/, whichever exists. */
function findAppDir(app) {
  const appDir = app ?? ['app', join('src', 'app')].map((d) => resolve(d)).find((d) => existsSync(d));
  if (!appDir) {
    fail('no app/ or src/app/ folder found. Run this inside a Next.js app router project, or pass --app <dir>.');
  }
  return appDir;
}

/** The page at `/`, whatever it is written in, or null. */
const homePage = (appDir) => ['page.tsx', 'page.jsx', 'page.js'].map((file) => join(appDir, file)).find((file) => existsSync(file)) ?? null;

const STARTER_WORDS = /^To get started, edit the page\.(tsx|jsx|js) ?file\. Looking for a starting point or more instructions\? Head over to Templates or the Learning center\. Deploy Now Documentation$/;

/**
 * Whether a page is the one create-next-app writes and nobody has touched: it
 * says exactly what that page says, not a word more or less, with its links and
 * nothing else imported. Anything short of that is a page someone wrote, and is
 * left alone.
 */
function isStarterPage(file) {
  const text = readFileSync(file, 'utf8');
  /* What it says: the markup between its return's brackets, without the tags. */
  const words = (/return \(([\s\S]*)\);/.exec(text)?.[1] ?? '').replace(/<[^>]*>/g, ' ').replace(/\{" "\}/g, ' ').replace(/\s+/g, ' ').trim();
  const imports = [...text.matchAll(/^import\s.*?from\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]);
  return (
    STARTER_WORDS.test(words) &&
    text.includes('utm_source=create-next-app') &&
    imports.every((from) => from === 'next/image' || from === './page.module.css')
  );
}

/* create-next-app's root layout with its spaces taken out, with Tailwind or without. */
const STARTER_LAYOUT =
  /^importtype\{Metadata\}from"next";import\{Geist,Geist_Mono\}from"next\/font\/google";import"\.\/globals\.css";constgeistSans=Geist\(\{variable:"--font-geist-sans",subsets:\["latin"\],?\}\);constgeistMono=Geist_Mono\(\{variable:"--font-geist-mono",subsets:\["latin"\],?\}\);exportconstmetadata:Metadata=\{title:"CreateNextApp",description:"Generatedbycreatenextapp",?\};exportdefaultfunctionRootLayout\(\{children,?\}:(LayoutProps<"\/">|Readonly<\{children:React\.ReactNode;?\}>|\{children:React\.ReactNode;?\})\)\{return\(<htmllang="en"(className=(\{`[^`]*`\}|"[^"]*"))?><body(className=(\{`[^`]*`\}|"[^"]*"))?>\{children\}<\/body><\/html>\);\}$/;

/** Whether a root layout is the one create-next-app writes, whole and untouched. One changed anywhere is someone's own. */
const isStarterLayout = (text) => STARTER_LAYOUT.test(text.replace(/\s+/g, ''));

/** Whether a layout already carries metadata of its own, rather than create-next-app's. */
const hasOwnMetadata = (text) => /export\s+(const\s+metadata|(async\s+)?function\s+generateMetadata|const\s+generateMetadata)\b/.test(text) && !/Create Next App/i.test(text);

/** The project's own name in words, from its package.json: "corner-shop" is "Corner shop". */
function projectName() {
  try {
    const words = String(JSON.parse(readFileSync(resolve('package.json'), 'utf8')).name ?? '').replace(/^@[^/]+\//, '').replace(/[^A-Za-z0-9]+/g, ' ').trim();
    return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Your app';
  } catch {
    return 'Your app';
  }
}

/**
 * Writes every template under `base` (or only `files`, paths relative to
 * it) that does not exist yet; returns what was written and skipped.
 */
function scaffold(base, appDir, dryRun, files = templateFiles(base), targetOf = (file) => file) {
  const written = [];
  const skipped = [];
  for (const file of files) {
    const dest = destinationFor(targetOf(file), appDir);
    /* A page `init app --ai` already wrote in its (app) group is this page: a second one at the same address breaks the build. */
    const page = /^app\/([^/(]+)\//.exec(targetOf(file))?.[1];
    const grouped = page && page !== 'api' && base !== FRAMEWORK_DIR ? join(appDir, '(app)', page) : null;
    /* The app's first page: a page someone wrote at `/` stands, and create-next-app's own makes way for it. */
    const home = targetOf(file) === 'app/(app)/page.tsx' ? homePage(appDir) : null;
    if (home && !isStarterPage(home)) {
      skipped.push(home);
      continue;
    }
    if (home) {
      if (!dryRun) rmSync(home);
      console.log(`${dryRun ? '○' : '▸'} ${relative(process.cwd(), home)} (create-next-app's placeholder, taken out for the page below)`);
    }
    /* And the other way round: a block added first keeps its page, and the (app) group gets none beside it. */
    const inGroup = /^app\/\(app\)\/([^/]+)\//.exec(targetOf(file))?.[1];
    const standing = [grouped, inGroup ? join(appDir, inGroup) : null].find((dir) => dir && existsSync(dir));
    if (standing) {
      skipped.push(standing);
      continue;
    }
    if (existsSync(dest)) {
      skipped.push(dest);
      continue;
    }
    if (!dryRun) {
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, readFileSync(join(base, ...file.split('/'))));
    }
    written.push(dest);
    console.log(`${dryRun ? '○' : '▸'} ${relative(process.cwd(), dest)}`);
  }
  for (const dest of new Set(skipped)) {
    console.log(`· ${relative(process.cwd(), dest)} exists, left as it is`);
  }
  return { written, skipped };
}

/**
 * `init app --ai`: the whole app on rift-ds/app, from three sets of templates
 * that meet in one project. The framework's own files come first, so its chat
 * route and mount take the plain chat's place.
 */
function initAi(appDir, dryRun) {
  const own = templateFiles(FRAMEWORK_DIR);
  const taken = new Set(own);
  const chat = templateFiles(TEMPLATES_DIR).filter((file) => !isActionsOnly(file) && !taken.has(file));
  const parts = [scaffold(FRAMEWORK_DIR, appDir, dryRun, own), scaffold(TEMPLATES_DIR, appDir, dryRun, chat), scaffold(BLOCKS_DIR, appDir, dryRun, FRAMEWORK_BLOCK_FILES)];
  return { written: parts.flatMap((part) => part.written), skipped: parts.flatMap((part) => part.skipped) };
}

/** `init feature <name>`: one feature's file and pages, and its line in features/index.ts. */
function initFeature({ name, one, app, dryRun }) {
  if (!name || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) fail('name the feature in lowercase words joined by hyphens, in the plural: npx ' + PACKAGE_NAME + ' init feature orders');
  const appDir = findAppDir(app);
  const index = destinationFor('features/index.ts', appDir);
  const shown = (path) => relative(process.cwd(), path);
  if (!existsSync(index)) fail(`${shown(index)} is not there. Run npx ${PACKAGE_NAME} init app --ai first.`);
  const text = readFileSync(index, 'utf8');
  if (!text.includes('// rift:imports') || !text.includes('// rift:features')) fail(`${shown(index)} has lost its "// rift:imports" and "// rift:features" lines, which say where a feature goes. Put them back, or add the feature by hand.`);
  if (text.includes(`'./${name}'`)) fail(`${shown(index)} already has ${name}.`);
  const single = one ?? (name.endsWith('ies') ? `${name.slice(0, -3)}y` : name.replace(/s$/, ''));
  if (!/^[a-z][a-z0-9-]*$/.test(single)) fail('--one takes a lowercase word.');
  const camel = name.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase());
  const spaced = (word) => word.replace(/-/g, ' ');
  const title = (word) => spaced(word).charAt(0).toUpperCase() + spaced(word).slice(1);
  /* An id that starts with a digit or a reserved word would not compile as a name. */
  const variable = ['new', 'class', 'default', 'delete', 'export', 'import', 'return', 'app'].includes(camel) ? `${camel}Feature` : camel;
  const fill = (template) =>
    template.replaceAll('__VAR__', variable).replaceAll('__ID__', name).replaceAll('__ONE_ID__', single).replaceAll('__ONE__', spaced(single)).replaceAll('__MANY__', spaced(name)).replaceAll('__TITLE__', title(name)).replaceAll('__ONE_TITLE__', title(single));
  /* A prompt is one chip and a longer one is dropped by the chat (SUGGESTION_MAX_CHARS), so a long name writes none that would be. */
  const fits = (text) => text.split('\n').filter((line) => (line.match(/^\s*\{ say: '([^']*)'/)?.[1].length ?? 0) <= 30).join('\n');
  const templates = join(TEMPLATES_ROOT, 'feature');
  const files = { 'feature.ts.txt': `features/${name}.ts`, 'page.tsx.txt': `app/(app)/${name}/page.tsx`, 'record.tsx.txt': `app/(app)/${name}/[id]/page.tsx` };
  for (const [from, to] of Object.entries(files)) {
    const dest = destinationFor(to, appDir);
    if (existsSync(dest)) {
      console.log(`· ${shown(dest)} exists, left as it is`);
      continue;
    }
    if (!dryRun) {
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, fits(fill(readFileSync(join(templates, from), 'utf8'))));
    }
    console.log(`${dryRun ? '○' : '▸'} ${shown(dest)}`);
  }
  if (!dryRun)
    writeFileSync(
      index,
      text
        .replace('// rift:imports', `import { ${variable} } from './${name}';\n// rift:imports`)
        .replace(/^([ \t]*)\/\/ rift:features/m, `$1${variable},\n$1// rift:features`)
    );
  console.log(`${dryRun ? '○' : '▸'} ${shown(index)} (added ${name})`);
  console.log(dryRun ? `\n✓ Dry run: nothing written.` : `\n✓ ${title(name)} is in the app: its page at /${name}, its nav row, its permissions, the chat, MCP and the activity log.`);
  console.log(`\nNext: open features/${name}.ts and say what each one holds, what can be done to it, and in prompts what the chat offers (30 characters each at most). Nothing else needs a change.`);
}

function initApp({ app, dryRun, ai }) {
  if (!existsSync(APP_TEMPLATES_DIR)) {
    fail('this copy carries no app templates: run the published bin (npx ' + PACKAGE_NAME + ' init app).');
  }
  const appDir = findAppDir(app);
  const base = scaffold(APP_TEMPLATES_DIR, appDir, dryRun);
  const more = ai ? initAi(appDir, dryRun) : { written: [], skipped: [] };
  const written = [...base.written, ...more.written];
  const skipped = [...base.skipped, ...more.skipped];
  console.log(
    dryRun
      ? `\n✓ Dry run: ${written.length} files would be written, ${skipped.length} left alone.`
      : `\n✓ App set up: ${written.length} files written, ${skipped.length} left alone.`
  );
  const rift = relative(appDir, join(dirname(appDir), 'components', 'rift')).split('\\').join('/');
  const layoutFile = relative(process.cwd(), join(appDir, 'layout.tsx'));
  /* Metadata someone wrote is theirs. With none, or create-next-app's, the layout carries the app's own. */
  const layoutNow = ['layout.tsx', 'layout.jsx', 'layout.js'].map((file) => join(appDir, file)).find((file) => existsSync(file));
  const kept = Boolean(layoutNow) && hasOwnMetadata(readFileSync(layoutNow, 'utf8'));
  const title = `'${projectName()}'`;
  const layout = [];
  for (const line of [
    `import type { Metadata } from 'next';`,
    `import '${PACKAGE_NAME}/tokens/tokens.css';`,
    `import '${PACKAGE_NAME}/tokens/base.css';`,
    `import '${rift}/font.css';`,
    `import { riftFont } from '${rift}/font';`,
    `import { ColorModeScript } from '${rift}/ColorModeScript';`,
    `import { RiftRoot } from '${rift}/RiftRoot';`,
    ``,
    `/* Your app's name and what it is for: the browser tab, search results and shared links show them. */`,
    `export const metadata: Metadata = {`,
    `  title: 'Your app',`,
    `  description: 'What it is for, in one sentence.',`,
    `};`,
    ``,
    `export default function RootLayout({ children }: { children: React.ReactNode }) {`,
    `  return (`,
    `    <html lang="en" className={riftFont.variable} suppressHydrationWarning>`,
    `      <head>`,
    `        <ColorModeScript />`,
    `      </head>`,
    `      <body>`,
    `        <RiftRoot>{children}</RiftRoot>`,
    `      </body>`,
    `    </html>`,
    `  );`,
    `}`,
  ]) {
    layout.push(line);
  }
  const text = layout.join('\n');
  /* The framework's app names itself once, in features/index.ts, so its title is read from there. */
  const named = ai
    ? text.replace(`import type { Metadata } from 'next';`, `import type { Metadata, Viewport } from 'next';`).replace(`\n\n/* Your app's`, `\nimport { app } from '${relative(appDir, join(dirname(appDir), 'features')).split('\\').join('/')}';\n\n/* Your app's`).replace(`'Your app'`, 'app.name').replace(`\nexport default`, `\n/* On a phone the chat ends above the keyboard. */\nexport const viewport: Viewport = { interactiveWidget: 'resizes-content' };\n\nexport default`)
    : text.replace(`'Your app'`, () => title);
  const shown = kept ? named.replace(/\/\* Your app's[\s\S]*?\n};\n\n/, '').replace(/^import type \{ Metadata(, Viewport)? \} from 'next';\n/, ai ? `import type { Viewport } from 'next';\n` : '').replace(/\nimport \{ app \} from .*/, '') : named;
  const current = layoutNow ? readFileSync(layoutNow, 'utf8') : '';
  if (layoutNow?.endsWith('.tsx') && isStarterLayout(current)) {
    if (!dryRun) writeFileSync(layoutNow, `${shown}\n`);
    console.log(`${dryRun ? '○' : '▸'} ${layoutFile} (in place of create-next-app's own, which nobody had changed)`);
    console.log(`\nWrite your app's own ${ai ? 'description' : 'title and description'} in its metadata.`);
  } else if (/\bRiftRoot\b/.test(current)) {
    console.log(`· ${relative(process.cwd(), layoutNow)} already uses RiftRoot, left as it is`);
  } else {
    console.log(
      kept
        ? `\nNext, make your root layout (${layoutFile}) this, and keep the metadata it exports now:\n`
        : `\nNext, make your root layout (${layoutFile}) this, with your app's own ${ai ? 'description' : 'title and description'}:\n`
    );
    for (const line of shown.split('\n')) console.log(line ? `  ${line}` : '');
    console.log(`\nIf the layout imports a globals.css from create-next-app, drop that import (or empty the file):`);
    console.log(`its body colours and font would cover the library's.`);
  }
  console.log(`\nPick a shipped theme before the first screen: the base theme is a neutral starting point, not a look.`);
  console.log(`Import ${PACKAGE_NAME}/tokens/presets/<id>.css after tokens.css and set data-brand="<id>" on <html>.`);
  console.log(`Compare them at ${SITE_ORIGIN}/playground.`);
  console.log(`A shipped theme brings its own faces: once you pick one, drop the layout's font.css and riftFont lines, or the app ships a font it never shows.`);
  console.log(`A project with a theme.css from the playground already has its look: skip this, and follow that file's own steps for the font.`);
  if (ai) {
    const missing = CHAT_PEERS.filter((peer) => peer !== 'recharts' && !existsSync(resolve('node_modules', ...peer.split('/'))));
    const home = homePage(appDir);
    const theirs = home && !(dryRun && isStarterPage(home));
    const steps = [
      ...(missing.length ? [`Install what the chat and the store import:\n       npm install ${missing.join(' ')}`] : []),
      theirs
        ? `Start the app (npm run dev) and open /products: ${relative(process.cwd(), home)} is yours and was left as it is, so / still shows it.\n     It runs on sample records and a scripted chat, with no key.`
        : `Start the app (npm run dev) and open /. It runs on sample records and a scripted chat, with no key.`,
      `Name it: name in features/index.ts is the sidebar's, the first page's and the browser tab's.`,
      `Add your own: npx ${PACKAGE_NAME} init feature orders. Its page, permissions, chat, MCP and activity come with it.\n     Products is a sample to read and copy. With a feature of your own in, take it out: its two lines in\n     features/index.ts, features/products.ts and the products folder under ${relative(process.cwd(), join(appDir, '(app)'))}.\n     This is the whole app, with its own frame: init app without --ai and init block app-shell or dashboard are the other way to start, not a next step.`,
      `Let an agent such as Claude use this app: open Permissions, press Connect an agent, and run the command it shows.\n     (init mcp connects ${PACKAGE_NAME}'s documentation, not this app.)`,
      `Optional, a real model: Anthropic's Claude on your own key (other providers are not supported yet). Copy .env.chat.example into .env.local with ANTHROPIC_API_KEY, CHAT_ENABLED=true and NEXT_PUBLIC_CHAT_DEMO=false.\n     The chat then answers anyone who can open the app, signed in or not. Before you put it online you can add your sign-in to\n     the routes in app/api/chat, and turn on the usage limits with the Redis variables in the same file.`,
      `Before you deploy, open server/app.ts: say who is signed in, and where records live. Until then npm start and a deployed app show nobody the records.`,
    ];
    console.log(`\nThen:`);
    steps.forEach((step, index) => console.log(`  ${index + 1}. ${step}`));
    console.log(`How it works: ${SITE_ORIGIN}/docs/agents#app`);
    return;
  }
  console.log(`\nThen add a first page: npx ${PACKAGE_NAME} init block dashboard (no name lists them).`);
  console.log(`Setup and theming: ${SITE_ORIGIN}/docs/get-started`);
}

/**
 * Where a template lands. `app/**` goes into the app router folder,
 * `components/**`, `features/**` and `server/**` beside it (src/components when the app is src/app), and
 * the env example at the project root.
 */
function destinationFor(file, appDir) {
  if (file.startsWith('app/')) return join(appDir, ...file.slice('app/'.length).split('/'));
  if (/^(components|features|server)\//.test(file)) return join(dirname(appDir), ...file.split('/'));
  return join(process.cwd(), ...file.split('/'));
}

/**
 * Whether the project's .gitignore would hide the scaffolded env example:
 * a `.env*`-style rule with no `!.env.chat.example` exception after it.
 * create-next-app writes `.env*`, so a fresh app's example never reaches
 * a commit unless the scaffold says so.
 */
function ignoresEnvExample() {
  const gitignore = resolve('.gitignore');
  if (!existsSync(gitignore)) return false;
  let ignored = false;
  for (const raw of readFileSync(gitignore, 'utf8').split('\n')) {
    const line = raw.trim();
    if (line === '.env*' || line === '.env.*' || line === '.env.chat.example') ignored = true;
    if (line === '!.env.chat.example' || line === '!.env*.example' || line === '!.env.*.example') ignored = false;
  }
  return ignored;
}

function initChat({ app, dryRun, actions }) {
  if (!existsSync(TEMPLATES_DIR)) {
    fail('this copy carries no chat templates: run the published bin (npx ' + PACKAGE_NAME + ' init chat).');
  }
  const appDir = findAppDir(app);
  const all = templateFiles(TEMPLATES_DIR);
  const plainName = (file) => file.replace(ACTIONS_VARIANT, '');
  /* With --actions, a variant replaces its plain file and the proposals are added; without it, neither is written. */
  const replaced = new Set(actions ? all.filter((file) => ACTIONS_VARIANT.test(file)).map(plainName) : []);
  const files = all.filter((file) => (actions ? !replaced.has(file) : !isActionsOnly(file)));
  const { written, skipped } = scaffold(TEMPLATES_DIR, appDir, dryRun, files, plainName);

  console.log(
    dryRun
      ? `\n✓ Dry run: ${written.length} files would be written, ${skipped.length} left alone.`
      : `\n✓ Chat scaffolded: ${written.length} files written, ${skipped.length} left alone.`
  );
  console.log(`\nNext:`);
  /* The actions mount plays no demo, so it needs no recharts. */
  const peers = actions ? CHAT_PEERS.filter((peer) => peer !== 'recharts') : CHAT_PEERS;
  console.log(`  1. Install the peers the chat imports:\n       npm install ${peers.join(' ')}`);
  console.log(
    `  2. Put your pages inside the mount in your root layout, <ChatMount>{children}</ChatMount>:\n` +
      `       import { ChatMount } from '${relative(appDir, join(dirname(appDir), 'components', 'chat', 'ChatMount')).split('\\').join('/')}';`
  );
  console.log(
    actions
      ? `  3. Copy .env.chat.example into .env.local and set ANTHROPIC_API_KEY and CHAT_ENABLED=true: the\n` +
          `     propose-and-confirm mount talks to the route, with no scripted demo. Then replace the sample\n` +
          `     records and applyPlan in components/chat/proposals/ with your own. The key is for Anthropic's Claude;\n` +
          `     other providers are not supported yet.`
      : `  3. Copy .env.chat.example into .env.local. With NEXT_PUBLIC_CHAT_DEMO=true the widget plays a scripted\n` +
          `     conversation and needs no key; to go live, set NEXT_PUBLIC_CHAT_DEMO=false,\n` +
          `     ANTHROPIC_API_KEY and CHAT_ENABLED=true. The key is your own, for\n` +
          `     Anthropic's Claude; other providers are not supported yet.`
  );
  if (ignoresEnvExample()) {
    console.log(
      `     Your .gitignore ignores .env* (create-next-app's default), so git will not see the example.\n` +
        `     Commit it on purpose with: git add -f .env.chat.example`
    );
  }
  console.log(
    `  4. Your layout's viewport should set interactiveWidget: "resizes-content", so the phone takeover ends above the keyboard.`
  );
  console.log(`\nHow to add it, the protocol and the server options: ${SITE_ORIGIN}/docs/agents#chat`);
  console.log(`Every prop: ${SITE_ORIGIN}/components/${CHAT_SLUG}`);
}

function initBlock({ name, app, dryRun }) {
  const registryFile = join(BLOCKS_DIR, 'registry.json');
  if (!existsSync(registryFile)) {
    fail('this copy carries no blocks: run the published bin (npx ' + PACKAGE_NAME + ' init block).');
  }
  const { blocks: all } = JSON.parse(readFileSync(registryFile, 'utf8'));
  /* The catalogue is what is listed. A block outside it is documented on a page of its own or deprecated, and still added by name. */
  const blocks = all.filter((block) => block.category);
  if (!name) {
    console.log('Blocks:\n');
    const width = Math.max(...blocks.map((block) => block.name.length));
    for (const block of blocks) console.log(`  ${block.name.padEnd(width)}  ${block.description}`);
    console.log(`\nAdd one with: npx ${PACKAGE_NAME} init block <name>`);
    console.log(`See them: ${SITE_ORIGIN}/blocks`);
    return;
  }
  const block = all.find((b) => b.name === name || b.aliases?.includes(name));
  if (!block) {
    fail(`no block named "${name}". The blocks: ${blocks.map((b) => b.name).join(', ')}.`);
  }
  const appDir = findAppDir(app);
  const { written, skipped } = scaffold(BLOCKS_DIR, appDir, dryRun, block.files);
  /* A page that reads the app has nothing to show, and says so as an error, until the app's route is there. */
  const readsApp = block.files.some((file) => readFileSync(join(BLOCKS_DIR, ...file.split('/')), 'utf8').includes(`${PACKAGE_NAME}/app/client`));
  /* The first page added is what the app opens on, in place of create-next-app's own. A page someone wrote at `/` stands. */
  const home = homePage(appDir);
  const opens = !readsApp && home !== null && isStarterPage(home) && block.files.includes(`app${block.route}/page.tsx`);
  if (opens) {
    if (!dryRun) {
      rmSync(home);
      writeFileSync(join(appDir, 'page.tsx'), `/* The app opens on its ${block.label.toLowerCase()} page. Write a page of your own here whenever you like. */\nexport { default } from '.${block.route}/page';\n`);
    }
    console.log(`${dryRun ? '○' : '▸'} ${relative(process.cwd(), join(appDir, 'page.tsx'))} (shows ${block.route}, in place of create-next-app's placeholder)`);
  }
  console.log(
    dryRun
      ? `\n✓ Dry run: ${written.length} files would be written, ${skipped.length} left alone.`
      : written.length === 0
        ? `\n· ${block.label} block already in place: 0 files written, ${skipped.length} left alone.`
        : `\n✓ ${block.label} block added: ${written.length} files written, ${skipped.length} left alone.`
  );
  console.log(`\nNext:`);
  console.log(`  1. If you have not, run npx ${PACKAGE_NAME} init app, and check your root layout uses RiftRoot,`);
  console.log(`     so the tokens, the base sheet, the font and the colour mode are in place.`);
  if (block.peers) console.log(`     This block also needs: npm install ${block.peers.join(' ')}`);
  console.log(`  2. Open ${opens ? '/ or ' : ''}${block.route} in your dev server. The files are yours: rename, restyle and grow them.`);
  if (readsApp && !existsSync(join(appDir, 'api', 'app', 'route.ts'))) {
    console.log(`     It reads your app's own records and changes, which this project has none of yet: npx ${PACKAGE_NAME} init app --ai adds them.`);
  }
  if (block.deprecated) console.log(`  The ${block.label} block is deprecated: it still works, and gets no further changes.`);
  if (block.category) console.log(`  3. It runs on sample data. What to connect: ${SITE_ORIGIN}/blocks/${block.name}`);
}

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h') || args.length === 0) {
  console.log(USAGE);
  process.exit(args.length === 0 ? 1 : 0);
}
if (args[0] !== 'init') {
  fail(`unknown command "${args[0]}"\n\n${USAGE}`);
}
if (SITE_ORIGIN.startsWith('__')) {
  fail(`this copy was not built: run the published bin (npx ${PACKAGE_NAME} init).`);
}
/** The value after a flag, or undefined when the flag is absent. */
function option(flag, what) {
  const at = args.indexOf(flag);
  if (at === -1) return undefined;
  const value = args[at + 1];
  if (!value || value.startsWith('--')) fail(`${flag} needs ${what}`);
  return value;
}

/*
 * A flag this command does not know is refused, never ignored: a mistyped
 * --dry-run would otherwise write the files it was asked only to list.
 */
const VALUE_FLAGS = ['--app', '--skill', '--dir', '--out', '--one'];
const BOOLEAN_FLAGS = ['--dry-run', '--actions', '--ai'];
const unknownFlag = args.find(
  (arg) => arg.startsWith('-') && !VALUE_FLAGS.includes(arg) && !BOOLEAN_FLAGS.includes(arg)
);
if (unknownFlag) fail(`unknown option "${unknownFlag}"\n\n${USAGE}`);
/** What follows the init target, less every flag and the value a flag takes. */
const positionals = args.slice(2).filter((arg, at, rest) => !arg.startsWith('-') && !VALUE_FLAGS.includes(rest[at - 1]));

if (args[1] === 'chat' || args[1] === 'app' || args[1] === 'block' || args[1] === 'feature') {
  const appFlag = option('--app', 'a directory');
  const scaffoldArgs = { app: appFlag ? resolve(appFlag) : undefined, dryRun: args.includes('--dry-run') };
  if (args[1] === 'chat') initChat({ ...scaffoldArgs, actions: args.includes('--actions') });
  else if (args[1] === 'app') initApp({ ...scaffoldArgs, ai: args.includes('--ai') });
  else if (args[1] === 'feature') initFeature({ ...scaffoldArgs, name: positionals[0], one: option('--one', 'a word') });
  else initBlock({ ...scaffoldArgs, name: positionals[0] });
} else if (args[1] === 'mcp') {
  if (positionals.length > 0) fail(`init mcp takes no name\n\n${USAGE}`);
  initMcp({ dryRun: args.includes('--dry-run') });
} else {
  if (args[1] && !args[1].startsWith('--')) fail(`unknown init target "${args[1]}"\n\n${USAGE}`);
  const only = option('--skill', 'a skill name');
  const dirFlag = option('--dir', 'a directory');
  const outFlag = option('--out', 'a directory');
  if (dirFlag && outFlag) fail('use --dir or --out, not both');
  await init({
    only,
    dir: dirFlag ? resolve(dirFlag) : DEFAULT_DIR,
    out: outFlag ? resolve(outFlag) : undefined,
  });
}
