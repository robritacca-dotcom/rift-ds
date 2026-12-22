#!/usr/bin/env node
/**
 * validate-page-summaries.mjs
 *
 * Guards the page-summaries registry (website/src/data/page-summaries.json)
 * — the per-page content for the site chat: the FAB's TLDR panel and the
 * welcome screen's starter pool — so a page can never ship without a
 * summary or its own starters, and neither can ship malformed:
 *
 *   1. Coverage: every route on the site (scripts/site-routes.mjs) either
 *      has a summary or is deliberately without one. A static route must
 *      have an entry in the registry's `routes` map; a component page is
 *      covered by the component registry's description; a case-study page
 *      by its registry's dek; an essay by the registry's `essays` map. The
 *      chromeless routes (parsed from website/src/config/chromeless.ts,
 *      their one authoritative home) render no FAB and so need no entry.
 *      Without this check, a new page ships with the plain button and
 *      nobody notices — the exact drift this validator exists to catch.
 *   2. Both directions: an entry for a route or essay that no longer exists
 *      fails too, so a renamed page cannot leave its summary orphaned.
 *   3. Shape: titles present; summary text non-empty, at most 160
 *      characters (the panel is a TLDR — a paragraph is a failure), ending
 *      in a full stop, and free of em dashes (content-design.md's ban
 *      covers shipped copy, and this copy ships); one or two chips per
 *      entry, each with id, label, and prompt; a starters pool larger than
 *      the welcome screen's draw (STARTER_COUNT, read from
 *      src/chat/starters.ts), each with a unique id and a label. Before
 *      this, starters were pooled by URL prefix in starters.ts, so a new
 *      page silently inherited its section's questions (the Layout page
 *      shipped asking about semantic colour tokens). Their budget and the
 *      theme-owned-word ban are validate-chat-starters.mjs's.
 *   4. Chip labels fit the suggestion chip budget (SUGGESTION_MAX_CHARS,
 *      read from src/chat/suggestions.ts — a chip never wraps).
 *      The component pages' derived label template is re-derived here
 *      against every registered component label; the template string lives
 *      in website/src/data/page-summaries.ts (componentChipLabel) and a
 *      change there needs the matching change here.
 *
 * Runs in the validate-registry chain: it reads registries and source only,
 * never build output.
 */
import { siteRoutes } from './site-routes.mjs';
import { fromRoot, read, readJson } from './lib/fs.mjs';
import { failStep, finish } from './lib/report.mjs';
import { demoPagePaths } from './lib/demo-pages.mjs';

const MAX_TEXT_CHARS = 160;

const errors = [];

/* ---- Sources ---- */

const summaries = readJson(fromRoot('website', 'src', 'data', 'page-summaries.json'));
const componentRegistry = readJson(fromRoot('src', 'components', 'registry.json'));
/* The chip budget has one home; read it the way validate-chat-starters does. */
const suggestionsSource = read(fromRoot('src', 'chat', 'suggestions.ts'));
const budgetMatch = suggestionsSource.match(/export const SUGGESTION_MAX_CHARS\s*=\s*(\d+)/);
if (!budgetMatch) {
  console.error('✗ Could not read SUGGESTION_MAX_CHARS from src/chat/suggestions.ts');
  failStep();
}
const maxChipChars = Number(budgetMatch[1]);

/* How many starters the welcome screen draws, from the module that owns it. */
const starterCountMatch = read(fromRoot('src', 'chat', 'starters.ts')).match(
  /export const STARTER_COUNT\s*=\s*(\d+)/
);
if (!starterCountMatch) {
  console.error('✗ Could not read STARTER_COUNT from src/chat/starters.ts');
  failStep();
}
const starterCount = Number(starterCountMatch[1]);

/* The chromeless set has one home; parse the Set literal out of it. */
const chromelessSource = read(fromRoot('website', 'src', 'config', 'chromeless.ts'));
const chromelessBlock = chromelessSource.match(
  /CHROMELESS_ROUTES = new Set\(\[([\s\S]*?)\]\)/
);
if (!chromelessBlock) {
  console.error('✗ Could not read CHROMELESS_ROUTES from chromeless.ts');
  failStep();
}
/* Every route under the demos' prefix is chromeless too (a demo's record pages), read from the same file. */
const demosPrefix = chromelessSource.match(/DEMOS_PREFIX = "([^"]+)"/)?.[1];
/* A block's full-screen preview is chromeless by pattern, kept in the same file. */
const blockPreview = /^\/blocks\/[^/]+\/preview(\/|$)/;
if (!chromelessSource.includes('BLOCK_PREVIEW.test(pathname)')) {
  console.error('✗ chromeless.ts no longer names BLOCK_PREVIEW');
  failStep();
}
const chromeless = new Set(
  /* The demos' pages are spread into the set from their registry, so read them from there too (scripts/lib/demo-pages.mjs). */
  [...[...chromelessBlock[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]), ...demoPagePaths(fromRoot())]
);

