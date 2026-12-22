#!/usr/bin/env node
/**
 * Validates that every written chat suggestion fits on a chip.
 *
 * A suggestion — a conversation starter on the chat's welcome screen, or a
 * follow-up question under an answer — renders as a Chip, which never wraps.
 * Past the column width the pill runs off the edge of the docked panel, so the
 * budget is a hard limit rather than a preference. The limit itself lives in
 * src/chat/suggestions.ts and is read from there, so this script
 * never restates it.
 *
 * Generated suggestions are held to the same number at runtime (the follow-ups
 * route drops a long one rather than clipping it). What needs a build check is
 * the written copy: a starter is a string a person types, and nothing else
 * would notice it had grown two words too long.
 *
 * The site's own suggestions are also held to the theme: a starter that names
 * a theme-owned value (a primitive colour family such as the base theme's
 * action ramp, or the base typeface) goes stale the day a theme moves it,
 * which is how "Why is teal reserved for actions?" outlived the action
 * colour becoming a per-theme choice. The words are derived, not listed:
 * every chromatic ramp with a key step in tokens-primitives.css, and the
 * face --font-family-primary names. Scoped to sources flagged `themed`,
 * so the demo script's fictional product keeps its own vocabulary.
 *
 * Dates are written short on a chip: a month or a weekday takes its short
 * form ("Oct", "Mon"), so a chip spends its room on the question. May is
 * left alone, since the word is also a verb and is already short.
 *
 * Labels built from runtime data are checked as their static skeleton only —
 * a name substituted into one can be any length, which is why starters.ts
 * falls back to the unnamed wording when the named one does not fit.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fromRoot, read, readRel } from './lib/fs.mjs';
import { failStep, finish } from './lib/report.mjs';

const budgetPath = fromRoot('src', 'chat', 'suggestions.ts');

/** `label: "…"` in any quote style — a suggestion written as an object. */
const LABELLED = /label:\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g;

/** A bare string, for suggestions written as a plain array of them. */
const BARE = /(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g;

/**
 * Where written suggestions live. `scope` narrows a file to the region that
 * holds them, for files whose other strings are not chips — the playground
 * writes a fictional product's starters inline, beside stage sizes and rail
 * controls that are labelled too, and the sim transport's follow-ups sit in
 * scenarios full of prose.
 */
const SOURCES = [
  { path: join('website', 'src', 'components', 'SiteChat', 'starters.ts'), themed: true },
  {
    /* The per-page starter pools and the FAB panel's chips, written beside
       each page's TLDR. Labels are chips; prompts are not, so they are
       held to the theme but not to the budget. */
    path: join('website', 'src', 'data', 'page-summaries.json'),
    pattern: /"label":\s*"([^"]*)"/g,
    themed: true,
  },
  {
    path: join('website', 'src', 'data', 'page-summaries.json'),
    pattern: /"(?:prompt|text)":\s*"([^"]*)"/g,
    themed: true,
    budget: false,
  },
  {
    /* The Rift demo's per-page pools, the welcome questions Rift AI opens with
       on each page. Only `chatStarters`: the demo's own `starters` are prompts
       a person copies into an agent, never chips. */
    path: join('website', 'src', 'data', 'demos', 'registry.json'),
    scope: /"chatStarters":\s*\[([\s\S]*?)\]/g,
    pattern: BARE,
    themed: true,
  },
  {
    /* The follow-ups' written fallbacks, offered when the generated set
       comes back empty. They render on the same chip row with no runtime
       filter in front of them — written copy, held here. */
    path: join('website', 'src', 'lib', 'chat-followups.ts'),
    scope: /FALLBACK_FOLLOWUPS = \[([\s\S]*?)\]/g,
    pattern: BARE,
    themed: true,
  },
  {
    /* The package's own written fallbacks: what a host that passes no pool
       of its own gets under an answer. Shipped copy, on the same chip row. */
    path: join('src', 'chat', 'followups.ts'),
    scope: /DEFAULT_FALLBACK_FOLLOWUPS: readonly string\[\] = \[([\s\S]*?)\]/g,
    pattern: BARE,
  },
  {
    /* The demo script's starters (rift-ds/chat/demo), shown on the welcome
       screen of the playground's stage, the chat block and the
       widget's own stories. */
    path: join('src', 'chat', 'demo-script.ts'),
    scope: /DEMO_STARTERS: Starter\[\] = \[([\s\S]*?)\]/g,
  },
  {
    /* The demo script's scripted follow-ups. These reach the widget through
       the same chip row as everything else, and no runtime filter stands
       between them and it: the handler's own check only guards suggestions
       a model wrote. Written copy, so this is where they are held. */
    path: join('src', 'chat', 'demo-script.ts'),
    scope: /followups:\s*\[([\s\S]*?)\]/g,
    pattern: BARE,
  },
  {
    /* The demo script's question options. The widget's runtime check drops a
       question whose option outruns the budget, which would silently cut a
       branch out of the story, so the written labels are held here first. */
    path: join('src', 'chat', 'demo-script.ts'),
    scope: /options:\s*\[([\s\S]*?)\n\s*\]/g,
  },
  /* The template screens' chips, through the same non-wrapping chip row with
     no runtime filter in front of them — written copy, held here like the
     playground's. Two names, because a screen reaches that row two ways: a
     mock TemplateAssistant takes CHAT_SUGGESTIONS, and a screen that hosts
     the real widget hands it CHAT_STARTERS. Scoping to
     one of them left the other silently unchecked. The list derives from the
     templates directory so a new screen is covered the day it lands; the
     scope keeps the check off the screens' other label: strings (nav items,
     buttons), which are not chips, and is optional because a template with
     no assistant at all has no chips. */
  ...readdirSync(fromRoot('website', 'src', 'components', 'templates'), {
    withFileTypes: true,
  })
    .filter((entry) => entry.isDirectory() && entry.name !== 'TemplateAssistant')
    .filter((entry) => existsSync(fromRoot('website', 'src', 'components', 'templates', entry.name, `${entry.name}.tsx`)))
    .map((entry) => ({
      path: join('website', 'src', 'components', 'templates', entry.name, `${entry.name}.tsx`),
      scope: /const CHAT_(?:SUGGESTIONS|STARTERS) = \[([\s\S]*?)\];/g,
      optional: true,
    })),
];

