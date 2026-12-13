#!/usr/bin/env node
/**
 * validate-release-state.mjs
 *
 * Refuses a release whose state is not what a release needs, before
 * anything is built or published. Run by the `release` skill before every
 * dispatch, and by .github/workflows/release.yml before it builds, dry run
 * or not. It is deliberately in neither CI nor `verify` nor the
 * validate-registry chain: it guards a publish, and a push has none.
 *
 * It fails when:
 *   1. The working tree is dirty (locally; the workflow's checkout is always
 *      clean). The workflow builds from the remote, so a local change would
 *      not ship and the release would not be what was checked.
 *   2. HEAD is not the remote's main. Read with `git ls-remote`, so it needs
 *      no fetch and works on the workflow's shallow checkout.
 *   3. PACKAGE_VERSION (scripts/package-manifest.mjs) is already on npm. A
 *      published version can never be reused, even after an unpublish.
 *   4. PACKAGE_VERSION is not the next patch, minor or major after the
 *      latest published version. A gap means a bumped version was never
 *      published, and npm would skip it: on 2026-12-05 1.46.0 was bumped on
 *      main, never published, then bumped again to 1.47.0, and it took a
 *      third commit to put it back.
 *   5. The latest published version's ritual is unfinished: its `v<version>`
 *      tag is not on the remote, or website/src/data/release-log.json has no
 *      entry for it. Both are written after a publish (the skill's steps 7
 *      and 8), so a missing one means the last release never closed.
 *
 * The three in-repo copies of the version agreeing is
 * scripts/validate-package-exports.mjs's job, not this one's.
 *
 * Usage: node scripts/validate-release-state.mjs
 * Network: npm view and git ls-remote, both read-only.
 */
import { execFileSync, execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PACKAGE_NAME } from './brand.mjs';
import { PACKAGE_VERSION } from './package-manifest.mjs';
import { repoRoot } from './lib/fs.mjs';
import { finish } from './lib/report.mjs';

const errors = [];
const raw = (cmd, args) => execFileSync(cmd, args, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const run = (cmd, args) => raw(cmd, args).trim();
/* npm is a .cmd shim on Windows, which execFileSync refuses to start without a
   shell, so npm runs as one command line through the shell on every platform.
   Every word of it is a constant of this script, never outside input. */
const npm = (line) => execSync(`npm ${line}`, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const inWorkflow = process.env.GITHUB_ACTIONS === 'true';

/* 1. A clean tree. */
if (!inWorkflow) {
  const dirty = raw('git', ['status', '--porcelain']).trimEnd();
  if (dirty) {
    errors.push(`the working tree has uncommitted changes, which the release would not carry:\n${dirty.split('\n').slice(0, 10).map((l) => `      ${l}`).join('\n')}`);
  }
}

/* 2. HEAD is the remote's main. */
const head = run('git', ['rev-parse', 'HEAD']);
const remoteMain = run('git', ['ls-remote', 'origin', 'refs/heads/main']).split(/\s+/)[0];
if (!remoteMain) {
  errors.push('could not read refs/heads/main from origin');
} else if (head !== remoteMain) {
  errors.push(`HEAD (${head.slice(0, 8)}) is not origin's main (${remoteMain.slice(0, 8)}): push it, or pull, so the release is the commit that was checked`);
}

/* 3 and 4. The version against npm. */
const parse = (v) => v.split('.').map(Number);
const published = (() => {
  try {
    return JSON.parse(npm(`view ${PACKAGE_NAME} versions --json --prefer-online`));
  } catch {
    errors.push(`could not read ${PACKAGE_NAME}'s published versions from npm`);
    return [];
  }
})();
const latest = (() => {
  try {
    return npm(`view ${PACKAGE_NAME} version --prefer-online`);
  } catch {
    return null;
  }
})();
if (published.includes(PACKAGE_VERSION)) {
  errors.push(`${PACKAGE_NAME}@${PACKAGE_VERSION} is already on npm, and a published version can never be reused: bump PACKAGE_VERSION`);
} else if (latest) {
  const [major, minor, patch] = parse(latest);
  const next = [`${major}.${minor}.${patch + 1}`, `${major}.${minor + 1}.0`, `${major + 1}.0.0`];
  if (!next.includes(PACKAGE_VERSION)) {
    errors.push(
      `PACKAGE_VERSION is ${PACKAGE_VERSION}, but the latest on npm is ${latest}, so the next release is ${next.join(', ')} ` +
        '(patch, minor or major). A gap means a bumped version was never published: release that one, or step the bump back'
    );
  }
}

/* 5. The last release closed: its tag and its release-log entry. */
if (latest) {
  const tag = run('git', ['ls-remote', '--tags', 'origin', `refs/tags/v${latest}`]);
  if (!tag) errors.push(`v${latest}, the latest published version, has no tag on origin: tag the commit it was published from (the release skill's step 7) first`);
  const log = JSON.parse(readFileSync(join(repoRoot, 'website', 'src', 'data', 'release-log.json'), 'utf8'));
  if (!log.releases.some((entry) => entry.version === latest)) {
    errors.push(`website/src/data/release-log.json has no entry for ${latest}, the latest published version: write it (the release skill's step 8) first`);
  }
}

finish(
  '✗ Release state: not ready to release —',
  errors,
  `✓ Release state ready: ${PACKAGE_NAME}@${PACKAGE_VERSION} follows ${latest ?? 'nothing'} on npm, HEAD is origin's main, ` +
    `and ${latest ? `v${latest} is tagged and logged` : 'there is no earlier release to close'}.`
);
