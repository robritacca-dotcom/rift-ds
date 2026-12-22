/**
 * template-thumbnails.mjs
 *
 * The one definition of the playground's stills, shared by the capture
 * script and the validator: which pages have one, and where each mode's
 * file lives. The playground's Blocks view
 * (website/src/app/playground/TemplatesRail.tsx) builds the same paths from
 * the same list: the catalogue's blocks.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Where the thumbnails live on disk; served from /images/templates/. */
export const THUMBNAIL_DIR = join(repoRoot, 'website', 'public', 'images', 'templates');

/** Both colour modes, each shot in its own: the rail shows the visitor's. */
export const THUMBNAIL_MODES = ['light', 'dark'];

const BLOCKS = join(repoRoot, 'src', 'cli', 'templates', 'blocks', 'registry.json');

/** The pages the rail offers, in its order. */
export const thumbnailTemplates = () =>
  JSON.parse(readFileSync(BLOCKS, 'utf8'))
    .blocks.filter((block) => block.category)
    .map(({ name, label }) => ({ slug: name, label, href: `/blocks/${name}/preview` }));

/** One template's file name in one mode. */
export const thumbnailFile = (slug, mode) => `${slug}-${mode}.jpg`;
