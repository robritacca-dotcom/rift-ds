/**
 * Each demo's app manifest (engine/manifest.ts), built once from what the demo's
 * recipes write: the demo registry (data/demos/registry.json: its pitch, pages,
 * controls and instructions) and the demo's own catalogue and record types
 * (lib/demos/catalogues.ts). Rift AI's context (api/merchant-chat), demo_overview for an
 * agent (lib/demos/mcp.ts) and How it works all read it, so a new page, control
 * or action reaches all three from its own row. Building it checks it: a control
 * naming an action that does not exist fails here, at build time.
 */

import { DEMOS, type Demo } from "@/data/demos";
import { demoCatalogue } from "./catalogues";
import { defineAppManifest, type AppManifest } from "./engine/manifest";

const manifestOf = (demo: Demo): AppManifest => {
  /* The demo's own catalogue and record types (lib/demos/catalogues.ts), never one demo's by name. */
  const catalogue = demoCatalogue(demo.id);
  if (!catalogue) throw new Error(`The demo ${demo.id} has no catalogue in lib/demos/catalogues.ts.`);
  return defineAppManifest({
    name: demo.label,
    summary: demo.pitch,
    features: demo.features,
    parts: demo.parts,
    pages: demo.pages.flatMap((page) => [
      { id: page.id, title: page.title, path: page.path, description: page.description, feature: page.feature, shows: page.shows },
      ...(page.children ?? []).map((child) => ({ id: child.id, title: child.title, path: child.path, description: child.description, parent: page.id, feature: child.feature, shows: child.shows })),
    ]),
    controls: demo.controls,
    actions: catalogue.manifestActions(),
    entities: catalogue.entities(),
    workflows: demo.workflows ?? [],
    instructions: demo.instructions,
  });
};

const MANIFESTS = new Map(DEMOS.map((demo) => [demo.id, manifestOf(demo)]));

/** A demo's manifest by its id. */
export function demoManifest(id: string): AppManifest {
  const manifest = MANIFESTS.get(id);
  if (!manifest) throw new Error(`No demo ${id}.`);
  return manifest;
}
