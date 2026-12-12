/**
 * What the Rift demo is built with, read from the site's dependency graph
 * (data/dependency-graph.generated.ts, regenerated from the actual imports on
 * every build): every library component the demo's pages and components reach,
 * directly or through the site components they use, and the tokens they name.
 * Nothing here is a hand-kept list, so How it works' The design system page
 * can't say a component is used when it isn't, or miss one that is.
 */

import { graphEdges, graphNodes } from "@/data/dependency-graph";
import { componentCategoryMetadata, componentMetadata, type ComponentMeta } from "rift-ds/components/registry";

/* Where the walk starts: the demo's routes and its own components. */
const isDemoRoot = (id: string) => id === "site/demos" || id === "page//demo" || id.startsWith("page//demo/");

export interface BuiltWith {
  /** The components, grouped by their category, in the category order the components index uses. */
  categories: { id: string; label: string; components: ComponentMeta[] }[];
  componentCount: number;
  tokenCount: number;
}

export function demoBuiltWith(): BuiltWith {
  const out = new Map<string, string[]>();
  for (const edge of graphEdges) out.set(edge.s, [...(out.get(edge.s) ?? []), edge.t]);
  const seen = new Set<string>();
  const queue = graphNodes.map((node) => node.id).filter(isDemoRoot);
  while (queue.length) {
    const id = queue.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    /* Through the site's own components and into the library; never back out into other pages. */
    for (const next of out.get(id) ?? []) if (!next.startsWith("page/") && !seen.has(next)) queue.push(next);
  }
  const slugs = new Set([...seen].filter((id) => id.startsWith("component/")).map((id) => id.slice("component/".length)));
  const used = componentMetadata.filter((meta) => slugs.has(meta.slug));
  const categories = componentCategoryMetadata
    .map((category) => ({ id: category.id, label: category.label, components: used.filter((meta) => meta.category === category.id) }))
    .filter((category) => category.components.length);
  return { categories, componentCount: used.length, tokenCount: [...seen].filter((id) => id.startsWith("token/")).length };
}
