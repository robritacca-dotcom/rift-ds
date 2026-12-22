/**
 * A block's files as text, read at build time from the folder the init bin
 * ships, for the source on the block's page. Server only.
 */
import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { componentMetadata } from "rift-ds/components/registry";
import type { BlockMeta } from "./blocks";

const BLOCKS_DIR = path.join(process.cwd(), "..", "src", "cli", "templates", "blocks");

const readBlockFile = (file: string) => readFileSync(path.join(/* turbopackIgnore: true */ BLOCKS_DIR, file), "utf8").replace(/\r\n/g, "\n");

/** The files that are the block itself: its own pages and parts, less the settings and notifications pages its shell brings along. */
export function ownFiles(block: BlockMeta): string[] {
  const routes = (block.pages ?? [{ route: block.route }]).map((page) => `app${page.route}/`);
  const own = block.files.filter((file) => file.endsWith(".tsx") && (block.parts.includes(file) || routes.some((route) => file.startsWith(route))));
  return [...own.filter((file) => file.startsWith("app/")), ...own.filter((file) => !file.startsWith("app/"))];
}

/** Each of the block's own files with its text. */
export const blockSources = (block: BlockMeta) => ownFiles(block).map((file) => ({ file, code: readBlockFile(file) }));

/** The library components the block's own files import, by label. */
export function blockComponents(block: BlockMeta) {
  const names = new Set(
    blockSources(block).flatMap(({ code }) => [...code.matchAll(/from 'rift-ds\/components\/([A-Za-z]+)\//g)].map((match) => match[1]))
  );
  return componentMetadata.filter((component) => names.has(component.name)).sort((a, b) => a.label.localeCompare(b.label));
}
