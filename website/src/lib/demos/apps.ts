/**
 * The demos' working parts, one row per demo: what its manifest is built from
 * (its catalogue of actions and its record types), how its records are read
 * (the ledger, through a store's edits), and the operations on a store that
 * change them. The chat route (app/api/merchant-chat), its context
 * (lib/merchant-chat-context.ts) and the MCP demo tools (lib/demos/mcp.ts) take
 * all of it from the demo a request names, never from one demo by name: so a
 * second demo is a row here, beside its registry row (data/demos/registry.json),
 * with no route, tool or prompt edited for it. A row that is missing a part is a
 * type error, not a runtime surprise.
 *
 * Server-only: the Rift row reaches the store (Redis) and the ledger.
 */

import { LEDGER_TODAY } from "@/data/order-ledger";
import { MERCHANT_SHOWN_COLUMNS } from "@/data/merchant-sales";
import type { OrderActionId } from "@/lib/order-actions";
import { matchingRows, queryData, withLedgerEdits, type QueryInput } from "@/lib/order-ledger-tools";
import { demoCatalogue, type DemoCatalogue } from "./catalogues";
import { CHANGEABLE_TABLES, tableViewProblems, tablesForAgents } from "./table-capabilities";
import type { ModelTableId } from "@/lib/model-tables";
import type { TableChange } from "./engine/table-change";
import type { ControlRequest } from "./controls";
import type { DemoStoreRecord } from "./store";
import * as rift from "./rift";
import { DemoStoreError } from "./store";
import { STUDIO_TABLES, STUDIO_TABLE_IDS } from "./studio/tables";
import { utcToday } from "@/data/studio-ledger";
import { modelTable } from "@/lib/model-tables";

/** A demo's records read through a store's edits, for an agent's questions. */
export interface DemoAppReads {
  /** Records matching filters and a search, sorted and cut to a limit, with only the columns its page shows. */
  list(edits: unknown, input: { filters: QueryInput["filters"]; search: string; sortBy?: string; order: "asc" | "desc"; limit: number }, table?: string): { matching: number; rows: Record<string, unknown>[] };
  /** A count, sum or average, grouped or not, as the chat's query tool answers it, over the named table (the main one when none). */
  query(edits: unknown, input: QueryInput, table?: string): unknown;
}

/** What a demo's store does when a page, its chat or an agent changes it (lib/demos/rift.ts is the Rift demo's). */
export interface DemoAppStore {
  /** The store's record, its change log and its edits. */
  describe(code: string): Promise<{ record: DemoStoreRecord; log: { action: string; count: number; source: string; client?: string; undone?: boolean }[]; edits: unknown }>;
  /** The edits a record's log rebuilds. */
  edits(record: DemoStoreRecord): unknown;
  preview(code: string, action: string, targets: Record<string, unknown>, client?: string): Promise<unknown>;
  previewSequence(code: string, steps: Record<string, unknown>[], client?: string): Promise<unknown>;
  planSummary(code: string, planId: string): Promise<string | null>;
  apply(code: string, planId: string, client?: string): Promise<unknown>;
  undo(code: string, client?: string): Promise<unknown>;
  requestView(code: string, view: TableChange, client: string | undefined, table: string, controls: ControlRequest[]): Promise<unknown>;
  noteAgentCall(code: string, client: string | undefined, failed: boolean): Promise<void>;
}

export interface DemoApp extends DemoCatalogue {
  /** The registry row's id. */
  id: string;
  /** Its assistant's name, from the context's closed list. */
  assistant: "Rift AI";
  /** The demo's today, as YYYY-MM-DD, which its seeded dates are relative to. */
  today: string;
  /** The columns a record's row shows on its page, for an agent's list. */
  shownColumns: readonly string[];
  /** How an agent works with this demo, as demo_overview tells it: which tools read, which change, and what they reach. */
  agentGuide: string;
  /** The tables a view can be set on, the one check for a view, and the tables as an agent reads them. */
  tables: { ids: readonly string[]; problems: (table: string, view: TableChange) => string[]; forAgents: () => unknown };
  reads: DemoAppReads;
  store: DemoAppStore;
}

/* A table's rows matching filters and a search, sorted and cut to a limit: the one listing every demo's other tables share. */
function listTable(id: ModelTableId, { filters, search, sortBy, order, limit }: { filters: QueryInput["filters"]; search: string; sortBy?: string; order: "asc" | "desc"; limit: number }) {
  const rows = modelTable(id).tools.matchingRows(filters, search);
  const sign = order === "asc" ? 1 : -1;
  const sorted = sortBy
    ? [...rows].sort((a, b) => {
        const [x, y] = [a.values[sortBy], b.values[sortBy]];
        return (typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""))) * sign;
      })
    : rows;
  return { matching: rows.length, rows: sorted.slice(0, limit).map((row) => row.values) };
}

