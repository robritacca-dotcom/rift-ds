/**
 * Each demo's catalogue and record types: the actions it offers and the kinds
 * of record they act on, as its app manifest (lib/demos/manifest.ts) lists
 * them. One row per demo, beside its registry row (data/demos/registry.json);
 * the manifest, the chat route and the MCP tools read a demo's from here, never
 * one demo's by name. Reads no store, so anything that builds a manifest can
 * import it.
 */

import { ROW_COUNT } from "@/data/order-ledger";
import { ORDER_ACTIONS, ORDER_ACTION_IDS, type OrderActionId } from "@/lib/order-actions";
import { ledgerColumnsForAgents } from "@/lib/order-ledger-tools";
import type { AppAction, AppEntity } from "./engine/manifest";
import { STUDIO_ACTIONS, STUDIO_ACTION_IDS, isStudioAction } from "./studio/actions";
import { paramsSchema } from "./engine/params";
import { studioLedger, utcToday } from "@/data/studio-ledger";
import { modelTable } from "@/lib/model-tables";

/** One action as the surfaces word it. */
export interface DemoCatalogueAction {
  /** Its name, "Fulfil". */
  label: string;
  /** What it did, as past tense after a count: "fulfilled". */
  done: string;
}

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
  /** The main record's word for a count: "order", "orders". */
  recordWord: (count: number) => string;
  /** A count of the main record: "1 order", "3 orders". */
  noun: (count: number) => string;
}

/** The orders' catalogue: the Rift demo's, and the merchant sales template's, which shares its actions (lib/order-actions.ts). */
export const ORDERS_CATALOGUE: DemoCatalogue = {
  actionIds: ORDER_ACTION_IDS,
  actions: ORDER_ACTIONS,
  manifestActions: () =>
    ORDER_ACTION_IDS.map((id) => {
      const { label, description, destructive, entity, undo } = ORDER_ACTIONS[id];
      return { id, label, description, destructive, entity, undo };
    }),
  action: (id) => (ORDER_ACTION_IDS.includes(id as OrderActionId) ? ORDER_ACTIONS[id as OrderActionId] : undefined),
  entities: () => [{ name: "orders", count: ROW_COUNT, columns: ledgerColumnsForAgents() }],
  recordWord: (count) => (count === 1 ? "order" : "orders"),
  noun: (count) => `${count.toLocaleString("en-US")} ${count === 1 ? "order" : "orders"}`,
};

/** Fernwork Studio's catalogue: its invoices and the actions on them (lib/demos/studio/actions.ts), each with the params it takes. */
const STUDIO_CATALOGUE: DemoCatalogue = {
  actionIds: STUDIO_ACTION_IDS,
  actions: STUDIO_ACTIONS,
  manifestActions: () =>
    STUDIO_ACTION_IDS.map((id) => {
      const { label, description, destructive, entity, undo, params } = STUDIO_ACTIONS[id];
      return { id, label, description, destructive, entity, undo, ...(params ? { params: paramsSchema(params) } : {}) };
    }),
  action: (id) => (isStudioAction(id) ? STUDIO_ACTIONS[id] : undefined),
  entities: () => {
    const ledger = studioLedger(utcToday());
    return [
      { name: "invoices", count: ledger.invoices.length, columns: modelTable("invoices").tools.columnsForAgents() },
      { name: "estimates", count: ledger.estimates.length, columns: modelTable("estimates").tools.columnsForAgents() },
      { name: "clients", count: ledger.clients.length, columns: modelTable("clients").tools.columnsForAgents() },
      { name: "projects", count: ledger.projects.length, columns: modelTable("projects").tools.columnsForAgents() },
      { name: "expenses", count: ledger.expenses.length, columns: modelTable("expenses").tools.columnsForAgents() },
    ];
  },
  recordWord: (count) => (count === 1 ? "invoice" : "invoices"),
  noun: (count) => `${count.toLocaleString("en-US")} ${count === 1 ? "invoice" : "invoices"}`,
};

const CATALOGUES = new Map<string, DemoCatalogue>([
  ["rift", ORDERS_CATALOGUE],
  ["studio", STUDIO_CATALOGUE],
]);

/** A demo's catalogue by its registry id, or undefined. */
export const demoCatalogue = (id: string): DemoCatalogue | undefined => CATALOGUES.get(id);
