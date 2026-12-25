/**
 * The model's tools over the order ledger, shared by the table command's route
 * and the Rift demo's chat so the two can never disagree about the data. They
 * run on the server over the same rows the browser shows (the seeded ledger with the visit's edits laid on it), take only real
 * columns and return only what the rows hold. Nothing here writes anything.
 */

import { AsyncLocalStorage } from "node:async_hooks";
import type Anthropic from "@anthropic-ai/sdk";
import type { DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { LEDGER_CHART, LEDGER_COLUMNS, LEDGER_TODAY, ledgerRows } from "@/data/order-ledger";
import { CHART_ASK_KEYS, chartAskSchema, planChart, type ChartAsk, type ChartPlan, type ChartRules, type ChartSource } from "./demos/engine/chart";
import type { TableChange } from "./demos/engine/table-change";
import { layEdits } from "./demos/rift-catalogue";
import type { OrderEdits } from "./order-actions";
import type { DataTableColumnType as ColumnType, DataTableFilter as Filter, DataTableFilterOperator as FilterOperator } from "rift-ds/components/DataTable/DataTable";
import {
  dataTableFilterKind,
  dataTableFilterOperators,
  isValuelessOperator,
  matchesDataTableFilter,
  type DataTableFilterKind as FilterKind,
} from "rift-ds/components/DataTable/filters";

type LooseColumn = { key: string; header: string; type?: ColumnType; options?: { value: string; label?: string }[]; groupable?: boolean; format?: ChartSource["columns"][number]["format"] };

/* A request's page edits (lib/order-actions.ts): the merchant chat runs its tools inside
   withLedgerEdits, so its answers count what the reader changed; everything else reads
   the seeded ledger. */
const ledgerEdits = new AsyncLocalStorage<OrderEdits>();

/** Runs `fn` with the ledger read through these edits. */
export const withLedgerEdits = <T,>(edits: OrderEdits, fn: () => T): T => ledgerEdits.run(edits, fn);

/** The edits the current request reads the ledger through. */
export const currentLedgerEdits = (): OrderEdits => ledgerEdits.getStore() ?? {};

/** The ledger as the current request sees it. */
export function currentRows(): DataTableRow[] {
  return layEdits(ledgerRows(), currentLedgerEdits());
}

const kindOf = (col: LooseColumn): FilterKind => (col.type ? dataTableFilterKind(col.type) : col.options ? "enum" : "text");
/* Free-text columns also take a list (a view's operators): it is how a top-N becomes
   a filter, and how the orders a reader ticked (orderId isAnyOf their ids) become one. */
const operatorsFor = (col: LooseColumn): readonly FilterOperator[] =>
  dataTableFilterOperators(kindOf(col), { view: !col.options });

const FILTER_KINDS: FilterKind[] = ["text", "number", "date", "enum", "tags", "boolean"];
const ALL_OPERATORS = [...new Set(FILTER_KINDS.flatMap((kind) => dataTableFilterOperators(kind, { view: true })))];
const nullable = (schema: object) => ({ anyOf: [schema, { type: "null" }] });

/* The table's own search: any raw value on the row, displayed or not, case insensitive. */
const searchRows = (rows: DataTableRow[], search?: string | null) => {
  const needle = search?.trim().toLowerCase();
  return needle
    ? rows.filter((row) => Object.values(row.values).some((cell) => cell != null && String(cell).toLowerCase().includes(needle)))
    : rows;
};

const filterRows = (rows: DataTableRow[], filters: Omit<Filter, "id">[]) =>
  filters.length === 0
    ? rows
    : rows.filter((row) =>
        filters.every((filter) => matchesDataTableFilter(filter, row.values[filter.column] as Parameters<typeof matchesDataTableFilter>[1])),
      );

const calculate = (metric: string, values: number[]) => {
  if (metric === "count") return values.length;
  if (values.length === 0) return null;
  if (metric === "sum") return values.reduce((a, b) => a + b, 0);
  if (metric === "avg") return values.reduce((a, b) => a + b, 0) / values.length;
  const sorted = [...values].sort((a, b) => a - b);
  if (metric === "min") return sorted[0];
  if (metric === "max") return sorted[sorted.length - 1];
  return sorted[Math.min(sorted.length - 1, Math.floor((Number(metric.slice(1)) / 100) * sorted.length))];
};

const round = (value: number | null) => (value === null ? null : Math.round(value * 100) / 100);

/* What the page's Margin figure is: money over money, so a large order counts for more than a small one. */
const marginRate = (rows: DataTableRow[]) => {
  const total = (key: string) => rows.reduce((sum, row) => sum + (Number(row.values[key]) || 0), 0);
  const revenue = total("netRevenue");
  return revenue > 0 ? (total("margin") / revenue) * 100 : null;
};

export type QueryInput = { filters: Omit<Filter, "id">[]; search?: string | null; group_by: string | null; metric: string; metric_column: string | null; order: "asc" | "desc"; limit: number };

export type ColumnValuesInput = { column: string; contains: string | null; limit: number };

/**
 * One table the model can drive: its columns, the rows it reads and what one
 * row is called. Orders is the ledger itself; the Rift demo's Customers and
 * Products tables are rollups of it (lib/demos/rollups.ts). Every schema and
 * tool below is built from the table's own columns, so an answer can only
 * name a column that table has.
 */
export type ModelTable = {
  columns: readonly LooseColumn[];
  rows: () => DataTableRow[];
  /** What one row is, plural ("orders", "customers"), in the tools' words. */
  rowNoun: string;
  /** The rules its charts keep, from its row in the tables' registry. */
  chart?: ChartRules;
  /** The day its records run to, read when a chart is drawn. */
  today?: () => string;
};

/** What a chart may be asked for over some tables, named by `table`. One schema for every table: the plan holds each column to the table's own. */
export const chartToolSchema = (ids: readonly string[]) => {
  const filter = { type: "object", additionalProperties: false, required: ["column", "operator", "value"], properties: { column: { type: "string" }, operator: { type: "string", enum: ALL_OPERATORS }, value: { anyOf: [{ type: "string" }, { type: "number" }, { type: "array", items: { type: "string" } }, { type: "null" }] } } };
  return {
    type: "object",
    additionalProperties: false,
    required: ["table", ...CHART_ASK_KEYS],
    properties: {
      table: { type: "string", enum: [...ids], description: "The table to chart" },
      ...chartAskSchema({ type: "array", items: filter, description: "The rows it covers, by the table's own conditions; an empty list for all" }, CHART_METRICS),
    },
  };
};
const CHART_METRICS = ["count", "sum", "avg", "min", "max", "p50", "p90", "margin_rate"];

/** The schemas, prompt text and lookups for one table. */
export function tableTools(table: ModelTable) {
  const COLUMNS = table.columns;
  const KEYS = COLUMNS.map((col) => col.key);
  const BY_KEY = new Map(COLUMNS.map((col) => [col.key, col]));
  const noun = table.rowNoun;
  /* Money over money needs the row's margin in dollars, which only the ledger carries. */
  const hasMarginRate = BY_KEY.has("margin") && BY_KEY.has("netRevenue");

  const FILTER_SCHEMA = {
    type: "object",
    additionalProperties: false,
    required: ["column", "operator", "value"],
    properties: {
      column: { type: "string", enum: KEYS },
      operator: { type: "string", enum: [...new Set(ALL_OPERATORS)] },
      value: {
        description: "A string or number; a list of strings for set operators; a [low, high] list of strings for between; null for operators that take no value.",
        anyOf: [{ type: "string" }, { type: "number" }, { type: "array", items: { type: "string" } }, { type: "null" }],
      },
    },
  } as const;

  /** A table change as JSON schema: it can only name real columns. */
  const VIEW_SCHEMA = {
    type: "object",
    additionalProperties: false,
    required: ["search", "filters", "sorts", "visibleColumns", "pinnedColumns", "grouping", "density"],
    properties: {
      search: nullable({ type: "string" }),
      filters: nullable({ type: "array", items: FILTER_SCHEMA }),
      sorts: nullable({
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["key", "direction"],
          properties: { key: { type: "string", enum: KEYS }, direction: { type: "string", enum: ["asc", "desc"] } },
        },
      }),
      visibleColumns: nullable({ type: "array", items: { type: "string", enum: KEYS } }),
      pinnedColumns: nullable({ type: "array", items: { type: "string", enum: KEYS } }),
      grouping: nullable({ type: "array", items: { type: "string", enum: KEYS } }),
      density: nullable({ type: "string", enum: ["default", "compact"] }),
    },
  };

  /** The columns as data, for an agent over MCP: the same keys, types, operators and choices the prompts list. */
  const columnsForAgents = () =>
    COLUMNS.map((col) => ({
      key: col.key,
      header: col.header,
      type: col.type ?? "text",
      operators: operatorsFor(col),
      ...(col.options ? { choices: col.options.map((option) => option.value) } : {}),
      ...(col.groupable ? { groupable: true } : {}),
    }));

  /** The columns as the system prompts list them. */
  const COLUMNS_TEXT = `Columns (key | header | type | filter operators | choices):
${COLUMNS.map((col) =>
  [col.key, col.header, col.type ?? "text", operatorsFor(col).join(","), col.options?.map((option) => option.value).join(", ") ?? ""].join(" | ") +
  (col.groupable ? " | groupable" : ""),
).join("\n")}`;

  const metrics = ["count", "sum", "avg", "min", "max", "p50", "p90", "p95", "p99", ...(hasMarginRate ? ["margin_rate"] : [])];

  /** The two lookups, as the model reads them. */
  const TOOLS: Anthropic.Tool[] = [
    {
      name: "query_data",
      description: `Runs a count or calculation over the ${noun}, optionally filtered, searched and grouped, and returns the top results. Filters use the same columns and operators as the table.${hasMarginRate ? " margin_rate is the margin as a percentage of net revenue, taking no metric_column: use it for any margin figure over more than one order, never an average of marginPct." : ""}`,
      strict: true,
      input_schema: {
        type: "object",
        additionalProperties: false,
        required: ["filters", "search", "group_by", "metric", "metric_column", "order", "limit"],
        properties: {
          filters: { type: "array", items: FILTER_SCHEMA },
          search: nullable({ type: "string" }),
          group_by: nullable({ type: "string", enum: KEYS }),
          metric: { type: "string", enum: metrics },
          metric_column: nullable({ type: "string", enum: KEYS }),
          order: { type: "string", enum: ["asc", "desc"] },
          limit: { type: "integer" },
        },
      } as unknown as Anthropic.Tool["input_schema"],
    },
    {
      name: "column_values",
      description: `Lists a column's distinct values with how many ${noun} hold each, most common first, optionally only those containing some text. Use it to find exact names.`,
      strict: true,
      input_schema: {
        type: "object",
        additionalProperties: false,
        required: ["column", "contains", "limit"],
        properties: {
          column: { type: "string", enum: KEYS },
          contains: nullable({ type: "string" }),
          limit: { type: "integer" },
        },
      } as unknown as Anthropic.Tool["input_schema"],
    },
  ];

  /** What is wrong with a set of filters: a condition the column doesn't take, or a value of the wrong shape. */
  function filterProblems(filters: Omit<Filter, "id">[]) {
    const problems: string[] = [];
    for (const filter of filters) {
      const col = BY_KEY.get(filter.column);
      if (!col) problems.push(`Unknown column ${filter.column}.`);
      else if (!operatorsFor(col).includes(filter.operator)) problems.push(`${filter.column} does not take ${filter.operator}; it takes ${operatorsFor(col).join(", ")}.`);
      else if (filter.operator === "between" && !(Array.isArray(filter.value) && filter.value.length === 2)) problems.push(`${filter.column} between needs a [low, high] list.`);
      else if (["isAnyOf", "isNoneOf", "hasAnyOf", "hasAllOf", "hasNoneOf"].includes(filter.operator) && !Array.isArray(filter.value)) problems.push(`${filter.column} ${filter.operator} needs a list.`);
      else if (!isValuelessOperator(filter.operator) && (filter.value == null || filter.value === "")) problems.push(`${filter.column} ${filter.operator} needs a value.`);
    }
    return problems;
  }

  /** What stops a change to this table being applied: the one check for every table, whoever asks (Rift AI, the table command, an agent's demo_show). */
  function viewProblems(view: TableChange) {
    const problems = filterProblems(view.filters ?? []);
    for (const key of [...(view.sorts ?? []).map((sort) => sort.key), ...(view.visibleColumns ?? []), ...(view.pinnedColumns ?? []), ...(view.grouping ?? [])]) {
      if (!BY_KEY.has(key)) problems.push(`The ${table.rowNoun} table has no column ${key}.`);
    }
    for (const key of view.grouping ?? []) if (BY_KEY.has(key) && !BY_KEY.get(key)!.groupable) problems.push(`${key} cannot be grouped.`);
    /* The table draws one level of groups, and a table with no columns shows nothing at all. */
    if ((view.grouping?.length ?? 0) > 1) problems.push("The table groups by one column at a time.");
    if (view.visibleColumns && !view.visibleColumns.length) problems.push("The table needs at least one column shown.");
    return [...new Set(problems)];
  }

  /** The rows a set of filters and a search leave. */
  const matchingRows = (filters: Omit<Filter, "id">[], search?: string | null) => searchRows(filterRows(table.rows(), filters), search);

  function queryData(input: QueryInput) {
    const problems = filterProblems(input.filters);
    if (problems.length) return { error: problems.join(" ") };
    if (input.metric === "margin_rate" && !hasMarginRate) return { error: "margin_rate is not available on this table." };
    if (input.metric !== "count" && input.metric !== "margin_rate" && !input.metric_column) return { error: `${input.metric} needs a metric_column.` };
    const rows = matchingRows(input.filters, input.search);
    const valueOf = (list: DataTableRow[]) => {
      if (input.metric === "margin_rate") return marginRate(list);
      const values = input.metric === "count" ? new Array<number>(list.length).fill(0) : list.map((row) => row.values[input.metric_column!]).filter((value): value is number => typeof value === "number");
      return calculate(input.metric, values);
    };
    if (!input.group_by) return { matching_orders: rows.length, value: round(valueOf(rows)) };
    const groups = new Map<string, DataTableRow[]>();
    for (const row of rows) {
      const raw = row.values[input.group_by];
      const key = raw == null || raw === "" ? "(empty)" : String(raw);
      const list = groups.get(key);
      if (list) list.push(row);
      else groups.set(key, [row]);
    }
    const results = [...groups].map(([group, list]) => ({ group, orders: list.length, value: round(valueOf(list)) }));
    results.sort((a, b) => ((a.value ?? 0) - (b.value ?? 0)) * (input.order === "asc" ? 1 : -1));
    return { matching_orders: rows.length, group_count: results.length, results: results.slice(0, Math.min(input.limit, 100)) };
  }

  /** A chart over this table, as `id` names it: the ask run over the same rows, filters and calculations as every query above (engine/chart.ts owns the rules). */
  const chart = (id: string, ask: ChartAsk): ChartPlan =>
    planChart(
      {
        table: id,
        noun,
        columns: COLUMNS,
        match: matchingRows,
        problems: filterProblems,
        metrics,
        rules: table.chart,
        today: table.today?.(),
        calculate: ({ metric, column }, rows) =>
          metric === "margin_rate" ? marginRate(rows) : calculate(metric, metric === "count" ? new Array<number>(rows.length).fill(0) : rows.map((row) => row.values[column!]).filter((value): value is number => typeof value === "number")),
      },
      ask,
    );

  function columnValues(input: ColumnValuesInput) {
    const counts = new Map<string, number>();
    const needle = input.contains?.toLowerCase();
    for (const row of table.rows()) {
      const raw = row.values[input.column];
      for (const value of Array.isArray(raw) ? raw : [raw]) {
        if (value == null || value === "") continue;
        const text = String(value);
        if (needle && !text.toLowerCase().includes(needle)) continue;
        counts.set(text, (counts.get(text) ?? 0) + 1);
      }
    }
    return { distinct: counts.size, values: [...counts].sort((a, b) => b[1] - a[1]).slice(0, Math.min(input.limit, 100)).map(([value, orders]) => ({ value, orders })) };
  }

  return { KEYS, VIEW_SCHEMA, COLUMNS_TEXT, TOOLS, columnsForAgents, filterProblems, viewProblems, matchingRows, queryData, columnValues, chart };
}

