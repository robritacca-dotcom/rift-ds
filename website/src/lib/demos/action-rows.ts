/**
 * Each demo's action rows by its registry id: the words, the icon and what each
 * needs, for anything that draws or declares them. The catalogue
 * (catalogues.ts) adds the record types, whose columns come from the tables'
 * tools on the server; this half is client-safe.
 */

import { RIFT_ACTIONS } from "@/lib/order-actions";
import type { ActionImpact } from "rift-ds/chat/actions";
import type { AccessNeeds } from "./engine/permissions";
import { STUDIO_ACTIONS } from "./studio/actions";

/** One action as the surfaces word it. */
export interface DemoCatalogueAction {
  /** Its name, "Fulfil". */
  label: string;
  /** What it did, as past tense after a count: "fulfilled". */
  done: string;
  /** Other actions whose work it also does (engine/actions.ts). */
  uses?: readonly string[];
  /** When to use it, for a model. */
  description: string;
  icon: string;
  destructive: boolean;
  /** The most harm one use of it can do. */
  impact: ActionImpact;
  /** What it does, in a line, given how many it changes. */
  effect?: (count: number) => string;
  /** The kind of record it acts on. */
  entity: string;
  /** What it needs of each feature. */
  needs: AccessNeeds;
}

const ROWS: Readonly<Record<string, Readonly<Record<string, DemoCatalogueAction>>>> = { rift: RIFT_ACTIONS, studio: STUDIO_ACTIONS };

/** A demo's actions, by id, in the catalogue's order. A demo with no row here fails by name rather than having none. */
export function actionRows(demo: string): Readonly<Record<string, DemoCatalogueAction>> {
  if (!ROWS[demo]) throw new Error(`The demo "${demo}" has no actions in lib/demos/action-rows.ts.`);
  return ROWS[demo];
}
