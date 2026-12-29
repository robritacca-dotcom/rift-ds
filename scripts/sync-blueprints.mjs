#!/usr/bin/env node
/**
 * sync-blueprints.mjs
 *
 * The website's /blueprints pages serve the root markdown specs (the FILES
 * list below) from website/public/ so visitors can read and
 * download them. Those copies
 * used to be hand-made snapshots and drifted (stale counts, missing
 * sections). This script makes them a generated surface: it copies the
 * root files into website/public/ on every build, so the published
 * blueprints always match the real ones.
 *
 * Never hand-edit the copies; edit the root files. FILES is the
 * authoritative list: validate-website-surfaces.mjs imports it to require
 * a /blueprints/<name> page for every synced file (so a spec is never a
 * raw download with no page to read it on) and to hold the llms.txt
 * route's spec-download list to it in both directions (so an unpublished
 * spec cannot stay advertised as a link that 404s).
 *
 * Runs in the validate-registry chain (scripts/chain.mjs) and, through its
 * 'dev' mark, in the website's predev and prebuild.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isEntryScript } from './lib/report.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The specs published to /blueprints. Exported because
 * scripts/validate-website-surfaces.mjs checks each one has a page to read
 * it on, so a spec cannot be synced as a raw download and then be
 * unreachable from the site.
 *
 * There was a fourth spec, porting-guide.md — a guide to rebuilding the site
 * chat inside another design system. It was unpublished from the site in
 * August 2026 and deleted from the repo in the drift audit that followed,
 * having gone stale against a chat that kept moving under it. The redirect
 * from its old route survives it in website/next.config.ts, because the URL
 * was public and may still be linked; recover the text from git history if it
 * is ever wanted back.
 */
export const FILES = ['CLAUDE.md', 'design.md', 'content-design.md'];

/** Copied the same way, and linked as the file itself instead of read on a /blueprints page: agent-ready.md, from Rules to build by on /docs/agents, where each demo's How it works page leads. */
export const SHOWN_ELSEWHERE = ['agent-ready.md'];

/** The /blueprints route segment for a spec file. */
export const blueprintSlug = (name) => name.replace(/\.md$/, '').toLowerCase();

// Side effects only when run directly, so validators can import FILES and
// blueprintSlug without triggering a sync.
/** Write the generated files. The chain runner calls this; run alone, the script does. */
export async function main() {
  let synced = 0;
  for (const name of [...FILES, ...SHOWN_ELSEWHERE]) {
    const src = path.join(root, name);
    const dest = path.join(root, 'website', 'public', name);
    const content = fs.readFileSync(src, 'utf-8');
    const existing = fs.existsSync(dest) ? fs.readFileSync(dest, 'utf-8') : null;
    if (existing !== content) {
      fs.writeFileSync(dest, content);
      synced++;
      console.log(`✓ Synced ${name} → website/public/${name}`);
    }
  }

  if (synced === 0) {
    console.log(`✓ Blueprints in sync — website/public copies match the root ${[...FILES, ...SHOWN_ELSEWHERE].join(', ')}.`);
  }
}

if (isEntryScript(import.meta.url)) await main();