/* The order ledger, as the merchant chat, Rift AI, the MCP tools and the Orders table's command read it: built once, and lib/model-tables.ts hands out this same one for "orders". */
export const ledgerTools = tableTools({ columns: LEDGER_COLUMNS as readonly LooseColumn[], rows: currentRows, rowNoun: "orders", chart: LEDGER_CHART, today: () => LEDGER_TODAY });

/** A table change over the ledger as JSON schema: it can only name real columns. */
export const VIEW_SCHEMA = ledgerTools.VIEW_SCHEMA;
/** The ledger's columns as data, for an agent over MCP (lib/demos/mcp.ts). */
export const ledgerColumnsForAgents = ledgerTools.columnsForAgents;
/** The ledger's columns as the system prompts list them. */
export const LEDGER_COLUMNS_TEXT = ledgerTools.COLUMNS_TEXT.split("\n").filter((line) => !line.startsWith("storefront |")).join("\n");
/** The one column left out of them: only the Rift demo's table shows storefronts, so the table command on the labs bench never offers one. */
export const STOREFRONT_COLUMN_TEXT = ledgerTools.COLUMNS_TEXT.split("\n").find((line) => line.startsWith("storefront |"))!;
/** A tool or schema over the ledger with that column gone from every list a model picks from, for a page that never shows it. */
export const withoutStorefront = <T,>(schema: T): T =>
  JSON.parse(JSON.stringify(schema, (_, value: unknown) => (Array.isArray(value) ? value.filter((entry) => entry !== "storefront") : value))) as T;
/** The two lookups over the ledger, as the model reads them. */
export const LEDGER_TOOLS = ledgerTools.TOOLS;
/** The ledger rows a set of filters and a search leave. */
export const matchingRows = ledgerTools.matchingRows;
export const queryData = ledgerTools.queryData;
export const columnValues = ledgerTools.columnValues;
/** What is wrong with a set of filters over the ledger. */
export const filterProblems = ledgerTools.filterProblems;
/** What stops a ledger table change being applied. */
export const viewProblems = ledgerTools.viewProblems;

export const describeQuery = (input: { filters: unknown[]; group_by: string | null; metric: string; metric_column: string | null }) =>
  `${input.metric}${input.metric_column ? ` of ${input.metric_column}` : ""}${input.group_by ? ` by ${input.group_by}` : ""}${input.filters.length ? ` (${input.filters.length} filters)` : ""}`;
