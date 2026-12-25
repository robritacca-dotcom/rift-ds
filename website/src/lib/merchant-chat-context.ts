/**
 * What the merchant sales assistant is told about the page, rebuilt from what
 * the browser sends: the orders table's setup and the reader's focus (the
 * orders they ticked, or the text they highlighted and its source). Nothing the
 * browser says is taken as given: columns must be real, orders are looked up in
 * the seeded ledger, a KPI by its label, and text is cut to length. A highlight
 * the ledger cannot name (a heading, a chart's labels) keeps what it sits in,
 * checked as the package's selection shape (`sanitiseSelection`) and written
 * for the model as quoted data (`selectionLines`). Shared by
 * the chat (app/api/merchant-chat) and its starters (app/api/merchant-chat/starters),
 * so the two always read the focus the same way.
 */

import { sanitiseConfirmation as checkConfirmation, sanitiseSelection, selectionLines, type ChatSelection } from "rift-ds/chat/server";
import { DEMO_TABLES, DRAWN_TABLE_IDS } from "@/lib/demos/tables";
import { sanitiseControls } from "@/lib/demos/controls";
import { COLUMN_KEYS, ROW_COUNT, ledgerRows } from "@/data/order-ledger";
import { MERCHANT_KPIS, chartFacts, computeCharts, computeKpis } from "@/data/merchant-sales";
import { ORDER_ACTIONS, ORDER_ACTION_IDS, RIFT_ACTION_IDS, isRiftAction, planAction, skippedText, withEdit, type RiftActionId } from "./order-actions";
import { kindOfId } from "./demos/rift-catalogue";
import { currentLedgerEdits, currentRows } from "./order-ledger-tools";
import { DEMOS, allDemoPages, demoById, type Demo } from "@/data/demos";
import { sectionPeriod, statsDatesOf, storefrontOf, type Controls } from "@/lib/demos/rift-reading";
import { pageFigure, salesDates, sectionOfFigure, statsPeriod } from "@/lib/demos/rollups";
import { inMoneyYear, moneyBehind, spendingByCategory, spendingByMonth, type Movement } from "@/lib/demos/rift-money";
import { STUDIO_TABLES, STUDIO_TABLE_IDS } from "@/lib/demos/studio/tables";
import { STUDIO_ACTION_IDS } from "@/lib/demos/studio/actions";
import { sanitiseActivity } from "@/lib/demos/activity-context";
import { RIFT_RECORD_KINDS, RIFT_RECORD_PAGES, riftRecordId, riftRecordName, riftRecordValues, type RiftRecordPage } from "@/lib/demos/rift-records";
import { STUDIO_RECORD_KINDS, studioPageOf } from "@/lib/demos/studio/kinds";

/* Sized for the page's edits, which ride the same string: every other field is cut to length on its own below. */
const MAX_CONTEXT_CHARS = 2_000_000;
/* The focused orders written out in full, and as ids alone past it. */
const MAX_FOCUS_ROWS = 10;
const MAX_FOCUS_IDS = 500;
const MAX_FOCUS_TEXT = 300;

/** The tables whose ticked rows are named by what they are: each a record of the catalogue. */
type RowsTable = Exclude<RiftRecordPage, "orders">;
const isRowsTable = (value: unknown): value is RowsTable => value !== "orders" && (RIFT_RECORD_PAGES as readonly unknown[]).includes(value);

const isKey = (value: unknown): value is string => typeof value === "string" && COLUMN_KEYS.includes(value);
const shortText = (value: unknown) => (typeof value === "string" ? value.slice(0, 200) : undefined);

const ORDER_ID = /^ORD-\d{7}$/;
let byId: Map<string, ReturnType<typeof ledgerRows>[number]> | null = null;
const baseById = (id: string) => (byId ??= new Map(ledgerRows().map((row) => [row.id, row]))).get(id);
/* An order as the request sees it: the seeded row with the page's edit laid over it. */
const orderById = (id: string) => {
  const row = baseById(id);
  const edit = row && currentLedgerEdits()[id];
  return row && edit ? { ...row, values: withEdit(row.values, edit) } : row;
};

/** An order as the current request sees it, edits included. */
export const currentOrder = (id: string) => orderById(id);

