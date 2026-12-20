"use client";

/**
 * The merchant sales Sales page's body, shared by the template
 * (MerchantSales.tsx, inside the template family's shell) and the Rift demo
 * (components/demos/RiftDemo.tsx, inside the library's AppLayout): the page head's
 * actions, the month's numbers as a KPI band, the year as two charts, the wired
 * orders table, and the confirmation a cancellation or refund from the selection
 * bar asks for. What the reader ticks or highlights becomes the assistant's focus
 * (usePageFocus below). It needs OrderEditsProvider and MerchantChatProvider above
 * it, and the page's content wrapper to carry `styles.content`, which the focus
 * reads the page from.
 *
 * The KPI band and the charts are pinned figures (website/src/data/merchant-sales.ts),
 * read off the seeded ledger, until the reader changes an order; then they are
 * worked out from the edited ledger.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CHAT_SOURCE_ATTRIBUTE, describeSelection, useSelectionFocus, type SelectedText } from "rift-ds/chat";
import { Button } from "rift-ds/components/Button/Button";
import { LegendTile } from "rift-ds/components/LegendTile/LegendTile";
import { AreaChart, ComboChart } from "rift-ds/charts";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Panel } from "rift-ds/components/Panel/Panel";
import { AlertDialog } from "rift-ds/components/AlertDialog/AlertDialog";
import { useToast } from "rift-ds/components/Toast/Toast";
import type { TableToolbarSelection } from "rift-ds/components/TableToolbar/TableToolbar";
import { MOTION_ACTION_DISMISS_MS } from "rift-ds/tokens/motion";
import styles from "./MerchantSales.module.css";
import type { TableBridge } from "./MerchantChat";
import { highlightRanges, useChatFocus, type ChatFocus } from "./chatFocus";
import { useOrderEdits } from "./orderEdits";
import { showOrdersIn, useOrderChangeToast } from "./orderToast";
import { ORDER_ACTIONS, skippedText, withEdit, type ActionPlan, type OrderActionId } from "@/lib/order-actions";
import {
  MERCHANT_CHANNELS,
  MERCHANT_CHART_LABELS,
  MERCHANT_CHARTS,
  MERCHANT_KPIS,
  MERCHANT_KPI_PERIOD,
  MERCHANT_OPENING_FILTER,
  MERCHANT_OPENING_SORT,
  MERCHANT_SHOWN_COLUMNS,
  computeCharts,
  computeKpis,
} from "@/data/merchant-sales";
import { nextView } from "@/lib/demos/engine/table-change";
import { COLUMN_KEYS, ledgerRows } from "@/data/order-ledger";
import OrdersTable from "./OrdersTable";
import { useAppContext } from "@/lib/demos/engine/context";
import { useTemplateDensity } from "../TemplateShell/useTemplateLayout";

/* The charts' plot height: short enough that the band, both charts and the table's head share the first screen. */
const CHART_HEIGHT = 160;

/** The chart palette token for a 1-based series slot. */
const seriesSwatch = (series: number) => `var(--color-chart-series-${series})`;

/* ---------------------------------------------------------------- focus */

/* Highlighted text past this is a passage, not a phrase; the note and the request carry its start. */
const MAX_HIGHLIGHT = 300;

/**
 * Hands the chat whatever the reader last put in front of it on the page: ticked
 * rows, or a highlighted passage. A highlight is read for where it came from, the
 * smallest thing that holds all of it: a KPI card (data-chat-source), a cell (the table's
 * data-row and data-col), a row, or else the section around it. The server looks
 * that source up, so "$32.8M" arrives as the Net revenue figure and its
 * definition, not as a bare number; anything else travels with what it sits
 * in (the package's describeSelection). A selection anywhere else, the chat's own
 * panel included, is not the page, so it leaves the focus alone; a click that
 * collapses a highlight on the page lets it go. `orderRows: false` is for a page
 * whose table rows are not orders (the Rift demo's Customers and Products): a
 * highlight there names no order and no ledger column, and travels with its
 * row and section as described text.
 */
