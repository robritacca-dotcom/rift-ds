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
import { ORDER_ACTIONS, ORDER_ACTION_IDS, RIFT_ACTIONS, RIFT_ACTION_IDS, countOf, isRiftAction, recordWord, type OrderActionId } from "@/lib/order-actions";
import { ledgerColumnsForAgents } from "@/lib/order-ledger-tools";
import type { AppAction, AppEntity } from "./engine/manifest";
import { callerParams, STUDIO_ACTIONS, STUDIO_ACTION_IDS, isStudioAction } from "./studio/actions";
import { paramsSchema } from "./engine/params";
import type { DemoCatalogueAction } from "./action-rows";
import { studioLedger, utcToday } from "@/data/studio-ledger";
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

/** The orders' catalogue alone, the merchant template's (its actions are lib/order-actions.ts). */
export const ORDERS_CATALOGUE: DemoCatalogue = {
  actionIds: ORDER_ACTION_IDS,
  actions: ORDER_ACTIONS,
  manifestActions: () =>
    ORDER_ACTION_IDS.map((id) => {
      const { label, description, destructive, entity, undo, needs, impact } = ORDER_ACTIONS[id];
      return { id, label, description, destructive, entity, undo, needs, impact };
    }),
  action: (id) => (ORDER_ACTION_IDS.includes(id as OrderActionId) ? ORDER_ACTIONS[id as OrderActionId] : undefined),
  entities: () => [{ name: "orders", feature: "orders", count: ROW_COUNT, columns: ledgerColumnsForAgents() }],
  recordWord: (count) => (count === 1 ? "order" : "orders"),
  noun: (count) => `${count.toLocaleString("en-US")} ${count === 1 ? "order" : "orders"}`,
};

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
    ...ORDERS_CATALOGUE.entities(),
    ...TABLED_KINDS.map((kind) => ({ name: kind, feature: FEATURE_OF[kind], count: listedRecords(kind).length, columns: modelTable(kind).tools.columnsForAgents() })),
  ],
  recordWord: (count, action) => recordWord(action, count),
  noun: (count, action) => countOf(action, count),
};

/* The studio's records by the kind its action acts on: an estimate accepted is never "1 invoice". */
const studioWord = (count: number, action?: string) => {
  const records: string = isStudioAction(action) ? STUDIO_ACTIONS[action].entity : "invoices";
  return count === 1 ? records.slice(0, -1) : records;
};

/** Fernwork Studio's catalogue: its invoices and the actions on them (lib/demos/studio/actions.ts), each with the params it takes. */
const STUDIO_CATALOGUE: DemoCatalogue = {
  actionIds: STUDIO_ACTION_IDS,
  actions: STUDIO_ACTIONS,
  manifestActions: () =>
    STUDIO_ACTION_IDS.map((id) => {
      const { label, description, destructive, entity, undo, needs, impact } = STUDIO_ACTIONS[id];
      const params = callerParams(STUDIO_ACTIONS[id]);
      return { id, label, description, destructive, entity, undo, needs, impact, ...(params ? { params: paramsSchema(params) } : {}) };
    }),
  action: (id) => (isStudioAction(id) ? STUDIO_ACTIONS[id] : undefined),
  entities: () => {
    const ledger = studioLedger(utcToday());
    return [
      { name: "invoices", feature: "invoices", count: ledger.invoices.length, columns: modelTable("invoices").tools.columnsForAgents() },
      { name: "estimates", feature: "estimates", count: ledger.estimates.length, columns: modelTable("estimates").tools.columnsForAgents() },
      { name: "clients", feature: "clients", count: ledger.clients.length, columns: modelTable("clients").tools.columnsForAgents() },
      { name: "projects", feature: "projects", count: ledger.projects.length, columns: modelTable("projects").tools.columnsForAgents() },
      { name: "expenses", feature: "expenses", count: ledger.expenses.length, columns: modelTable("expenses").tools.columnsForAgents() },
    ];
  },
  recordWord: studioWord,
  noun: (count, action) => `${count.toLocaleString("en-US")} ${studioWord(count, action)}`,
};

const CATALOGUES = new Map<string, DemoCatalogue>([
  ["rift", RIFT_CATALOGUE],
  ["studio", STUDIO_CATALOGUE],
]);

/** A demo's catalogue by its registry id, or undefined. */
export const demoCatalogue = (id: string): DemoCatalogue | undefined => CATALOGUES.get(id);