/* How many of an account's or a storefront's movements the model reads. */
const MOVEMENTS_READ = 12;
const movementText = ({ date, name, category, amount, status, account, orders, fees, refunds }: Movement) =>
  `${date}${status === "On the way" ? " (on the way, due then)" : ""} ${category} ${name} ${amount} in ${account}${orders ? `, ${orders.length} orders` : ""}${fees ? `, after ${fees} in fees and ${refunds} in refunds` : ""}`;
/** Where an order's money went, or what last moved through an account or out of a storefront. */
export function moneyLine(page: RiftRecordPage, id: string): string {
  const money = moneyBehind(currentRows());
  if (page === "orders") {
    const trail = money.order(id);
    if (!trail?.received) return "None of its money has reached an account: a storefront collects a paid order when it ships.";
    return `Its money: ${movementText(trail.received)}; its own storefront fee ${trail.fee}.${trail.refunded ? ` Given back: ${movementText(trail.refunded)}.` : ""}`;
  }
  const name = riftRecordName(page, id, currentLedgerEdits());
  const list = page === "accounts" ? money.of(name!) : page === "storefronts" ? money.movements.filter(({ storefront }) => storefront === name) : [];
  return list.length ? `Its latest activity, newest first: ${list.filter(inMoneyYear).slice(0, MOVEMENTS_READ).map(movementText).join("; ")}.` : "";
}

/** The Rift demo's open record as the model reads it, as the request's edits leave it: what "this order" means, and its values. */
export function riftRecordLine(record: { kind: string; id: string }, focused: boolean): string | null {
  const page = RIFT_RECORD_PAGES.find((row) => RIFT_RECORD_KINDS[row].noun === record.kind);
  if (!page) return null;
  return `The reader has the ${record.kind} ${JSON.stringify(riftRecordName(page, record.id, currentLedgerEdits()))} open: "this ${record.kind}" means it${focused ? ", unless the focus above names another" : ', and so do "this" and "it"'}. ${riftRecordFacts(page, record.id)}`;
}

/** A record of the Rift demo written out for the model, as the request's edits leave it: its money and its values. */
export function riftRecordFacts(page: RiftRecordPage, id: string): string {
  const values = riftRecordValues(currentRows(), page, id);
  const noun = RIFT_RECORD_KINDS[page].noun;
  return [
    page === "accounts" ? `Its spending by month: ${JSON.stringify(spendingByMonth(currentRows(), riftRecordName(page, id, currentLedgerEdits())!).map(({ label, amount }) => [label, amount]))}. Over the year by what it went on: ${JSON.stringify(spendingByCategory(currentRows(), riftRecordName(page, id, currentLedgerEdits())!).map(({ category, amount }) => [category, amount]))}.` : "",
    moneyLine(page, id),
    values ? `Its values${page === "orders" ? "" : ", for the last 12 months"}:\n${JSON.stringify(values)}` : page === "customers" ? "It had no orders in the last 12 months." : `The business does not have this ${noun} now: it was removed, or not added yet.`,
  ].join(" ");
}

/** Whether an id names a real order, for checking what the browser sends. */
export const isRealOrder = (id: string) => ORDER_ID.test(id) && Boolean(baseById(id));
const isOrderId = (value: unknown): value is string => typeof value === "string" && isRealOrder(value);