export function usePageFocus(bridge: React.RefObject<TableBridge | null>, { orderRows = true }: { orderRows?: boolean } = {}) {
  const { getFocus, setFocus } = useChatFocus();

  /* The page, never the chat's panel: TemplateShell draws it, so it is found once mounted. */
  const page = useRef<Element | null>(null);
  useEffect(() => {
    page.current = document.querySelector(`.${CSS.escape(styles.content)}`);
  }, []);

  /* A drawer docked in the shell beside the page (AppLayout's seat) is the page too: what it shows is highlighted the same way. */
  const beside = useRef<Element | null>(null);
  useEffect(() => {
    beside.current = document.querySelector(".ds-app-layout__seat");
  }, []);

  const highlight = (selected: SelectedText | null) => {
    if (!selected) {
      if (getFocus()?.kind === "text") setFocus(null);
      return;
    }
    const { holder } = selected;
    const root = beside.current?.contains(holder) ? beside.current : page.current;
    const row = orderRows ? holder.closest<HTMLElement>("tbody tr[data-row]") : null;
    const column = holder.closest<HTMLElement>("[data-col]")?.dataset.col;
    const focus: ChatFocus = {
      kind: "text",
      text: selected.text.slice(0, MAX_HIGHLIGHT),
      kpi: holder.closest(`[${CHAT_SOURCE_ATTRIBUTE}]`)?.getAttribute(CHAT_SOURCE_ATTRIBUTE) ?? null,
      orderId: row?.dataset.row ?? null,
      column: row && column && COLUMN_KEYS.includes(column) ? column : null,
      section: holder.closest("[aria-label]")?.getAttribute("aria-label") ?? null,
      /* What it sits in, for a highlight the ledger cannot name: a heading's section, a card's other lines, a chart's labels. */
      selection: root ? describeSelection(selected, root) : undefined,
    };
    /* Kept so the chat can repaint the highlight once typing takes the selection away. */
    highlightRanges.set(focus, selected.range);
    setFocus(focus);
  };
  useSelectionFocus(page, highlight);
  useSelectionFocus(beside, highlight);

  return useCallback(
    (ids: string[]) => {
      if (ids.length) {
        const matching = bridge.current?.matchingIds ?? [];
        setFocus({ kind: "orders", ids, all: matching.length > 1 && ids.length === matching.length });
      } else if (getFocus()?.kind === "orders") {
        setFocus(null);
      }
    },
    [bridge, getFocus, setFocus],
  );
}

/* The table's bridge, read at the moment of an event: a ref, so never during render. */
const tableOf = (bridge: React.RefObject<TableBridge | null>) => bridge.current;

/** Puts the orders table back how it opened, with nothing ticked: the board's Reset, and the Rift demo's from its bar while the table is on screen. */
export function resetOrdersTable(table: TableBridge) {
  table.setSelectedIds([]);
  table.applyView(
    nextView(table.view, {
      search: "",
      filters: [MERCHANT_OPENING_FILTER],
      sorts: [MERCHANT_OPENING_SORT],
      visibleColumns: MERCHANT_SHOWN_COLUMNS,
      pinnedColumns: ["orderId"],
      grouping: [],
      density: "default",
    }),
  );
}


/* ---------------------------------------------------------------- board */

export interface SalesBoardProps {
  bridge: React.RefObject<TableBridge | null>;
  /** Opens the assistant on the ticked rows, from the selection bar. */
  onAsk: () => void;
  /** Draws the page head around the actions the board brings (Reset demo data, when anything changed). */
  renderHead: (actions: ReactNode) => ReactNode;
  /** The host's own head actions, after the board's. */
  actions?: ReactNode;
  /** Called when the reader resets the demo data, after the page's edits are cleared. */
  onReset?: () => void;
  /**
   * Draws the reset control, given the board's reset (edits, card states, focus,
   * selection and the table's opening view) and whether anything has changed. By
   * default a Reset demo data button, shown once something has; the Rift demo
   * passes its own, always shown and confirmed first.
   */
  renderReset?: (reset: () => void, changed: boolean) => ReactNode;
  /** Draws the KPI band and the charts above the table (SalesFigures). On by default; the Rift demo shows them on its Home page instead. */
  figures?: boolean;
  /** Shows the template's Print labels and Export in the selection bar. On by default; the Rift demo leaves them out, since they do nothing there. */
  templateBarActions?: boolean;
}

