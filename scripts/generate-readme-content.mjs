#!/usr/bin/env node
/**
 * Regenerates the README's component count and component list from
 * src/components/registry.json, so the repo's public self-description
 * never drifts from the registry (single source of truth — see the
 * "Registries" section of CLAUDE.md).
 *
 * Rewrites README.md in place between marker comments:
 *   <!-- component-count -->…<!-- /component-count -->   (inline)
 *   <!-- component-list:start --> … <!-- component-list:end -->
 *   <!-- npm-badge:start --> … <!-- npm-badge:end -->   (from PACKAGE_NAME)
 *   <!-- banner:start --> … <!-- banner:end -->   (absolute raw URL from REPOSITORY_URL)
 *   <!-- author:start --> … <!-- author:end -->   (AUTHOR_NAME/AUTHOR_URL)
 *   <!-- figma-kit-link -->…<!-- /figma-kit-link -->   (inline, from FIGMA_URL)
 *
 * Commit README.md whenever a build regenerates it; CI's drift guard
 * fails on an uncommitted regeneration.
 *
 * Also fails if the README's Tech section names a different major
 * version of React / Next.js / Storybook / Vite than package.json —
 * versions aren't generated (they sit in prose), but they can't drift.
 * And it fails if either install surface, README.md or
 * src/stories/Configure.mdx (the Storybook landing, which deploys
 * separately and keeps its counts and URLs as live imports), stops
 * mentioning PACKAGE_NAME. Both ship to strangers (the README inside the
 * npm tarball), so treat their install and usage prose as production copy.
 *
 * Runs as part of `npm run validate-registry` (every build, both
 * projects). Never hand-edit the marked README sections.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUTHOR_NAME, AUTHOR_URL, FIGMA_URL, REPOSITORY_URL, SITE_URL } from './brand.mjs';
import { PACKAGE_NAME } from './package-manifest.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const readmePath = join(repoRoot, 'README.md');

const registry = JSON.parse(
  readFileSync(join(repoRoot, 'src', 'components', 'registry.json'), 'utf8')
);

// Normalize CRLF so Windows checkouts (core.autocrlf=true) match the
// LF-based markers and produce the same output as CI.
const original = readFileSync(readmePath, 'utf8').replace(/\r\n/g, '\n');
let readme = original;

const countMarker = /<!-- component-count -->[\s\S]*?<!-- \/component-count -->/;
const listMarker =
  /(<!-- component-list:start -->\n)[\s\S]*?(\n<!-- component-list:end -->)/;
const npmBadgeMarker =
  /(<!-- npm-badge:start -->\n)[\s\S]*?(\n<!-- npm-badge:end -->)/;
const bannerMarker =
  /(<!-- banner:start -->\n)[\s\S]*?(\n<!-- banner:end -->)/;
const authorMarker =
  /(<!-- author:start -->\n)[\s\S]*?(\n<!-- author:end -->)/;
const figmaKitMarker = /<!-- figma-kit-link -->[\s\S]*?<!-- \/figma-kit-link -->/;

for (const [name, re] of [
  ['component-count', countMarker],
  ['component-list', listMarker],
  ['npm-badge', npmBadgeMarker],
  ['banner', bannerMarker],
  ['author', authorMarker],
  ['figma-kit-link', figmaKitMarker],
]) {
  if (!re.test(readme)) {
    console.error(
      `✗ README.md is missing the ${name} markers — restore them so the ` +
        `component section can be generated from the registry.`
    );
    process.exit(1);
  }
}

// Global: the count appears in the Why section and again in the component
// section, and both must move together. Deprecated components are listed
// but never counted, the same rule as COMPONENT_COUNT in src/components/registry.ts.
const advertisedCount = registry.components.filter((c) => c.category !== 'deprecated').length;
readme = readme.replace(
  new RegExp(countMarker.source, 'g'),
  `<!-- component-count -->${advertisedCount}<!-- /component-count -->`
);
readme = readme.replace(
  listMarker,
  `$1${registry.components.map((c) => c.label).join(' · ')}$2`
);

// The npm badge encodes the package name twice (shield + link), so it is
// generated from the manifest rather than hand-typed — a scope change can
// never leave a badge pointing at a package that doesn't exist.
const encodedName = PACKAGE_NAME.replace('/', '%2F');
readme = readme.replace(
  npmBadgeMarker,
  `$1[![npm](https://img.shields.io/npm/v/${encodedName}?logo=npm&color=CB3837)](https://www.npmjs.com/package/${PACKAGE_NAME})$2`
);

// The banner must be an ABSOLUTE raw URL, not a relative path. README.md
// ships inside the npm tarball, and npmjs.com does not resolve a relative
// image path against the repo — 1.0.0 published with `.github/…` and the
// package page had no banner. The URL restates the repository, so it is
// generated from brand.mjs rather than typed. (raw.githubusercontent.com
// serves the default branch; the repo is public, so it needs no auth.)
const rawBase = `${REPOSITORY_URL.replace('https://github.com/', 'https://raw.githubusercontent.com/')}/main`;
readme = readme.replace(
  bannerMarker,
  `$1<a href="${SITE_URL}"><img src="${rawBase}/.github/readme-banner.jpg" alt="Rift DS, the open-source, AI-native design system" width="100%"></a>$2`
);

// The author credit. README.md ships inside the npm tarball, so this is the
// line a consumer reads on the package page; it is generated from the same
// AUTHOR_NAME/AUTHOR_URL the site footer and the dist manifest use, so the
// three can never credit the same person differently.
readme = readme.replace(
  authorMarker,
  `$1Designed and built by [${AUTHOR_NAME}](${AUTHOR_URL}).$2`
);

// The Figma kit's link, the kit's Community page, from the one FIGMA_URL
// the site's Figma links use, so the README never points at a moved file.
readme = readme.replace(
  figmaKitMarker,
  `<!-- figma-kit-link -->[Figma kit](${FIGMA_URL})<!-- /figma-kit-link -->`
);

// Version drift check: README prose vs. package.json majors.
const libPkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));
const sitePkg = JSON.parse(
  readFileSync(join(repoRoot, 'website', 'package.json'), 'utf8')
);
const major = (range) => range.replace(/^[^\d]*/, '').split('.')[0];
const expected = {
  React: major(libPkg.devDependencies.react),
  'Next.js': major(sitePkg.dependencies.next),
  Storybook: major(libPkg.devDependencies.storybook),
  Vite: major(libPkg.devDependencies.vite),
};

