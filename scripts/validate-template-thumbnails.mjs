#!/usr/bin/env node
/**
 * validate-template-thumbnails.mjs
 *
 * Holds each folder of stills to its own list (STILL_SETS in
 * template-thumbnails.mjs: the playground's blocks, read from the blocks
 * registry, and the /demo carousel's screens, read from the demos registry)
 * in both directions:
 *
 *   1. Every listed page has a still in every mode. A missing file is a
 *      broken picture on the rail or, on a phone, in the carousel, and a new
 *      page would otherwise ship with one.
 *   2. Every file in the folder belongs to a listed page and mode. An
 *      orphan is a renamed or retired page's picture still deployed.
 *
 * What a picture shows is a person's check, not this one's: the files are
 * screenshots, re-shot by hand with capture-template-thumbnails.mjs.
 *
 * Runs in the validate-registry chain: it reads source files only.
 */
import { existsSync, readdirSync } from 'node:fs';
import { STILL_SETS, THUMBNAIL_MODES, thumbnailFile } from './template-thumbnails.mjs';
import { finish } from './lib/report.mjs';

let count = 0;
const errors = STILL_SETS.flatMap(({ name, dir, pages }) => {
  const expected = new Set(pages().flatMap(({ slug }) => THUMBNAIL_MODES.map((mode) => thumbnailFile(slug, mode))));
  const present = new Set(existsSync(dir) ? readdirSync(dir) : []);
  count += expected.size;
  return [
    ...[...expected]
      .filter((file) => !present.has(file))
      .map((file) => `missing ${file}: run node scripts/capture-template-thumbnails.mjs --only ${name}`),
    ...[...present]
      .filter((file) => !expected.has(file))
      .map((file) => `orphan ${file}: no listed page or mode in the ${name} set owns it`),
  ];
});

finish(
  '✗ Template thumbnails:',
  errors,
  `✓ Template thumbnails: ${count} files, one per listed page per mode.`
);