/* Ticked orders' totals, worked out here so "summarise these" needs no tool call. Cancelled orders stay in the counts and out of the money, as the page's figures do. */
function summarise(rows: Record<string, unknown>[]) {
  const counted = rows.filter((row) => row.status !== "Cancelled");
  const sum = (key: string) => counted.reduce((total, row) => total + (typeof row[key] === "number" ? (row[key] as number) : 0), 0);
  const tally = (key: string) =>
    Object.fromEntries(
      Object.entries(rows.reduce<Record<string, number>>((counts, row) => ({ ...counts, [String(row[key])]: (counts[String(row[key])] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]),
    );
  const netRevenue = sum("netRevenue");
  return {
    orders: rows.length,
    cancelled: rows.length - counted.length,
    netRevenue: Math.round(netRevenue),
    marginRate: netRevenue ? Math.round((sum("margin") / netRevenue) * 1000) / 10 : null,
    units: sum("units"),
    byStatus: tally("status"),
    byCategory: tally("category"),
    byCustomerCount: new Set(rows.map((row) => row.customer)).size,
  };
}

/* Past this many ticked customers or products, their names go without totals: each is added up from the whole ledger. */
const MAX_FOCUS_TOTALS = 10;

/* A figure's dates: its page's Key stats filter, or on the Dashboard the filter over its section. */
function figurePeriod(label: string, controls: Controls) {
  const section = sectionOfFigure(label);
  return statsDatesOf(controls) === undefined && section ? sectionPeriod(controls)(section) : statsPeriod(statsDatesOf(controls));
}

/** The reader's focus as the browser sent it, rebuilt from the ledger and known fields. */
export function sanitiseFocus(value: unknown, demo?: unknown, controls?: Controls): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null) return null;
  const focus = value as Record<string, unknown>;
  if (focus.kind === "orders") {
    const count = typeof focus.count === "number" ? Math.max(0, Math.min(Math.floor(focus.count), ROW_COUNT)) : 0;
    if (focus.all === true && count > 0) return { kind: "orders", allMatching: true, count };
    const ids = Array.isArray(focus.ids) ? [...new Set(focus.ids.slice(0, MAX_FOCUS_IDS).filter(isOrderId))] : [];
    if (!ids.length) return null;
    const rows = ids.map((id) => orderById(id)!.values);
    return {
      kind: "orders",
      count: Math.max(count, ids.length),
      ids,
      summary: summarise(rows),
      ...(ids.length <= MAX_FOCUS_ROWS ? { rows } : {}),
    };
  }
  /* Ticked customers or products, by the names the ledger holds; a few come with their totals, looked up here. */
  if (focus.kind === "rows" && isRowsTable(focus.table)) {
    const table = focus.table;
    const count = typeof focus.count === "number" ? Math.max(0, Math.min(Math.floor(focus.count), ROW_COUNT)) : 0;
    if (focus.all === true && count > 0) return { kind: "rows", table, allMatching: true, count };
    const names = Array.isArray(focus.ids)
      ? [...new Set(focus.ids.slice(0, MAX_FOCUS_IDS).filter((name): name is string => typeof name === "string" && riftRecordName(table, riftRecordId(table, name, currentLedgerEdits()), currentLedgerEdits()) === name))]
      : [];
    if (!names.length) return null;
    const rows = names.length <= MAX_FOCUS_TOTALS ? currentRows() : null;
    return { kind: "rows", table, count: Math.max(count, names.length), names, ...(rows ? { totals: names.map((name) => ({ name, ...riftRecordValues(rows, table, riftRecordId(table, name, currentLedgerEdits())) })) } : {}) };
  }
  if (focus.kind === "text" && typeof focus.text === "string" && focus.text.trim()) {
    /* The source is looked up here, never taken from the browser's words: a KPI by its label, a cell by its order and column. */
    /* The figure as the band now shows it, edits included. */
    const sales = demo === "rift" ? sectionPeriod(controls)("sales") : null;
    const dates = sales && sales.id !== "this-month" ? salesDates(sales) : null;
    const band = dates || Object.keys(currentLedgerEdits()).length ? computeKpis(currentRows(), dates?.now, dates?.before) : MERCHANT_KPIS;
    const kpi = band.find((item) => item.label === focus.kpi);
    /* The Rift demo's pages open with figures of their own, looked up the same way. */
    const figure = !kpi && demo === "rift" && typeof focus.kpi === "string" ? pageFigure(focus.kpi, currentRows(), figurePeriod(focus.kpi, controls), storefrontOf(controls)) : null;
    const orderId = !kpi && isOrderId(focus.orderId) ? focus.orderId : null;
    const row = orderId ? orderById(orderId)!.values : null;
    const column = row && isKey(focus.column) ? focus.column : null;
    return {
      kind: "text",
      text: focus.text.slice(0, MAX_FOCUS_TEXT),
      ...(kpi ? { kpi: { label: kpi.label, value: kpi.value, delta: kpi.delta, ...(sales && dates ? { period: sales.dates, against: sales.against } : {}) } } : {}),
      ...(figure ? { figure } : {}),
      ...(orderId ? { orderId, row } : {}),
      ...(column ? { column, value: row![column] } : {}),
      ...(!kpi && !orderId ? { ...withRecord(focus.record), ...withRows(focus.rows) } : {}),
      ...(!kpi && !orderId && typeof focus.section === "string" ? { section: focus.section.slice(0, 60) } : {}),
      /* What a highlight the ledger cannot name sits in: checked as the package's selection shape, never as a fact. */
      ...(!kpi && !orderId ? withSelection(focus.selection) : {}),
    };
  }
  return null;
}

/* A selection the page read, kept only with what says more than the words alone: a heading, its column, or what it sits in. */
function withSelection(value: unknown): { selection?: ChatSelection } {
  const selection = sanitiseSelection(value);
  return selection && (selection.kind === "heading" || selection.around || selection.heading || selection.column) ? { selection } : {};
}

/* The customer or product whose row a highlight sits in, by the name the ledger holds, with its totals looked up here. */
function withRecord(value: unknown): { record?: { table: RowsTable; name: string; totals: unknown } } {
  const { table, name } = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  if (!isRowsTable(table) || typeof name !== "string" || riftRecordName(table, riftRecordId(table, name, currentLedgerEdits()), currentLedgerEdits()) !== name) return {};
  return { record: { table, name, totals: riftRecordValues(currentRows(), table, riftRecordId(table, name, currentLedgerEdits())) } };
}

/* The rows a highlight runs across, looked up as the same rows ticked would be. */
function withRows(value: unknown): { rows?: Record<string, unknown> } {
  const { table, ids } = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const rows = sanitiseFocus({ kind: table === "orders" ? "orders" : "rows", table, ids });
  return rows ? { rows } : {};
}

/** What else the reader still has ticked behind the focus, in one line; null when nothing is. */
export function alsoLine(also: Record<string, unknown>[] | null | undefined): string | null {
  const parts = (also ?? []).flatMap((focus) => {
    if (focus.kind !== "orders" && focus.kind !== "rows") return [];
    const noun = focus.kind === "rows" ? String(focus.table) : "orders";
    if (focus.allMatching) return [`all ${focus.count} ${noun} their table shows`];
    const ids = (focus.ids ?? focus.names) as string[];
    return [`${focus.count} ${Number(focus.count) === 1 ? noun.slice(0, -1) : noun} (${ids.slice(0, MAX_FOCUS_ROWS).join(", ")}${ids.length > MAX_FOCUS_ROWS ? " and more" : ""})`];
  });
  return parts.length ? `The reader also still has these ticked, though they are not what they point at now: ${parts.join("; ")}. "The ticked ones" and "the selected ones" mean them.` : null;
}

/** The focus in a sentence the model reads before anything else in the request, with its data after it. */
export function focusLine(focus: Record<string, unknown> | null, where = "the merchant sales page", first = false): string {
  if (!focus) return "None: the reader is looking at the page as a whole.";
  if (focus.kind === "orders") {
    if (focus.allMatching) return `The reader ticked every order matching the table's current filters and search (${focus.count}). "These" means those orders.`;
    const ids = focus.ids as string[];
    const named = ids.length === 1 ? `order ${ids[0]}` : `${focus.count} orders`;
    return `The reader ticked ${named} in the table. "This", "these" and "it" mean ${ids.length === 1 ? "that order" : "those orders"}.\n${JSON.stringify(focus)}`;
  }
  if (focus.kind === "rows") {
    const table = focus.table as RowsTable;
    const one = RIFT_RECORD_KINDS[table].noun;
    if (focus.allMatching) return `The reader ticked every row of the ${table} table (${focus.count}, as it is filtered now). "These" means those ${table}, not orders.`;
    const names = focus.names as string[];
    return `The reader ticked ${names.length === 1 ? `the ${one} ${names[0]}` : `${focus.count} ${table}`} in the ${table} table. "This", "these" and "it" mean ${names.length === 1 ? `that ${one}` : `those ${table}`}, not orders. Any totals here cover the table's twelve months (placed 2025-11-01 to 2026-10-30): keep to those months in any lookup unless they name another period. For their orders, filter ${one} isAnyOf these names, in one call.\n${JSON.stringify(focus)}`;
  }
  if (focus.kpi) {
    const kpi = focus.kpi as { label: string; period?: string };
    return `The reader highlighted part of the ${kpi.label} figure in the KPI band. "This" and "it" mean the ${kpi.label} figure, as the page facts define it${kpi.period ? `, but for ${kpi.period}, the dates the band is set to, never October` : ""}.\n${JSON.stringify(focus)}`;
  }
  const figure = focus.figure as { label: string; value: string } | undefined;
  if (figure) return `The reader highlighted part of the ${figure.label} figure (${figure.value}) on ${where}. "This" and "it" mean that figure for the dates it gives as its period: how it moved, its months and how it is worked out are here, and what is behind it is in the orders, through your tools.\n${JSON.stringify({ text: focus.text, figure })}`;
  if (focus.column) return `The reader highlighted the ${focus.column} cell of order ${focus.orderId}. "This" and "this value" mean that cell; "this order" means its order.\n${JSON.stringify(focus)}`;
  if (focus.orderId) return `The reader highlighted text in the row of order ${focus.orderId}. "This" means what it says; "this order" means that order.\n${JSON.stringify(focus)}`;
  const { selection, ...rest } = focus as { selection?: ChatSelection };
  const record = focus.record as { table: RowsTable; name: string } | undefined;
  if (record) {
    const one = RIFT_RECORD_KINDS[record.table].noun;
    return `The reader highlighted ${JSON.stringify(focus.text)}${selection?.column ? ` in the ${JSON.stringify(selection.column)} column` : ""} of the ${one} ${record.name}'s row. "This" means that value; "this ${one}" means ${record.name}. The totals here cover the table's twelve months (placed 2025-11-01 to 2026-10-30): keep to those months in any lookup unless they name another period. For its orders, filter ${one} isAnyOf that name.\n${JSON.stringify(rest)}`;
  }
  const rows = focus.rows as { kind: string; table?: string; count: number } | undefined;
  if (rows) {
    const noun = rows.kind === "orders" ? "orders" : rows.table!;
    return `The reader highlighted across ${rows.count} ${rows.count === 1 ? noun.slice(0, -1) : noun} in the ${noun} table: "this" and "these" mean those rows, looked up here, even where the highlight cut a word or a cell short. ${rows.kind === "orders" ? "For more about them, filter orderId isAnyOf these ids" : `Any totals here cover the table's twelve months (placed 2025-11-01 to 2026-10-30): keep to those months in any lookup unless they name another period. For their orders, filter ${noun.slice(0, -1)} isAnyOf these names`}, in one call.\n${JSON.stringify(rest)}`;
  }
  if (selection) return [...selectionLines(selection, { where, first }), JSON.stringify(rest)].join("\n");
  return `The reader highlighted this text on the page. "This" and "it" mean what it says, where it sits.\n${JSON.stringify(focus)}`;
}

/* The visit's change log, latest last: only real actions, counts the ledger could hold. */
/** A change's id, as the page gives each one. */
export const isChangeId = (value: unknown): value is string => typeof value === "string" && /^[\w-]{1,80}$/.test(value);
const MAX_CHANGE_TITLE = 120;

function sanitiseChanges(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.slice(-10).flatMap((entry) => {
    const { action, count, source, undone, id, title, group } = (entry ?? {}) as Record<string, unknown>;
    if (!isRiftAction(action) || typeof count !== "number" || count < 0 || count > ROW_COUNT) return [];
    const client = source === "mcp" && typeof (entry as Record<string, unknown>).client === "string" ? String((entry as Record<string, unknown>).client).replace(/[^\w .-]/g, "").slice(0, 40) : undefined;
    return [{ action, count: Math.floor(count), source: source === "chat" || source === "mcp" ? source : "bar", ...(client ? { client } : {}), ...(isChangeId(id) ? { id } : {}), ...(isChangeId(group) ? { group } : {}), ...(typeof title === "string" && title ? { title: title.replace(/\s+/g, " ").slice(0, MAX_CHANGE_TITLE) } : {}), undone: undone === true }];
  });
}

/* Set only on the message a card's Confirm sends; a typed "yes" has none. */
/* Fernwork Studio's records, by their ids' shape: one a visit made is named the same way. */
const isStudioRecordId = (value: unknown): value is string => studioPageOf(value) !== undefined;
const MAX_STUDIO_COUNT = 1_000;

/* Each demo's actions and record ids, for the marks a card's Confirm, Undo or Dismiss sets: the orders' everywhere but the studio. */
const marksOf = (demo: string | undefined) =>
  demo === "rift"
    ? { actions: RIFT_ACTION_IDS as readonly string[], isId: (value: unknown): value is string => isOrderId(value) || (typeof value === "string" && kindOfId(value) !== undefined), maxCount: ROW_COUNT }
    : demo === "studio"
    ? { actions: STUDIO_ACTION_IDS as readonly string[], isId: isStudioRecordId, maxCount: MAX_STUDIO_COUNT }
    : { actions: ORDER_ACTION_IDS as readonly string[], isId: isOrderId, maxCount: ROW_COUNT };

const sanitiseConfirmation = (value: unknown, demo?: string) => {
  const { actions, isId, maxCount } = marksOf(demo);
  return checkConfirmation(value, { actions, isId, maxCount, maxIds: MAX_FOCUS_IDS });
};

/* Set only on the message a card's Undo or Dismiss sends; typed words have none. */
function sanitiseUndo(value: unknown, demo?: string) {
  const { actions, maxCount } = marksOf(demo);
  const { action, count, dismissed } = (value ?? {}) as Record<string, unknown>;
  if (typeof action !== "string" || !actions.includes(action) || typeof count !== "number" || count < 1 || count > maxCount) return null;
  return { action: action as RiftActionId, count: Math.floor(count), dismissed: dismissed === true };
}

const MAX_PRESSED = 400;
export const sanitisePressed = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.replace(/\s+/g, " ").trim().slice(0, MAX_PRESSED) : null);

