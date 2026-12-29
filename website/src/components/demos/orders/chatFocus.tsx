"use client";

/**
 * What Rift AI is looking at. The reader puts something in
 * front of it by ticking rows or highlighting text, which is read for its source:
 * the KPI card, the cell or the section it came from. With neither, it looks at
 * the page, which is "Sales" until the table is
 * filtered or searched and then the orders that match. The last thing the reader
 * did wins, and the composer note's clear button goes back to the page.
 *
 * This module owns the focus's shape, what it is called (the note, the chip on a
 * sent message, the welcome chips), what the request carries, and the page
 * effects that answer it: a flash on the rows an answer names, and the way a
 * sent message's chip brings its focus back. The server rebuilds every part of
 * it from the ledger (lib/merchant-chat-context.ts), and the engine reads the rows
 * and the record by their ids from the store.
 */

import React from "react";
import { ReaderFocusProvider, useGeneratedStarters, useReaderFocus, type ReaderFocus, type Starter } from "rift-ds/chat";
import { DocumentChip } from "rift-ds/components/DocumentChip/DocumentChip";
import type { ChatSelection, SentReaderFocus, SentReaderFocusState } from "rift-ds/chat";
import type { FlatEdits } from "@/lib/demos/rift-catalogue";
import { riftRecordId } from "@/lib/demos/rift-records";
import { LEDGER_COLUMNS } from "@/data/order-ledger";
import { MERCHANT_KPIS } from "@/data/merchant-sales";
import type { DataTableHandle } from "rift-ds/components/DataTable/DataTable";
import styles from "./orders.module.css";

export type ChatFocus =
  | { kind: "orders"; ids: string[]; all: boolean }
  /** Ticked rows of a table that adds the orders up by customer or product (the Rift demo's), by the names its rows are keyed on. */
  | { kind: "rows"; table: RowsTable; ids: string[]; all: boolean }
  /** A highlight and its source: the KPI card it sits in, or the order and column, the section around it, and what it sits in (`describeSelection`). */
  | { kind: "text"; text: string; kpi: string | null; orderId: string | null; column: string | null; section: string | null; selection?: ChatSelection; /** The customer or product whose row it sits in (the Rift demo's). */ record?: { table: RowsTable; name: string }; /** The rows a highlight runs across, when it holds several (the Rift demo's). */ rows?: { table: "orders" | RowsTable; ids: string[] } }
  /** The record open beside the page (the Rift demo's), by its id and its name. */
  | { kind: "record"; page: "orders" | RowsTable; id: string; name: string }
  /** Anything else open beside the page, by its panel's title: a line of the activity log, say. Every docked panel names itself (rift-ds's Drawer), so none is missed. */
  | { kind: "item"; name: string };

export type RowsTable = "customers" | "products" | "storefronts" | "accounts";
const ROW_NOUNS = { customers: "customer", products: "product", storefronts: "storefront", accounts: "account" } as const;

/** The page when nothing is focused: whether the table is narrowed from its opening setup, and to how many orders. */
export type PageView = { filtered: boolean; count: number; /** The one storefront the table is narrowed to, where it is one (the Rift demo). */ storefront?: string | null };

/* As many ids as the request carries; past it the server is told the count and the table's filters instead. */
const MAX_FOCUS_IDS = 500;
const MAX_FOCUS_TEXT = 300;

const HEADERS = new Map((LEDGER_COLUMNS as readonly { key: string; header: string }[]).map((col) => [col.key, col.header]));
const headerOf = (key: string) => HEADERS.get(key) ?? key;

/* ------------------------------------------------- what is pointed at */

/* A highlight past this is a passage, not a phrase; the note and the request carry its start. */
const MAX_HIGHLIGHT = 300;
const ORDER_ID = /^ORD-\d{7}$/;

/**
 * What the library says the reader points at (ReaderFocusProvider), in this
 * chat's terms: the ticked orders, or a highlight with the KPI card, order and
 * column it sits in, so "$32.7M" arrives as the Net revenue figure and not as a
 * bare number. A row that is not an order names none, and travels with its row
 * and section as described text. A demo with records of its own starts from
 * this and adds them (demos/riftFocus.ts).
 */
