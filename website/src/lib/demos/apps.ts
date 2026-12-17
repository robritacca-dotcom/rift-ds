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
  list(edits: unknown, input: { filters: QueryInput["filters"]; search: string; sortBy?: string; order: "asc" | "desc"; limit: number }): { matching: number; rows: Record<string, unknown>[] };
  /** A count, sum or average, grouped or not, as the chat's query tool answers it. */
  query(edits: unknown, input: QueryInput): unknown;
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
  /** The tables a view can be set on, the one check for a view, and the tables as an agent reads them. */
  tables: { ids: readonly string[]; problems: (table: string, view: TableChange) => string[]; forAgents: () => unknown };
  reads: DemoAppReads;
  store: DemoAppStore;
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
  reads: {
    list: (edits, { filters, search, sortBy = "placedOn", order, limit }) =>
      withLedgerEdits(edits as rift.StoreEdits, () => {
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
    query: (edits, input) => withLedgerEdits(edits as rift.StoreEdits, () => queryData(input)),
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

/* Fernwork Studio's store cannot pair with an agent yet: its reads work, and every store operation says so plainly (plans/studio-demo.md, Phase 2). */
const notYet = (): never => {
  throw new DemoStoreError("Fernwork Studio does not pair with an agent yet. demo_list names the demos that do.", 409);
};

const studioApp: DemoApp = {
  ...demoCatalogue("studio")!,
  id: "studio",
  assistant: "Rift AI",
  get today() {
    return utcToday();
  },
  shownColumns: STUDIO_TABLES.invoices.columns.map((col) => col.key),
  tables: {
    ids: STUDIO_TABLE_IDS,
    problems: (table, view) => tableViewProblems(table as ModelTableId, view),
    forAgents: () => Object.fromEntries(STUDIO_TABLE_IDS.map((id) => [id, { columns: modelTable(id).tools.columnsForAgents(), page_part: `${id}-table` }])),
  },
  reads: {
    list: (_edits, { filters, search, sortBy = "issued", order, limit }) => {
      const rows = modelTable("invoices").tools.matchingRows(filters, search);
      const sign = order === "asc" ? 1 : -1;
      const sorted = [...rows].sort((a, b) => {
        const [x, y] = [a.values[sortBy], b.values[sortBy]];
        return (typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""))) * sign;
      });
      return { matching: rows.length, rows: sorted.slice(0, limit).map((row) => row.values) };
    },
    query: (_edits, input) => modelTable("invoices").tools.queryData(input),
  },
  store: {
    describe: notYet,
    edits: () => ({}),
    preview: notYet,
    previewSequence: notYet,
    planSummary: notYet,
    apply: notYet,
    undo: notYet,
    requestView: notYet,
    noteAgentCall: async () => undefined,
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