/* The rows the reader ticked on a studio table: the table from the studio's own, the ids of the records it holds. */
function sanitiseTicked(value: unknown, demo: string | undefined) {
  if (demo !== "studio") return null;
  const { table, ids } = (value ?? {}) as Record<string, unknown>;
  if (typeof table !== "string" || !(STUDIO_TABLE_IDS as readonly string[]).includes(table) || !Array.isArray(ids)) return null;
  const clean = [...new Set(ids.filter((id): id is string => typeof id === "string" && /^[A-Z]{2,4}-\d{2,5}$/.test(id)))].slice(0, MAX_FOCUS_IDS);
  return clean.length ? { table, ids: clean } : null;
}

/* The record the reader has open, in the panel or on its own page, for a demo with record pages: its kind from a closed list and an id of that kind's shape. */
function sanitiseRecord(value: unknown, demo: string | undefined) {
  const { kind, id } = (value ?? {}) as Record<string, unknown>;
  if (demo === "rift") {
    const rift = RIFT_RECORD_PAGES.find((row) => RIFT_RECORD_KINDS[row].noun === kind);
    return rift && typeof id === "string" && riftRecordName(rift, id) ? { kind, id } : null;
  }
  if (demo !== "studio") return null;
  const page = studioPageOf(id);
  return page && STUDIO_RECORD_KINDS[page].noun === kind ? { kind, id: id as string } : null;
}