export function ordersFocus(focus: ReaderFocus): ChatFocus | null {
  if (focus.kind === "rows") return focus.table === "orders" ? { kind: "orders", ids: [...focus.ids], all: focus.all } : null;
  if (focus.kind === "record") return { kind: "item", name: focus.label };
  const { selection, place, range } = focus;
  const orderId = place.row && ORDER_ID.test(place.row) ? place.row : null;
  const holder = range.commonAncestorContainer;
  const section = (holder instanceof Element ? holder : holder.parentElement)?.closest("[aria-label]")?.getAttribute("aria-label") ?? null;
  return {
    kind: "text",
    text: selection.text.slice(0, MAX_HIGHLIGHT),
    kpi: selection.source ?? null,
    orderId,
    column: orderId && place.column && HEADERS.has(place.column) ? place.column : null,
    section,
    selection,
  };
}

/* ------------------------------------------------------------- state */

type FocusValue = {
  focus: ChatFocus | null;
  getFocus: () => ChatFocus | null;
  setFocus: (focus: ChatFocus | null) => void;
  /** What else is still ticked, behind the focus. */
  getAlso: () => ChatFocus[];
  /** Says the reader moved to another page. */
  leave: () => void;
  pageView: PageView;
  setPageView: (view: PageView) => void;
  /** Brings a sent message's focus back: ticks its rows again and points at where it was. */
  restore: (focus: ChatFocus) => void;
};

const FocusContext = React.createContext<FocusValue | null>(null);

