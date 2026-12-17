/**
 * The repository as the site chat reads it: every tracked text file as it
 * stands in the tree being built (on Vercel, the commit itself), written to website/.source/repo.json for the chat
 * route's search_sources and open_link tools (website/src/lib/site-sources.ts).
 *
 * Tracked files only (`git ls-files`), so nothing the repository does not
 * publish can reach the chat: no env file, no local lab, no HISTORY.md, no
 * brand kit. The repository is public, so this widens the chat's reach to
 * the code without widening what is published (CLAUDE.md's corpus boundary
 * says so). Binaries, the lockfile, generated files and the website's
 * public folder (served as the site's own files, which open_link fetches)
 * are left out, and so is any file over MAX_FILE_BYTES.
 *
 * The output is a build artifact, gitignored and bundled with the route by
 * `outputFileTracingIncludes` in website/next.config.ts, never committed:
 * it is the commit itself. The Vercel build runs `git ls-files` already
 * (validate-site-corpus), so it works there as it does locally.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from './lib/fs.mjs';
import { isEntryScript } from './lib/report.mjs';

/** A file larger than this is left out: no code file that size reads as an answer. */
const MAX_FILE_BYTES = 200_000;
const SKIP = /\.(png|jpe?g|webp|gif|avif|ico|woff2?|ttf|otf|mp4|webm|pdf|zip|glb|gltf|bin)$|(^|\/)package-lock\.json$|\.generated\.|^website\/public\//;

export const SNAPSHOT_PATH = join(repoRoot, 'website', '.source', 'repo.json');

export async function main() {
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).trim();
  const paths = execFileSync('git', ['ls-files', '-z'], { cwd: repoRoot, encoding: 'utf8' }).split('\0').filter((path) => path && !SKIP.test(path));
  const files = {};
  let bytes = 0;
  for (const path of paths) {
    const full = join(repoRoot, path);
    let size;
    try {
      size = statSync(full).size;
    } catch {
      continue; /* deleted in the working tree */
    }
    if (size > MAX_FILE_BYTES) continue;
    const text = readFileSync(full, 'utf8');
    if (text.includes('\0')) continue;
    files[path] = text;
    bytes += text.length;
  }
  mkdirSync(join(repoRoot, 'website', '.source'), { recursive: true });
  writeFileSync(SNAPSHOT_PATH, JSON.stringify({ commit, files }));
  console.log(`✓ Source snapshot: ${Object.keys(files).length} tracked files (${(bytes / 1e6).toFixed(1)} MB) at ${commit.slice(0, 9)} for the site chat.`);
}

if (isEntryScript(import.meta.url)) await main();