/**
 * What each action would do to these orders now, edits included: the dry run
 * for every one, so the model offers a next change only when it would change
 * something, never a refund of orders a cancellation already refunded. `made` is what
 * this message's own press just did, left out: "1 already refunded" beside a
 * refund made a second ago reads as a refund that did nothing.
 */
export function nextStepsLine(ids: string[], made: readonly string[] = []): string | null {
  const orders = ids.flatMap((id) => {
    const order = orderById(id);
    return order ? [{ id, values: order.values }] : [];
  });
  if (!orders.length) return null;
  return ORDER_ACTION_IDS.filter((action) => !made.includes(action)).map((action) => {
    const plan = planAction(action, orders);
    const skipped = skippedText(plan.skipped);
    return `${ORDER_ACTIONS[action].label}: would change ${plan.ids.length}${skipped ? `, leaving alone ${skipped}` : ""}`;
  }).join("; ");
}

/** The table's setup and the reader's focus as the browser sent them, rebuilt from known fields: they land in the prompt. */
/** The names the merchant assistant answers to: the template's, and the Rift demo's. A closed list, so a page can only pick one. */
export const MERCHANT_ASSISTANT_NAMES = ["Larkspur AI", "Rift AI"] as const;
export type MerchantAssistantName = (typeof MERCHANT_ASSISTANT_NAMES)[number];
const isAssistantName = (value: unknown): value is MerchantAssistantName =>
  typeof value === "string" && (MERCHANT_ASSISTANT_NAMES as readonly string[]).includes(value);

