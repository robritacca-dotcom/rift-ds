/**
 * Each demo's catalogue and record types: the actions it offers and the kinds
 * of record they act on, as its app manifest (lib/demos/manifest.ts) lists
 * them. One row per demo, beside its registry row (data/demos/registry.json);
 * the manifest, the chat route and the MCP tools read a demo's from here, never
 * one demo's by name. Reads no store, so anything that builds a manifest can
 * import it.
 */

import { questionsText } from "./engine/actions";
import { ROW_COUNT } from "@/data/order-ledger";
import { TABLED_KINDS, listedRecords } from "./rift-catalogue";
import { FEATURE_OF } from "./rift-record-actions";
import { RIFT_ACTIONS, RIFT_ACTION_IDS, countOf, isRiftAction, recordWord } from "@/lib/order-actions";
import { ledgerColumnsForAgents } from "@/lib/order-ledger-tools";
import type { AppAction, AppEntity } from "./engine/manifest";
import { paramsSchema } from "./engine/params";
import type { DemoCatalogueAction } from "./action-rows";
import { modelTable } from "@/lib/model-tables";

export interface DemoCatalogue {
  /** Every action's id, in the catalogue's order. */
  actionIds: readonly string[];
  /** Every action as the manifest describes it to an assistant and an agent. */
  manifestActions: () => AppAction[];
  /** Every action's words, by id, as the chat's confirmation line reads them. */
  actions: Readonly<Record<string, DemoCatalogueAction>>;
  /** One action's words, or undefined for an id the catalogue lacks. */
  action: (id: string) => DemoCatalogueAction | undefined;
  /** The record types the actions act on, with their columns as an agent reads them. */
  entities: () => AppEntity[];
  /** The word for a count of the records an action acts on, or of the main record when no action is named: "order", "orders". */
  recordWord: (count: number, action?: string) => string;
  /** The same with its count: "1 order", "3 orders". */
  noun: (count: number, action?: string) => string;
}

/** The Rift demo's catalogue: the orders' actions and those on its products, customers, storefronts, accounts and cards (lib/demos/rift-record-actions.ts), each with the params it takes. */
const RIFT_CATALOGUE: DemoCatalogue = {
  actionIds: RIFT_ACTION_IDS,
  actions: RIFT_ACTIONS,
  manifestActions: () =>
    RIFT_ACTION_IDS.map((id) => {
      const { label, description, destructive, entity, undo, needs, impact, params, asks } = RIFT_ACTIONS[id];
      return { id, label, description, destructive, entity, undo, needs, impact, ...(asks ? { asks: questionsText(asks) } : {}), ...(params ? { params: paramsSchema(params) } : {}) };
    }),
  action: (id) => (isRiftAction(id) ? RIFT_ACTIONS[id] : undefined),
  entities: () => [
    { name: "orders", feature: "orders", count: ROW_COUNT, columns: ledgerColumnsForAgents() },
    ...TABLED_KINDS.map((kind) => ({ name: kind, feature: FEATURE_OF[kind], count: listedRecords(kind).length, columns: modelTable(kind).tools.columnsForAgents() })),
  ],
  recordWord: (count, action) => recordWord(action, count),
  noun: (count, action) => countOf(action, count),
};

const CATALOGUES = new Map<string, DemoCatalogue>([
  ["rift", RIFT_CATALOGUE],
]);

/** A demo's catalogue by its registry id, or undefined. */
export const demoCatalogue = (id: string): DemoCatalogue | undefined => CATALOGUES.get(id);