/** The chat's focus, for the screen that watches the page and the widget that names it. */
export function useChatFocus() {
  const value = React.useContext(FocusContext);
  if (!value) throw new Error("useChatFocus needs ChatFocusProvider");
  return value;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Holds the focus. The transport reads it at send time, so it rides a ref beside
 * the state the note draws from; restoring ticks rows through the table's bridge.
 */
type ChatFocusProviderProps = {
  bridge: React.RefObject<Pick<DataTableHandle, "setSelectedIds"> | null>;
  /** The host's other tables, by id, so a sent chip ticks its rows again there. */
  tables?: { get: (id: string) => Pick<DataTableHandle, "setSelectedIds"> | null };
  /** Names each thing the reader points at in this chat's terms; `ordersFocus` unless a demo has records of its own. Keep it a stable function. */
  follow?: (focus: ReaderFocus) => ChatFocus | null;
  children: React.ReactNode;
};

export function ChatFocusProvider(props: ChatFocusProviderProps) {
  return (
    <ReaderFocusProvider>
      <NamedFocus {...props} />
    </ReaderFocusProvider>
  );
}

/* Points at a focus on the page again: its rows ticked where their table is drawn, and flashed. */
function pointAt(focus: ChatFocus, bridge: ChatFocusProviderProps["bridge"], tables: ChatFocusProviderProps["tables"]) {
  if (focus.kind === "orders" && !focus.all) bridge.current?.setSelectedIds(focus.ids);
  if (focus.kind === "rows" && !focus.all) tables?.get(focus.table)?.setSelectedIds(focus.ids);
}
function flashFocus(focus: ChatFocus) {
  if (focus.kind === "orders" || focus.kind === "rows") flashRows(focus.ids, { scroll: true });
  if (focus.kind === "text" && focus.orderId) flashRows([focus.orderId], { scroll: true });
}

function usePageView() {
  const [pageView, setPageViewState] = React.useState<PageView>({ filtered: false, count: 0 });
  const setPageView = React.useCallback((next: PageView) => setPageViewState((current) => (same(current, next) ? current : next)), []);
  return { pageView, setPageView };
}

/* The focus as the library follows it, each part named once by `follow` and kept, so a sent chip can hand the same one back. */
function NamedFocus({ bridge, tables, follow = ordersFocus, children }: ChatFocusProviderProps) {
  const reader = useReaderFocus();
  const { read, clear, leave, show } = reader;
  const { pageView, setPageView } = usePageView();
  const [named] = React.useState(() => ({ byFocus: new WeakMap<ReaderFocus, { focus: ChatFocus | null }>(), back: new WeakMap<ChatFocus, ReaderFocus>() }));
  const nameOf = React.useCallback(
    (from: ReaderFocus | null) => {
      if (!from) return null;
      let held = named.byFocus.get(from);
      if (!held) {
        held = { focus: follow(from) };
        named.byFocus.set(from, held);
        if (held.focus) named.back.set(held.focus, from);
      }
      return held.focus;
    },
    [follow, named],
  );
  const focus = nameOf(reader.focus);
  const getFocus = React.useCallback(() => nameOf(read().focus), [nameOf, read]);
  const getAlso = React.useCallback(() => read().others.map(nameOf).filter((entry): entry is ChatFocus => entry !== null), [nameOf, read]);
  /* The one thing set by hand is nothing: the note's clear button and the demo's Reset. */
  const setFocus = React.useCallback((next: ChatFocus | null) => void (next ? undefined : clear()), [clear]);
  const restore = React.useCallback(
    (next: ChatFocus) => {
      const from = named.back.get(next);
      if (from) show(from);
      pointAt(next, bridge, tables);
      flashFocus(next);
    },
    [named, show, bridge, tables],
  );
  const value = React.useMemo(
    () => ({ focus, getFocus, setFocus, getAlso, leave, pageView, setPageView, restore }),
    [focus, getFocus, setFocus, getAlso, leave, pageView, setPageView, restore],
  );
  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

/* ------------------------------------------------------- page effects */

/**
 * A pulse on the rows an answer names, or a restored chip points at, among those
 * the table is drawing. The animation removes its own mark, so nothing times it.
 */
export function flashRows(ids: string[], { scroll = false } = {}) {
  const rows = [...new Set(ids)].flatMap((id) => [...document.querySelectorAll<HTMLElement>(`tbody tr[data-row="${CSS.escape(id)}"]`)]);
  for (const row of rows) {
    row.removeAttribute("data-chat-mentioned");
    void row.offsetWidth; /* restart the animation on a row already pulsing */
    row.setAttribute("data-chat-mentioned", "");
    row.addEventListener("animationend", () => row.removeAttribute("data-chat-mentioned"), { once: true });
  }
  if (scroll) rows[0]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

/** The order ids a reply names, in the order it names them. */
export const namedOrders = (text: string) => [...new Set(text.match(/ORD-\d{7}/g) ?? [])];

/* -------------------------------------------------------------- words */

const RECORD_ICONS = { orders: "receipt_long", customers: "group", products: "inventory_2", storefronts: "storefront", accounts: "account_balance" } as const;

/** Where a highlight came from, in the reader's words: the figure, or the order and column. */
function sourceOf(focus: Extract<ChatFocus, { kind: "text" }>): string | null {
  if (focus.kpi) return focus.kpi;
  if (focus.orderId) {
    /* The highlight is the id itself: name its column alone, or the note repeats it. */
    if (focus.text === focus.orderId) return focus.column ? headerOf(focus.column) : null;
    return focus.column ? `${focus.orderId} · ${headerOf(focus.column)}` : focus.orderId;
  }
  /* A customer's or product's row, by its name and the column's header as the page draws it. */
  if (focus.record) {
    const column = focus.selection?.column;
    if (focus.text === focus.record.name) return column ?? null;
    return column ? `${focus.record.name} · ${column}` : focus.record.name;
  }
  return null;
}

/**
 * What the focus is called, and its mark: `label` names it on a sent message's
 * chip, `note` is the composer's line. A highlight names its source after it, so
 * the reader can see what the chat took it to be.
 */
export function focusLabel(focus: ChatFocus | null, pageView: PageView, pageTitle = "Sales"): { label: string; note: string; icon: string } {
  if (!focus) {
    if (!pageView.filtered) return { label: pageTitle, note: `Looking at “${pageTitle}”`, icon: "description" };
    const label = `${pageView.count.toLocaleString("en-US")} ${pageView.count === 1 ? "order" : "orders"}`;
    return { label, note: `Looking at ${label}`, icon: "filter_list" };
  }
  if (focus.kind === "text") {
    const source = sourceOf(focus);
    return {
      label: source ? `${focus.text} · ${source}` : focus.text,
      note: source ? `Looking at “${focus.text}” · ${source}` : `Looking at “${focus.text}”`,
      icon: focus.kpi ? (MERCHANT_KPIS.find((kpi) => kpi.label === focus.kpi)?.icon ?? "format_quote") : "format_quote",
    };
  }
  if (focus.kind === "record") return { label: focus.name, note: `Looking at ${focus.name}`, icon: RECORD_ICONS[focus.page] };
  if (focus.kind === "item") return { label: focus.name, note: `Looking at “${focus.name}”`, icon: "article" };
  const count = focus.ids.length.toLocaleString("en-US");
  const noun = focus.kind === "rows" ? focus.table : "orders";
  if (focus.all) return { label: `All ${count} ${noun}`, note: `Looking at all ${count} ${noun}`, icon: "table_rows" };
  const label = focus.ids.length === 1 ? focus.ids[0] : `${count} ${noun}`;
  return { label, note: `Looking at ${label}`, icon: "table_rows" };
}

/**
 * The written welcome chips for a focus, in the abstract wording of the starter
 * route's intents: shown while the model writes its own, and kept when it
 * writes none (switched off, over budget, or nothing fit a chip).
 */
export function focusStarters(focus: ChatFocus): Starter[] {
  if (focus.kind === "item") {
    return [
      { id: "focus-item-about", label: "Tell me more about this" },
      { id: "focus-item-changed", label: "What did this change?" },
      { id: "focus-item-stands", label: "Does this still stand?" },
    ];
  }
  if (focus.kind === "text") {
    if (focus.kpi) {
      return [
        { id: "focus-kpi-drove", label: "What drove this?" },
        { id: "focus-kpi-change", label: "How has this changed?" },
        { id: "focus-kpi-show", label: "Show the orders behind this" },
      ];
    }
    if (focus.orderId) {
      return [
        { id: "focus-text-explain", label: "What does this mean?" },
        { id: "focus-text-order", label: "Tell me about this order" },
        { id: "focus-text-like", label: "Show orders like this one" },
      ];
    }
    return [
      { id: "focus-text-explain", label: "What does this mean?" },
      { id: "focus-text-why", label: "Why is this the figure?" },
      { id: "focus-text-show", label: "Show the orders behind this" },
    ];
  }
  /* An open record reads as its one row does. */
  if (focus.kind === "record") return focusStarters(rowOf(focus));
  if (focus.kind === "rows") {
    const noun = ROW_NOUNS[focus.table];
    return focus.ids.length === 1
      ? [
          { id: "focus-row-about", label: `Tell me about this ${noun}` },
          { id: "focus-row-change", label: "How has this changed?" },
          { id: "focus-row-show", label: `Show this ${noun}'s orders` },
        ]
      : [
          { id: "focus-rows-compare", label: "How do these compare?" },
          { id: "focus-rows-total", label: "What do these add up to?" },
          { id: "focus-rows-show", label: "Show the orders behind these" },
        ];
  }
  return focus.ids.length === 1
    ? [
        { id: "focus-one-summary", label: "Summarise this order" },
        { id: "focus-one-late", label: "Is this order on time?" },
        { id: "focus-one-customer", label: "Show this customer's orders" },
      ]
    : [
        { id: "focus-many-total", label: "What do these add up to?" },
        { id: "focus-many-overdue", label: "Which of these are overdue?" },
        { id: "focus-many-show", label: "Show only these orders" },
      ];
}

/* An open record as the one row it is in its table. */
const rowOf = ({ page, id, name }: Extract<ChatFocus, { kind: "record" }>): Exclude<ChatFocus, { kind: "text" | "record" | "item" }> => (page === "orders" ? { kind: "orders", ids: [id], all: false } : { kind: "rows", table: page, ids: [name], all: false });

/** The focus as the request carries it: the ids capped, the text cut to length. The server rebuilds the rest. */
export function focusForRequest(focus: ChatFocus | null) {
  /* An open record goes as the request's `record`, and anything else open as its `openItem`, not its focus. */
  if (!focus || focus.kind === "record" || focus.kind === "item") return undefined;
  if (focus.kind === "text") return { ...focus, text: focus.text.slice(0, MAX_FOCUS_TEXT) };
  return { kind: focus.kind, ...(focus.kind === "rows" ? { table: focus.table } : {}), count: focus.ids.length, all: focus.all, ids: focus.all ? [] : focus.ids.slice(0, MAX_FOCUS_IDS) };
}

/* The most ids a request carries for one table, as the engine holds them. */
const MAX_ENGINE_IDS = 500;

/* One thing pointed at as the engine's own focus has it: rows or a record, by the ids the Shop's server keeps its records under. A highlight and a panel that is no record are the Shop's own to say, in its context. */
function engineFocus(focus: ChatFocus, edits: FlatEdits): SentReaderFocus | null {
  if (focus.kind === "orders") return { kind: "rows", table: "orders", label: `${focus.ids.length} ${focus.ids.length === 1 ? "order" : "orders"}`, ids: focus.all ? [] : focus.ids.slice(0, MAX_ENGINE_IDS), count: focus.ids.length, all: focus.all };
  /* A table that adds the orders up keys its rows by name; the record behind each goes by its id. */
  if (focus.kind === "rows") return { kind: "rows", table: focus.table, label: `${focus.ids.length} ${focus.ids.length === 1 ? ROW_NOUNS[focus.table] : focus.table}`, ids: focus.all ? [] : focus.ids.slice(0, MAX_ENGINE_IDS).map((name) => riftRecordId(focus.table, name, edits)), count: focus.ids.length, all: focus.all };
  if (focus.kind === "record") return { kind: "record", id: focus.id, label: focus.name, recordKind: focus.page };
  return null;
}

/** What the reader points at, for the request's own `focus` field: what the engine aims a change to "these" at (`pointed`), read from the store by id. Undefined while they point at no row and no record. */
export function focusForEngine(focus: ChatFocus | null, also: readonly ChatFocus[], edits: FlatEdits): SentReaderFocusState | undefined {
  const [first, ...others] = [focus, ...also].flatMap((entry) => (entry ? [engineFocus(entry, edits)] : [])).filter((entry) => entry !== null);
  return first ? { focus: first, ...(others.length ? { others: others.slice(0, 4) } : {}) } : undefined;
}

/* ----------------------------------------------- generated starters */

/**
 * The welcome chips for the focus, written by /api/merchant-chat/starters
 * through the library's useGeneratedStarters: asked while the welcome screen
 * shows, once the selection settles, with the written chips standing in.
 */
export function useFocusStarters(focus: ChatFocus | null, active: boolean) {
  const request = focus && focus.kind !== "item" ? JSON.stringify({ focus: focusForRequest(focus.kind === "record" ? rowOf(focus) : focus) }) : null;
  const fallback = React.useMemo(() => (focus ? focusStarters(focus) : []), [focus]);
  const generated = useGeneratedStarters(request, { endpoint: "/api/merchant-chat/starters", active, fallback });
  /* What a panel shows is known by its title alone, so its chips are the written ones. */
  return focus?.kind === "item" ? { starters: fallback, pending: false, key: `item-${focus.name}` } : generated;
}

/* ---------------------------------------------------------- the chip */

/** A sent message's focus, over its bubble. A click brings that focus back. */
export function SentFocusChip({ focus }: { focus: ChatFocus }) {
  const { restore } = useChatFocus();
  const { label, icon } = focusLabel(focus, { filtered: false, count: 0 });
  return (
    <div className={styles.sentFocus}>
      <DocumentChip /* density: compact by design, a chip in the chat's composer */ size="compact" name={label} icon={icon} onClick={() => restore(focus)} />
    </div>
  );
}