/**
 * The demo the chat speaks in: one the registry lists, named by the page, or the
 * Rift demo for its assistant when a page names none. The template (Larkspur AI)
 * is in no demo. A closed list, so a page can only name a demo that exists.
 */
const demoOf = (view: Record<string, unknown>, assistant: MerchantAssistantName): Demo | null =>
  (typeof view.demo === "string" ? (DEMOS.find((demo) => demo.id === view.demo) ?? null) : null) ?? (assistant === "Rift AI" ? (demoById("rift") ?? null) : null);

/** The pages a reader can be on when the chat speaks, and the parts a page can report as on screen (lib/demos/engine/context.tsx): the demo's own, from its registry. Closed lists. */
const pageTitlesOf = (demo: Demo | null) => new Set(demo ? allDemoPages(demo).map((page) => page.title) : []);
const partIdsOf = (demo: Demo | null) => new Set(demo ? demo.parts.map((part) => part.id) : []);

/**
 * One table's setup as the page reports it, held to that table's own columns
 * and kept short: the one sanitiser for the orders table and every other
 * table, so each reaches the model in the same shape.
 */
function sanitiseSetup(setup: Record<string, unknown>, ownKeys: readonly string[]) {
  const known = new Set(ownKeys);
  const own = (key: unknown): key is string => typeof key === "string" && known.has(key);
  const list = (raw: unknown) => (Array.isArray(raw) ? raw.filter(own) : []);
  const hidden = new Set(list(setup.hiddenColumns));
  const order = list(setup.columnOrder);
  return {
    search: shortText(setup.search) ?? "",
    filters: Array.isArray(setup.filters)
      ? (setup.filters as Record<string, unknown>[]).slice(0, 20).flatMap((filter) => {
          if (!own(filter?.column) || typeof filter.operator !== "string") return [];
          const raw = filter.value;
          const clean = typeof raw === "number" ? raw : Array.isArray(raw) ? raw.slice(0, 50).map(String).map((item) => item.slice(0, 200)) : shortText(raw);
          return [{ column: filter.column, operator: filter.operator.slice(0, 30), value: clean ?? null }];
        })
      : [],
    sorts: Array.isArray(setup.sorts) ? (setup.sorts as Record<string, unknown>[]).slice(0, 10).flatMap((sort) => (own(sort?.key) ? [{ key: sort.key, direction: sort.direction === "asc" ? "asc" : "desc" }] : [])) : [],
    visibleColumns: (order.length ? order : [...ownKeys]).filter((key) => !hidden.has(key)),
    grouping: list(setup.grouping),
  };
}

