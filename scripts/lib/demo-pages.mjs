/**
 * Every page path of every demo, read from website/src/data/demos/registry.json:
 * each demo's pages and the pages inside them. The demos' pages are chromeless
 * and kept out of the site chat's corpus by rule, so the scripts that hold those
 * lists read them from here, and a page a demo adds needs no line in either.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function demoPagePaths(repoRoot) {
  const registry = JSON.parse(readFileSync(join(repoRoot, 'website', 'src', 'data', 'demos', 'registry.json'), 'utf8'));
  const walk = (pages) => pages.flatMap((page) => [page.path, ...walk(page.children ?? [])]);
  return registry.demos.flatMap((demo) => walk(demo.pages));
}
