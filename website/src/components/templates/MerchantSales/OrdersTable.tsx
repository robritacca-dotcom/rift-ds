"use client";

/**
 * The merchant sales table. The rows are built in the browser, because the server
 * would build all of them just to draw a first page, so the static HTML and the
 * moment before the effect runs draw the table's own skeleton rows. It opens on the
 * month the KPI band reports, as a date filter the reader can change, and shows a
 * merchant's columns of the ledger's many. The rest wait in the Columns panel, and
 * Describe reaches all of them through the same model route as the labs bench. The
 * screen's chat drives the table too, through the bridge below, and follows the
 * ticked rows by itself and how far the table is narrowed.
 */

import { withMarks } from "@/components/demos/BusinessMark";
import { storefrontOfFilters } from "@/lib/demos/storefronts";
import { memo, useEffect, useMemo, useState, type RefObject } from "react";
import { Badge } from "rift-ds/components/Badge/Badge";
import { DataTable, useDataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { COLUMN_KEYS, LEDGER_COLUMNS, builtLedgerRows, ledgerRows } from "@/data/order-ledger";
import { MERCHANT_OPENING_FILTER, MERCHANT_OPENING_SORT, MERCHANT_SHOWN_COLUMNS } from "@/data/merchant-sales";
import { askOrderLedger } from "@/lib/order-ledger-command";
import type { TableBridge } from "./MerchantChat";
import { flashRows, type PageView } from "./chatFocus";
import { useOrderEdits } from "./orderEdits";
import { layEdits } from "@/lib/demos/rift-catalogue";
import { ORDER_ACTIONS, ORDER_ACTION_IDS, type OrderActionId, type OrderEdits } from "@/lib/order-actions";
import type { TableToolbarSelection } from "rift-ds/components/TableToolbar/TableToolbar";
import styles from "./MerchantSales.module.css";
import { useAppContext } from "@/lib/demos/engine/context";
import { inReel } from "@/lib/demos/reel";
import { useTemplateTableSize } from "../TemplateShell/useTemplateLayout";

const SHOWN = MERCHANT_SHOWN_COLUMNS;
const HIDDEN = COLUMN_KEYS.filter((key) => !SHOWN.includes(key));
/* Put away too in the home page's frame of the demo, so Status shows beside the docked chat. */
const REEL_HIDDEN = [...HIDDEN, "placedOn", "category", "channel", "units"];

/* One column for where an order stands: its status as the badge, its payment in words beside it. Payment stays in the Columns panel and in reach of Describe. */
const withPayment = (col: DataTableColumn): DataTableColumn => ({
  ...col,
  width: "210px",
  render: (row: DataTableRow) => {
    const status = String(row.values.status);
    return (
      <span className={styles.statusCell}>
        <Badge label={status} variant={col.options?.find((option) => option.value === status)?.status} />
        <span className={styles.statusPayment}>{String(row.values.payment)}</span>
      </span>
    );
  },
});

/* A column's own defaultHidden would hide it whatever the table is told, so this screen's choice replaces the ledger's. */
const COLUMNS = (LEDGER_COLUMNS as unknown as DataTableColumn[]).map((col) => ({
  ...(col.key === "status" ? withPayment(col) : col),
  defaultHidden: HIDDEN.includes(col.key),
}));

const COLUMNS_WITH_STOREFRONTS = withMarks(COLUMNS, ["storefront"]);
const COLUMNS_WITHOUT_STOREFRONTS = COLUMNS.filter(({ key }) => key !== "storefront");

const NO_ROWS: DataTableRow[] = [];

/* The table as it opens: a search or any other filter narrows it from there. */
const OPENING_FILTERS = JSON.stringify([MERCHANT_OPENING_FILTER].map(({ column, operator, value }) => ({ column, operator, value })));
const narrowed = (view: TableBridge["view"]) =>
  (view.search ?? "").trim() !== "" || JSON.stringify((view.filters ?? []).map(({ column, operator, value }) => ({ column, operator, value }))) !== OPENING_FILTERS;

/* Keeps the chat's hold on the table current, and tells it how far the table is narrowed. It renders nothing, and sits in the toolbar slot because that is inside the table's context. */
function TableBridgeSeat({ bridge: bridgeRef, onPageView }: { bridge: RefObject<TableBridge | null>; onPageView: (view: PageView) => void }) {
  const table = useDataTable();
  useEffect(() => {
    bridgeRef.current = table;
  });
  /* Gone with the table: on a page without it, the chat must see no table rather than a stale one that swallows its changes. */
  useEffect(
    () => () => {
      bridgeRef.current = null;
    },
    [bridgeRef],
  );
  const filtered = table ? narrowed(table.view) : false;
  const count = table?.matchingCount ?? 0;
  const storefront = storefrontOfFilters(table?.view.filters ?? []);
  useEffect(() => {
    onPageView({ filtered, count, storefront });
  }, [onPageView, filtered, count, storefront]);
  /* And its filters go with it, or the next page's note still counts the orders this one was narrowed to. */
  useEffect(() => () => onPageView({ filtered: false, count: 0 }), [onPageView]);
  return null;
}

function OrdersTable({
  loading = false,
  bridge,
  onPageView,
  onAsk,
  edits,
  onAction,
  showTemplateBarActions = true,
  rowHref,
  frameless = false,
  outerControl = false,
  storefronts = false,
}: {
  /** Holds the rows' places while the page arrives (components/demos/arrival.tsx). */
  loading?: boolean;
  bridge: RefObject<TableBridge | null>;
  onPageView: (view: PageView) => void;
  /** Opens the assistant on the ticked rows, from the selection bar. */
  onAsk: () => void;
  /** The page's edits, drawn over the seeded rows. */
  edits: OrderEdits;
  /** Runs an order action on the selection, from the bar. */
  onAction: (action: OrderActionId, selection: TableToolbarSelection) => void;
  /** Shows the template's Print labels and Export in the selection bar; the Rift demo, where they would do nothing, leaves them out. */
  showTemplateBarActions?: boolean;
  /** An order's own address, which makes its row a link. A stable function, or every row re-renders with the screen. */
  rowHref?: (row: { id: string }) => string;
  /** Draws the table straight on the page with no frame, as the Rift demo does; the template keeps its frame. */
  frameless?: boolean;
  /** With `frameless`, hangs the checkbox at the row's start, shown on hover, on focus, when ticked, or while any row is. */
  outerControl?: boolean;
  /** Offers the Storefront column, which the Rift demo's rail filters by; the template has no storefronts. */
  storefronts?: boolean;
}) {
  /* On screen while mounted, so the assistant knows the table is in front of the reader. */
  useAppContext("orders-table");
  /* The rail's Density row sizes the table, whose own switch still flips it. */
  const [tableSize, setTableSize] = useTemplateTableSize();
  const [rows, setRows] = useState<ReturnType<typeof ledgerRows> | null>(builtLedgerRows);
  /* Every change, from the bar, the assistant or an agent, and every undo, pulses the rows it touched once the table shows them: at once when the table is here, on the next visit when it was not. */
  const { events, takeUnshownChanges } = useOrderEdits();
  useEffect(() => {
    if (!rows) return;
    const ids = takeUnshownChanges();
    if (!ids.length) return;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => flashRows(ids)));
    return () => cancelAnimationFrame(frame);
  }, [rows, events, takeUnshownChanges]);
  useEffect(() => {
    if (rows) return;
    /* A task of its own, so the skeleton paints before the build holds the thread. */
    const task = setTimeout(() => setRows(ledgerRows()));
    return () => clearTimeout(task);
  }, [rows]);
  /* The order actions come from their one definition, the chat's too. */
  const barAction = (id: OrderActionId) => {
    const action = ORDER_ACTIONS[id];
    return { id, label: action.label, icon: action.icon, destructive: action.destructive, onSelect: (selection: TableToolbarSelection) => onAction(id, selection) };
  };
  /* Only the edited orders are copied; the rest keep their identity, so the table re-renders what changed. */
  const shown = useMemo(
    () => (rows ? layEdits(rows, edits) : []),
    [rows, edits],
  );
  return (
    <DataTable
      columns={storefronts ? COLUMNS_WITH_STOREFRONTS : COLUMNS_WITHOUT_STOREFRONTS}
      rows={loading ? NO_ROWS : shown}
      loading={loading || rows === null}
      caption="Orders"
      defaultColumnOrder={[...SHOWN, ...HIDDEN]}
      defaultHiddenColumns={inReel() ? REEL_HIDDEN : HIDDEN}
      defaultPageSize={25}
      defaultFilters={[MERCHANT_OPENING_FILTER]}
      defaultSort={MERCHANT_OPENING_SORT}
      rowHref={rowHref}
      frameless={frameless}
      outerControl={outerControl}
      selectable
      multiSort
      columnMenu
      resizableColumns
      reorderableColumns
      phoneLayout="stack"
      size={tableSize}
      onSizeChange={setTableSize}
      toolbar={
        <>
        <TableBridgeSeat bridge={bridge} onPageView={onPageView} />
        <TableToolbar
          /* density: follows its DataTable */
          command={{
            onSubmit: async (request) => {
              const { view, message } = await askOrderLedger(request, storefronts);
              return { view, message };
            },
          }}
          labels={{ commandPlaceholder: "Overdue orders over $50,000, largest first" }}
          bulkActions={[
            { id: "ask", label: "Ask AI", icon: "auto_awesome", onSelect: onAsk },
            /* Every action in the catalogue, in its order, so a new one is on the bar the day it lands; the template's own two sit after the first. */
            barAction(ORDER_ACTION_IDS[0]),
            ...(showTemplateBarActions
              ? [
                  { id: "labels", label: "Print labels", icon: "print", onSelect: () => {} },
                  { id: "export", label: "Export", icon: "download", onSelect: () => {} },
                ]
              : []),
            ...ORDER_ACTION_IDS.slice(1).map(barAction),
          ]}
        />
        </>
      }
    />
  );
}

/* Memoised because the screen around it re-renders with the chat, on every streamed word, and 20,000 rows must not follow. */
export default memo(OrdersTable);