const errors = [];

/* The budget, read from the module that owns it. */
let maxChars;
try {
  const source = read(budgetPath);
  const match = source.match(/export const SUGGESTION_MAX_CHARS\s*=\s*(\d+)/);
  if (!match) throw new Error('SUGGESTION_MAX_CHARS not found');
  maxChars = Number(match[1]);
} catch (err) {
  console.error(`✗ Could not read the chip budget from src/chat/suggestions.ts: ${err.message}`);
  failStep();
}

/* Theme-owned words, derived from the token files that own them. */
const primitivesSource = read(fromRoot('src', 'tokens', 'tokens-primitives.css'));
const typographySource = read(fromRoot('src', 'tokens', 'tokens-typography.css'));
const themeWords = new Set(
  [...primitivesSource.matchAll(/--primitive-([a-z]+)-07:/g)]
    .map((match) => match[1])
    .filter((family) => family !== 'neutral')
);
const baseFace = typographySource.match(/--font-family-primary:\s*['"]([^'"]+)['"]/)?.[1];
if (baseFace) themeWords.add(baseFace.split(' ')[0].toLowerCase());
if (themeWords.size === 0) {
  errors.push('No theme-owned words derived from the token files — the theme check is now inert.');
}
const themeWordPattern = new RegExp(`\\b(${[...themeWords].join('|')})\\b`, 'i');

let checked = 0;

/* Month and weekday names longer than their short form; May is a verb too and already short. */
const LONG_DATE_NAME =
  /\b(January|February|March|April|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/;

for (const { path: sourcePath, scope, pattern = LABELLED, optional = false, themed = false, budget = true } of SOURCES) {
  // The name a finding prints: forward slashes on every platform.
  const relative = sourcePath.replaceAll('\\', '/');
  let source;
  try {
    source = readRel(sourcePath);
  } catch (err) {
    errors.push(`Could not read ${relative}: ${err.message}`);
    continue;
  }

  if (scope) {
    const regions = [...source.matchAll(scope)].map((match) => match[1]);
    if (regions.length === 0) {
      if (!optional) {
        errors.push(`${relative}: no suggestion region matched — the scope pattern has gone stale.`);
      }
      continue;
    }
    source = regions.join('\n');
  }

  const labels = source.matchAll(pattern);
  for (const match of labels) {
    const label = match[1] ?? match[2] ?? match[3];
    // A `${…}` stands for runtime data of unknown length; measure what is
    // written around it and leave the substitution to the runtime fallback.
    const written = label.replace(/\$\{[^}]*\}/g, '');
    if (themed) {
      const hit = written.match(themeWordPattern);
      if (hit) {
        errors.push(
          `${relative}: "${label}" names "${hit[1]}", a value the theme owns. Ask about the role instead (the action colour, the heading face).`
        );
      }
    }
    const date = written.match(LONG_DATE_NAME);
    if (date) {
      errors.push(`${relative}: "${label}" spells out "${date[1]}". Write it short on a chip ("${date[1].slice(0, 3)}").`);
    }
    if (!budget) continue;
    checked += 1;
    if (written.length > maxChars) {
      errors.push(
        `${relative}: "${label}" is ${written.length} characters, over the ${maxChars}-character chip budget.`
      );
    }
  }
}

if (checked === 0) {
  errors.push(
    'No suggestion labels found. The sources in SOURCES have moved or changed shape — this check is now inert.'
  );
}

finish(
  '✗ Chat suggestion validation failed:',
  errors,
  `✓ Chat suggestions fit — ${checked} written labels within the ${maxChars}-character chip budget.`
);
