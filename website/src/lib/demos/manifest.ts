/**
 * Each demo's app manifest (engine/manifest.ts), built once from what the demo's
 * recipes write: the demo registry (data/demos/registry.json: its pitch, pages,
 * controls and instructions), the action catalogue (lib/order-actions.ts) and the
 * ledger's columns. Rift AI's context (api/merchant-chat), demo_overview for an
 * agent (lib/demos/mcp.ts) and How it works all read it, so a new page, control
 * or action reaches all three from its own row. Building it checks it: a control
 * naming an action that does not exist fails here, at build time.
 */

import { DEMOS, type Demo } from "@/data/demos";
import { ROW_COUNT } from "@/data/order-ledger";
import { ORDER_ACTIONS, ORDER_ACTION_IDS } from "@/lib/order-actions";
import { ledgerColumnsForAgents } from "@/lib/order-ledger-tools";
import { defineAppManifest, type AppManifest } from "./engine/manifest";

const manifestOf = (demo: Demo): AppManifest =>
  defineAppManifest({
    name: demo.label,
    summary: demo.pitch,
    parts: demo.parts,
    pages: demo.pages.flatMap((page) => [
      { id: page.id, title: page.title, path: page.path, description: page.description, shows: page.shows },
      ...(page.children ?? []).map((child) => ({ id: child.id, title: child.title, path: child.path, description: child.description, parent: page.id, shows: child.shows })),
    ]),
    controls: demo.controls,
    actions: ORDER_ACTION_IDS.map((id) => {
      const { label, description, destructive, entity, undo } = ORDER_ACTIONS[id];
      return { id, label, description, destructive, entity, undo };
    }),
    entities: [{ name: "orders", count: ROW_COUNT, columns: ledgerColumnsForAgents() }],
    workflows: demo.workflows ?? [],
    instructions: demo.instructions,
  });

const MANIFESTS = new Map(DEMOS.map((demo) => [demo.id, manifestOf(demo)]));

/** A demo's manifest by its id. */
export function demoManifest(id: string): AppManifest {
  const manifest = MANIFESTS.get(id);
  if (!manifest) throw new Error(`No demo ${id}.`);
  return manifest;
}