/* Each demo's drawn tables and their columns, by id: the Rift demo's besides Orders (lib/demos/tables.ts), Fernwork Studio's (lib/demos/studio/tables.ts). */
const DRAWN_TABLES_BY_DEMO: Record<string, Record<string, readonly string[]>> = {
  rift: Object.fromEntries(DRAWN_TABLE_IDS.map((id) => [id, DEMO_TABLES[id].columns.map((col) => col.key)])),
  studio: Object.fromEntries(STUDIO_TABLE_IDS.map((id) => [id, STUDIO_TABLES[id].columns.map((col) => col.key)])),
};

/* The other tables' setups, by id, held to the named demo's own tables. */
function sanitiseOtherTables(value: unknown, demo: string): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null) return null;
  const out: Record<string, unknown> = {};
  for (const [id, keys] of Object.entries(DRAWN_TABLES_BY_DEMO[demo] ?? DRAWN_TABLES_BY_DEMO.rift)) {
    const setup = (value as Record<string, Record<string, unknown> | undefined>)[id];
    if (typeof setup !== "object" || setup === null) continue;
    out[id] = sanitiseSetup(setup, keys);
  }
  return Object.keys(out).length ? out : null;
}

/** An agent's message mark, rebuilt: the name it gave, held to letters, digits and a few marks as the MCP keeps one (null when it gave none); null when the message was the reader's. */
export function sanitiseAgentMessage(value: unknown): { from: string | null } | null {
  if (typeof value !== "object" || value === null) return null;
  const from = (value as { from?: unknown }).from;
  const name = typeof from === "string" ? from.replace(/[^\w .-]/g, "").trim().slice(0, 40) : "";
  return { from: name || null };
}

