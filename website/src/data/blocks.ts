/**
 * The blocks: whole starting pages the init bin copies into an app,
 * registered beside their files in src/cli/templates/blocks/registry.json,
 * the one home of the list. /blocks and each block's own page map over it,
 * and a block's preview renders the block's own source (block-previews.tsx).
 */

import registry from "../../../src/cli/templates/blocks/registry.json";

/** One page of a block that writes several. */
export interface BlockPage {
  /** What the preview, the story and the page switch know it by. */
  key: string;
  label: string;
  /** Where it lands in the consumer's app. */
  route: string;
}

/** One block, as the registry records it. */
export interface BlockMeta {
  name: string;
  label: string;
  description: string;
  /** The group it sits in on /blocks. One without it is documented elsewhere, at `documentedAt`. */
  category?: string;
  documentedAt?: string;
  /** Off the site, and still written by init when asked for by name. */
  deprecated?: boolean;
  /** Where the block's (first) page lands in the consumer's app. */
  route: string;
  /** Each page, when the block writes several, the first at `route`. */
  pages?: BlockPage[];
  /** The files that take rows and callbacks as props and hold no data. */
  parts: string[];
  /** Every file the block writes, at its target path. */
  files: string[];
  /** Names init still takes, from blocks merged into this one. */
  aliases?: string[];
  /** The optional packages it needs beside the library. */
  peers?: string[];
  /** The demo's screen that wires the same kind of page to AI. */
  demo?: string;
}

export interface BlockCategory {
  id: string;
  label: string;
  description: string;
}

/** Every block the site shows: all init can write, but the deprecated ones. */
export const blocks: BlockMeta[] = (registry.blocks as BlockMeta[]).filter((block) => !block.deprecated);

/** The catalogue: the blocks /blocks lists, each with a page of its own. */
export const catalogueBlocks = blocks.filter((block) => block.category);

export const blockCategories: BlockCategory[] = registry.categories;

export const BLOCK_COUNT = catalogueBlocks.length;

/** A block's page on the site. */
export const blockPath = (name: string) => `/blocks/${name}`;

/** Every page a block writes, one entry for a block of one page. */
export const blockPages = (block: BlockMeta): BlockPage[] => block.pages ?? [{ key: block.name, label: block.label, route: block.route }];

/** Where the site renders a block full screen: its first page, or the one at `route`. */
export function blockPreviewPath(name: string, route?: string) {
  const block = blocks.find((entry) => entry.name === name);
  if (!block) throw new Error(`blocks.ts: no block named "${name}"`);
  const base = `/blocks/${name}/preview`;
  return route && route !== block.route ? `${base}${route}` : base;
}

/** The block's story in Storybook: its name in the story file, as Storybook writes an export's id. */
export const blockStoryPath = (name: string) => `/?path=/story/blocks-pages--${name}`;