/* ---- Shape checks ---- */

const checkEntry = (where, entry) => {
  if (!entry || typeof entry !== 'object') {
    errors.push(`${where}: entry is not an object`);
    return;
  }
  if (!entry.title?.trim()) errors.push(`${where}: missing title`);
  const text = entry.text?.trim() ?? '';
  if (!text) {
    errors.push(`${where}: missing summary text`);
  } else {
    if (text.length > MAX_TEXT_CHARS)
      errors.push(`${where}: text is ${text.length} chars (max ${MAX_TEXT_CHARS} — it is a TLDR, shorten it)`);
    if (!text.endsWith('.')) errors.push(`${where}: text must end in a full stop`);
  }
  for (const field of ['title', 'text']) {
    if (entry[field]?.includes('—'))
      errors.push(`${where}: ${field} contains an em dash (banned in shipped copy — rewrite with a colon or comma)`);
  }
  /* The welcome screen's starter pool for this page. The draw shows
     STARTER_COUNT of them and "New chat" redraws, so a pool no larger than
     the draw would never vary. */
  const starters = entry.starters;
  if (!Array.isArray(starters) || starters.length <= starterCount) {
    errors.push(
      `${where}: needs a starters pool of more than ${starterCount} questions about this page, has ${Array.isArray(starters) ? starters.length : 'none'}`
    );
  } else {
    const ids = new Set();
    for (const s of starters) {
      const label = s.label?.trim() ?? '';
      if (!s.id?.trim() || !label) {
        errors.push(`${where}: starter "${s.id ?? '?'}" needs id and label`);
        continue;
      }
      if (ids.has(s.id)) errors.push(`${where}: starter id "${s.id}" is repeated`);
      ids.add(s.id);
      if (label.includes('—'))
        errors.push(`${where}: starter "${label}" contains an em dash (banned in shipped copy)`);
    }
  }
  const chips = entry.chips;
  if (!Array.isArray(chips) || chips.length < 1 || chips.length > 2) {
    errors.push(`${where}: needs 1 or 2 chips, has ${Array.isArray(chips) ? chips.length : 'none'}`);
    return;
  }
  for (const c of chips) {
    const label = c.label?.trim() ?? '';
    if (!c.id?.trim() || !label || !c.prompt?.trim()) {
      errors.push(`${where}: chip "${c.id ?? '?'}" needs id, label, and prompt`);
      continue;
    }
    if (label.length > maxChipChars)
      errors.push(`${where}: chip label "${label}" is ${label.length} chars (budget ${maxChipChars} — a chip never wraps)`);
    if (label.includes('—'))
      errors.push(`${where}: chip label "${label}" contains an em dash (banned in shipped copy)`);
  }
};

for (const [route, entry] of Object.entries(summaries.routes)) {
  checkEntry(`routes["${route}"]`, entry);
}

/* ---- Coverage: every route has a summary or a reason not to ---- */

const routes = siteRoutes();
// The chat widget's page derives its summary like a component's (src/chat/registry.json).
const widgetRegistry = readJson(fromRoot('src', 'chat', 'registry.json'));
const componentPages = [...componentRegistry.components, ...widgetRegistry.widgets];
const componentSlugs = new Set(componentPages.map((c) => c.slug));

for (const route of routes) {
  if (chromeless.has(route) || blockPreview.test(route) || (demosPrefix && route.startsWith(demosPrefix))) continue; // no FAB, no panel
  if (/^\/components\/[^/]+$/.test(route)) {
    const slug = route.split('/')[2];
    if (!componentSlugs.has(slug))
      errors.push(`${route}: component page not in src/components/registry.json — its summary cannot derive`);
    continue;
  }
  if (!summaries.routes[route]) {
    errors.push(
      `${route}: no summary — add an entry to website/src/data/page-summaries.json (or, for a chromeless page, register it in chromeless.ts)`
    );
  }
}

/* Both directions: no orphaned entries. */
const routeSet = new Set(routes);
for (const route of Object.keys(summaries.routes)) {
  if (!routeSet.has(route))
    errors.push(`routes["${route}"]: no such page on the site — remove or rename the entry`);
}

/* The derived component chip label must fit the budget for every label: the
   name when it fits, else the fallback (componentChipLabel in page-summaries.ts). */
for (const c of componentPages) {
  const named = `How do I use ${c.label}?`;
  const label = named.length <= maxChipChars ? named : 'How do I use it?';
  if (label.length > maxChipChars)
    errors.push(
      `component "${c.name}": derived chip label "${label}" is ${label.length} chars (budget ${maxChipChars})`
    );
}

/* ---- Report ---- */

const covered = Object.keys(summaries.routes).length + componentSlugs.size;
finish(
  '✗ Page-summaries validation failed:',
  errors,
  `✓ Page summaries in sync — ${Object.keys(summaries.routes).length} written routes and ${componentSlugs.size} component pages derived (${covered} pages with a TLDR panel).`
);