export function sanitiseTableContext(value: unknown): string | null {
  if (typeof value !== "string" || value.length > MAX_CONTEXT_CHARS) return null;
  let view: Record<string, unknown>;
  try {
    view = JSON.parse(value);
  } catch {
    return null;
  }
  if (typeof view !== "object" || view === null) return null;
  const assistant = isAssistantName(view.assistant) ? view.assistant : MERCHANT_ASSISTANT_NAMES[0];
  const demo = demoOf(view, assistant);
  const pageTitles = pageTitlesOf(demo);
  const partIds = partIdsOf(demo);
  /* With the Sales section on other dates, what its band and charts read is said with the rest of the screen (dashboardText), never as October's. */
  const ownDates = sectionPeriod(sanitiseControls(view.controls))("sales").id === "this-month";
  return JSON.stringify({
    assistant,
    /* The demo the chat speaks in, by its registry id; null on the template. */
    demo: demo?.id ?? null,
    page: typeof view.page === "string" && pageTitles.has(view.page) ? view.page : null,
    /* The parts on the reader's screen, as the page's components report them; null from a page that does not say. */
    onScreen: Array.isArray(view.onScreen) ? [...new Set(view.onScreen.filter((id): id is string => typeof id === "string" && partIds.has(id)))] : null,
    /* Whether the page sends a demo store's code, so the Rift demo's assistant can say if an agent is connected. Its shape only (lib/demos/store.ts owns it), since this module also runs in the browser. */
    connected: typeof view.store === "string" && /^[A-Za-z]{2,12}-[A-Za-z0-9]{4,12}$/.test(view.store.trim()),
    /* The orders table's setup, by the same sanitiser as every other table. */
    ...sanitiseSetup(view, COLUMN_KEYS),
    density: view.size === "compact" ? "compact" : "default",
    /* The setups of the other tables drawn on screen (lib/demos/tables.ts), each held to its own columns. */
    tables: sanitiseOtherTables(view.tables, demo?.id ?? "rift"),
    focus: sanitiseFocus(view.focus, demo?.id, sanitiseControls(view.controls)),
    /* What else is still ticked behind the focus, where the page says (the Rift demo). */
    ...(Array.isArray(view.also) ? { also: view.also.slice(0, 3).map((entry) => sanitiseFocus(entry, demo?.id)).filter((entry) => entry !== null) } : {}),
    editedOrders: Object.keys(currentLedgerEdits()).length,
    /* The band as it now reads on the page, once the reader has changed anything: the same function draws it there. */
    kpis: ownDates && Object.keys(currentLedgerEdits()).length ? computeKpis(currentRows()).map(({ label, value, delta }) => ({ label, value, delta })) : null,
    /* The charts as they now read, in the system prompt's own words. */
    charts: ownDates && Object.keys(currentLedgerEdits()).length ? chartFacts(computeCharts(currentRows())) : null,
    changes: sanitiseChanges(view.changes),
    confirmation: sanitiseConfirmation(view.confirmation, demo?.id),
    undo: sanitiseUndo(view.undo, demo?.id),
    /* What a card's press just did on the page (cardPress.tsx), as one line about the reader; typed words have none. */
    pressed: sanitisePressed(view.pressed),
    /* The record the reader has open (an order, an invoice, a client), so "this invoice" has a referent; null elsewhere. */
    record: sanitiseRecord(view.record, demo?.id),
    /* What a panel beside the page shows when it is no record, by its title; null when none is open. */
    openItem: typeof view.openItem === "string" && view.openItem.trim() ? view.openItem.replace(/\s+/g, " ").trim().slice(0, 160) : null,
    /* The Activity list as the reader sees it (lib/demos/activity-context.ts); null from a page without one. */
    activity: demo?.id === "rift" ? sanitiseActivity(view.activity) : null,
    /* The rows the reader ticked on a studio table, so "these" has a referent; null elsewhere. */
    ticked: sanitiseTicked(view.ticked, demo?.id),
    /* Every control on the reader's screen and its value now, as its registration reports it (lib/demos/controls.ts); null from a page without them (the template). */
    controls: sanitiseControls(view.controls),
    /* When this message was an outside agent's, sent through the chat (lib/demos/agentMessage.ts): the name it gave, held to the shape the MCP allows, and the store's id for it. */
    agentMessage: sanitiseAgentMessage(view.agentMessage),
    /* The controls Rift AI set in this conversation, oldest first, each by its label and its from-to. */
    controlChanges: Array.isArray(view.controlChanges)
      ? (view.controlChanges as Record<string, unknown>[]).slice(-20).flatMap((entry) => (typeof entry?.label === "string" && typeof entry.change === "string" ? [{ label: entry.label.slice(0, 80), change: entry.change.slice(0, 160), undone: entry.undone === true }] : []))
      : [],
  });
}