export function SalesBoard({ bridge, onAsk, renderHead, actions, onReset, renderReset, figures = true, templateBarActions = true }: SalesBoardProps) {
  const onRowSelection = usePageFocus(bridge);
  /* The rail's Density row sizes the head's actions as well as the shell. */
  const density = useTemplateDensity();
  const { setPageView, setFocus } = useChatFocus();

  /* The bar's order actions: a click is the reader's own instruction, so fulfilling applies at once with the toast's Undo as the way back; a change that takes something away (a cancellation, a refund) confirms first. */
  const { edits, plan, run, reset } = useOrderEdits();
  const { toast } = useToast();
  const { show: showOrderToast } = useOrderChangeToast();
  const [pending, setPending] = useState<ActionPlan | null>(null);
  const apply = useCallback(
    (next: ActionPlan) => {
      const action = ORDER_ACTIONS[next.action];
      const skipped = skippedText(next.skipped);
      const undo = run(next, "bar");
      const count = next.ids.length.toLocaleString("en-US");
      /* The same toast Rift AI's and an agent's order changes land with: Show, then Undo. */
      showOrderToast({
        description: `${count} ${next.ids.length === 1 ? "order" : "orders"} ${action.done}${skipped ? `; ${skipped} left alone` : ""}.`,
        onShow: () => {
          const table = tableOf(bridge);
          if (table) showOrdersIn(table, next.ids);
        },
        onUndo: undo,
      });
    },
    [run, showOrderToast, bridge],
  );
  const onAction = useCallback(
    (id: OrderActionId, selection: TableToolbarSelection) => {
      const except = new Set(selection.except);
      const ids = selection.allMatching ? (tableOf(bridge)?.matchingIds ?? []).filter((orderId) => !except.has(orderId)) : selection.ids;
      const action = ORDER_ACTIONS[id];
      const next = plan(id, ids);
      if (!next.ids.length) {
        toast({ variant: "info", description: `None of these can be ${action.done}: ${skippedText(next.skipped)}.`, duration: MOTION_ACTION_DISMISS_MS });
        return;
      }
      if (action.destructive) setPending(next);
      else apply(next);
    },
    [bridge, plan, apply, toast],
  );
  /* Reset starts the demo over: the edits, and the table, selection and focus they left behind (a filter to the changed orders, say). */
  const resetDemo = useCallback(() => {
    reset();
    onReset?.();
    setFocus(null);
    const table = tableOf(bridge);
    if (table) resetOrdersTable(table);
  }, [reset, onReset, setFocus, bridge]);
  /* The dialog asks the question the reader would, in the action's own words (its verb and effect, beside its label): "Cancel 3 orders?", with what it does and what it leaves alone. */
  const pendingAction = pending ? ORDER_ACTIONS[pending.action] : null;
  const pendingVerb = pendingAction ? (pendingAction.verb ?? pendingAction.label) : "";
  const pendingNoun = pending?.ids.length === 1 ? "order" : "orders";
  const pendingSkipped = pending ? skippedText(pending.skipped) : "";

  const headActions = (
    <>
      {/* The demo's edits live for the visit; this starts it over without a reload. */}
      {renderReset
        ? renderReset(resetDemo, Object.keys(edits).length > 0)
        : Object.keys(edits).length > 0 && <Button variant="tertiary" size={density} label="Reset demo data" iconLeft="restart_alt" onClick={resetDemo} />}
      {actions}
    </>
  );

  return (
    <>
          {renderHead(headActions)}

          {figures && <SalesFigures />}

          {/* ----------------------------------------- table section */}
          {/* The table sits directly on the page: the DataTable brings its own
              bordered chrome, so a panel around it would double-box it. Its
              title wears the third heading tier, a step under the page's. */}
          {/* The step of space apart, like the title, belongs only under the figures; alone on a page the table takes the page's own gap, as every other table page does. */}
          <section className={figures ? `${styles.tableSection} ${styles.tableSectionUnderFigures}` : styles.tableSection} aria-label="Orders">
            {/* Its own title only under the figures: alone on a page, the page's title already names it. */}
            {figures && <Heading level={2} tier="heading-3">Orders</Heading>}
            <OrdersTable bridge={bridge} onSelectionChange={onRowSelection} onPageView={setPageView} onAsk={onAsk} edits={edits} onAction={onAction} showTemplateBarActions={templateBarActions} />
          </section>

          {/* A cancellation or a refund from the bar confirms first, naming what changes and what it leaves alone. */}
          <AlertDialog
            open={pending !== null}
            onOpenChange={(open) => !open && setPending(null)}
            title={pending ? `${pendingVerb} ${pending.ids.length.toLocaleString("en-US")} ${pendingNoun}?` : ""}
            description={[pending && pendingAction?.effect?.(pending.ids.length), pendingSkipped ? `Left as they are: ${pendingSkipped}.` : "", "You can undo this from the notice that follows."].filter(Boolean).join(" ")}
            confirmLabel={pending ? `${pendingVerb} ${pendingNoun}` : undefined}
            cancelLabel="Keep them"
            tone="destructive"
            onConfirm={() => {
              if (pending) apply(pending);
              setPending(null);
            }}
          />
    </>
  );
}

/* ---------------------------------------------------------------- figures */

/**
 * The month's numbers as a KPI band and the year as two charts, as the reader has
 * made them: worked out from the edited ledger once anything is changed. Part of
 * SalesBoard, and on its own on the Rift demo's dashboards. Drawn from the library
 * alone: Grid, Panel, Stat, LegendTile and the charts. Needs OrderEditsProvider.
 */