const versionDrift = Object.entries(expected).flatMap(([name, want]) => {
  const m = readme.match(new RegExp(`${name.replace('.', '\\.')} (\\d+)`));
  if (!m) return [`${name}: not mentioned in README.md (expected "${name} ${want}")`];
  return m[1] === want ? [] : [`${name}: README says ${m[1]}, package.json says ${want}`];
});

// Package-name drift check: every surface that tells a stranger how to install
// the package must reference the name it actually publishes under
// (scripts/package-manifest.mjs). README.md ships inside the npm tarball;
// Configure.mdx is the Storybook landing page, which deploys separately and is
// where people evaluating a component arrive. A scope rename that reaches one
// but not the other leaves a live install snippet pointing at a package that
// does not exist — so both are checked, and a missing install section fails
// the build exactly like a stale name does.
const nameSurfaces = [
  { label: 'README.md', path: join(repoRoot, 'README.md'), text: readme },
  {
    label: 'src/stories/Configure.mdx',
    path: join(repoRoot, 'src', 'stories', 'Configure.mdx'),
  },
];

const nameDrift = nameSurfaces
  .map((s) => ({ ...s, text: s.text ?? readFileSync(s.path, 'utf8') }))
  .filter((s) => !s.text.includes(PACKAGE_NAME))
  .map((s) => s.label);

if (nameDrift.length > 0) {
  console.error(
    `✗ These surfaces never mention the package name "${PACKAGE_NAME}":\n` +
      nameDrift.map((l) => `    - ${l}`).join('\n') +
      `\n  Each one tells a stranger how to install the package — a missing or ` +
      `stale install section sends them to a package that does not exist.`
  );
  process.exit(1);
}

if (versionDrift.length > 0) {
  console.error(
    `✗ README.md Tech section is out of date with package.json:\n` +
      versionDrift.map((d) => `    - ${d}`).join('\n')
  );
  process.exit(1);
}

if (readme !== original) {
  writeFileSync(readmePath, readme);
  console.log(
    `✓ Regenerated README.md component section — ${registry.components.length} components. ` +
      `Commit README.md with this change.`
  );
} else {
  console.log(
    `✓ README.md in sync — ${registry.components.length} components, versions match package.json.`
  );
}