const riftApp: DemoApp = {
  ...demoCatalogue(rift.RIFT_DEMO_ID)!,
  id: rift.RIFT_DEMO_ID,
  assistant: "Rift AI",
  today: LEDGER_TODAY,
  shownColumns: MERCHANT_SHOWN_COLUMNS,
  tables: {
    ids: CHANGEABLE_TABLES,
    problems: (table, view) => tableViewProblems(table as ModelTableId, view),
    forAgents: tablesForAgents,
  },
  agentGuide:
    "Read with demo_query. Change orders in two steps: demo_preview (changes nothing; show the person what it will do), then demo_apply once they agree. For several changes in order, give demo_preview steps instead of action: they apply together and demo_undo takes them all back. demo_undo reverses the latest change. demo_show changes a table's view on the person's page: the orders table, or another table named in tables (its columns are there); off that table's page, the person is taken to it. Every control on the person's screen is listed under page.controls with its value now and what it accepts (the side rail's Appearance rows, the bell's count, the table's page and selection, the chat, the panels and the rest); demo_show's controls sets any settable one by its id, with the same notice and Undo the person's own pick gets. Setting chat.message opens Rift AI, the page's own assistant, and sends it that message.",
  reads: {
    list: (edits, input, table) =>
      table && table !== "orders" ? withLedgerEdits(edits as rift.StoreEdits, () => listTable(table as ModelTableId, input)) : withLedgerEdits(edits as rift.StoreEdits, () => {
        const { filters, search, sortBy = "placedOn", order, limit } = input;
        const rows = matchingRows(filters, search);
        const sign = order === "asc" ? 1 : -1;
        const sorted = [...rows].sort((a, b) => {
          const [x, y] = [a.values[sortBy], b.values[sortBy]];
          return (typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""))) * sign;
        });
        return {
          matching: rows.length,
          rows: sorted.slice(0, limit).map((row) => Object.fromEntries(MERCHANT_SHOWN_COLUMNS.map((column) => [column, row.values[column]]))),
        };
      }),
    query: (edits, input, table) => withLedgerEdits(edits as rift.StoreEdits, () => (table && table !== "orders" ? modelTable(table as ModelTableId).tools.queryData(input) : queryData(input))),
  },
  store: {
    describe: rift.describeStore,
    edits: (record) => rift.storeEdits(record).edits,
    preview: (code, action, targets, client) => rift.previewAction(code, action as OrderActionId, targets as rift.Targets, client),
    previewSequence: (code, steps, client) => rift.previewSequence(code, steps as rift.SequenceTargets[], client),
    planSummary: rift.planSummary,
    apply: rift.applyPlan,
    undo: rift.undoLatest,
    requestView: rift.requestView,
    noteAgentCall: rift.noteAgentCall,
  },
};

/* Fernwork Studio changes no records yet (plans/studio-demo.md, Phase 3), so an agent can pair, read and show, and every change is refused in words it can pass on. */
const noChangesYet = (): never => {
  throw new DemoStoreError("Fernwork Studio changes no records yet: an agent can read it and change how its tables show them, with demo_query and demo_show.", 409);
};

const studioApp: DemoApp = {
  ...demoCatalogue("studio")!,
  id: "studio",
  assistant: "Rift AI",
  get today() {
    return utcToday();
  },
  shownColumns: STUDIO_TABLES.invoices.columns.map((col) => col.key),
  agentGuide:
    "Read with demo_query, naming a table (clients, projects, timesheet, estimates, invoices, payments or expenses; invoices when none), by that table's own columns as tables lists them; with list_orders it returns the matching rows. demo_show changes a table's view on the person's page, naming the table; off its page, the person is taken to it. Every control on the person's screen is listed under page.controls with its value now and what it accepts; demo_show's controls sets any settable one by its id. This demo changes no records yet: demo_preview, demo_apply and demo_undo say so. Money is CAD, invoice and estimate totals include 13% HST, and dates move with today.",
  tables: {
    ids: STUDIO_TABLE_IDS,
    problems: (table, view) => tableViewProblems(table as ModelTableId, view),
    forAgents: () => Object.fromEntries(STUDIO_TABLE_IDS.map((id) => [id, { columns: modelTable(id).tools.columnsForAgents(), page_part: `${id}-table` }])),
  },
  reads: {
    list: (_edits, input, table) => listTable((table ?? "invoices") as ModelTableId, { ...input, sortBy: input.sortBy }),
    query: (_edits, input, table) => modelTable((table ?? "invoices") as ModelTableId).tools.queryData(input),
  },
  store: {
    /* The store holds no changes yet: its record, an empty log and no edits. */
    describe: rift.describeStore,
    edits: () => ({}),
    preview: noChangesYet,
    previewSequence: noChangesYet,
    planSummary: async () => null,
    apply: noChangesYet,
    undo: noChangesYet,
    requestView: rift.requestView,
    noteAgentCall: rift.noteAgentCall,
  },
};

/** Every demo's working parts, by id. A demo in the registry with no row here has nothing to run, and the manifest test says so. */
const APPS = new Map<string, DemoApp>([
  [riftApp.id, riftApp],
  [studioApp.id, studioApp],
]);

/** A demo's working parts by its registry id, or undefined. */
export const demoApp = (id: string): DemoApp | undefined => APPS.get(id);

/** The ids of every demo with working parts. */
export const DEMO_APP_IDS: readonly string[] = [...APPS.keys()];