export function SalesFigures({ kpisOnly = false }: { /** Draws the KPI band alone, without the year's charts: the Rift demo's Home summary. */ kpisOnly?: boolean } = {}) {
  const { edits } = useOrderEdits();
  /* On screen while mounted, so the assistant knows which figures are in front of the reader. */
  useAppContext("kpis");
  useAppContext(kpisOnly ? null : "charts");
  /* The band and the charts as the reader has made them: worked out from the edited ledger once anything is changed, the pinned figures before (computeKpis and computeCharts give them exactly). */
  const { kpis, charts } = useMemo(() => {
    if (!Object.keys(edits).length) return { kpis: MERCHANT_KPIS, charts: MERCHANT_CHARTS };
    const rows = ledgerRows().map((row) => (edits[row.id] ? { ...row, values: withEdit(row.values, edits[row.id]) } : row));
    return { kpis: computeKpis(rows), charts: computeCharts(rows) };
  }, [edits]);
  const revenueByMonth = useMemo(
    () => MERCHANT_CHART_LABELS.map((month, at) => ({ month, revenue: charts.revenue.months[at], margin: charts.revenue.margins[at] })),
    [charts],
  );
  const ordersByMonth = useMemo(
    /* Keyed by series slot, not label: the chart names each series' gradient after its key, and a space in a key breaks that reference. */
    () => MERCHANT_CHART_LABELS.map((month, at) => ({ month, ...Object.fromEntries(MERCHANT_CHANNELS.map((channel, slot) => [`series${slot + 1}`, charts.orders.channels[channel][at]])) })),
    [charts],
  );

  /* One KPI card: a Panel around a Stat. data-chat-source (CHAT_SOURCE_ATTRIBUTE) names the figure a highlight inside it is about; the period rides the card's top row, opposite the icon. */
  const card = (kpi: (typeof kpis)[number]) => (
    <Panel key={kpi.label} bordered data-chat-source={kpi.label}>
      <Stat icon={kpi.icon} caption={MERCHANT_KPI_PERIOD} captionPlacement="label" value={kpi.value} label={kpi.label} delta={kpi.delta} trend={kpi.trend} deltaPlacement="stacked" />
    </Panel>
  );
  return (
    /* One group, the band and the year's charts, held at the cards' own gap (Grid's --gap-500), so a page that spaces its blocks further apart keeps these together. */
    <Stack gap="500">
      {/* The month: four cards in two pairs, so the band folds four across, then two by two, then one, never three and one. */}
      <Grid as="section" columns={2} minColumnWidth="26rem" aria-label="October against September">
        <Grid columns={2} minColumnWidth="12rem">{kpis.slice(0, 2).map(card)}</Grid>
        <Grid columns={2} minColumnWidth="12rem">{kpis.slice(2, 4).map(card)}</Grid>
      </Grid>

      {!kpisOnly && (
        /* The year: the twelve months to October, against the twelve before, the same ledger as the band and the table. */
        <Grid columns={2} minColumnWidth="26rem">
          <Panel bordered role="region" aria-label="Net revenue by month">
            <Stat value={charts.revenue.total} label="Net revenue, last 12 months" delta={charts.revenue.delta} trend={charts.revenue.trend} deltaPlacement="inline" />
            <ComboChart data={revenueByMonth} xKey="month" barKey="revenue" barLabel="Net revenue ($M)" lineKey="margin" lineLabel="Margin (%)" height={CHART_HEIGHT} bare />
            {/* The series' own measures, never the header's total again: an average month and the margin's spread. */}
            <Grid columns={3} minColumnWidth="7.5rem" gap="200">
              <LegendTile swatch={seriesSwatch(1)} label="Monthly average" value={charts.revenue.average} />
              <LegendTile swatch={seriesSwatch(2)} label="Margin range" value={charts.revenue.marginRange} />
            </Grid>
          </Panel>

          <Panel bordered role="region" aria-label="Orders by channel">
            <Stat value={charts.orders.total} label="Orders, last 12 months" delta={charts.orders.delta} trend={charts.orders.trend} deltaPlacement="inline" />
            <AreaChart
              data={ordersByMonth}
              xKey="month"
              stacked
              series={MERCHANT_CHANNELS.map((channel, slot) => ({ dataKey: `series${slot + 1}`, label: channel }))}
              height={CHART_HEIGHT}
              showLegend={false}
              bare
            />
            <Grid columns={3} minColumnWidth="7.5rem" gap="200">
              {MERCHANT_CHANNELS.map((group, at) => (
                <LegendTile
                  key={group}
                  swatch={seriesSwatch(at + 1)}
                  label={group}
                  value={charts.orders.channels[group].reduce((total, count) => total + count, 0).toLocaleString("en-US")}
                />
              ))}
            </Grid>
          </Panel>
        </Grid>
      )}
    </Stack>
  );
}
