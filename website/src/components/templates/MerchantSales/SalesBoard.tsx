"use client";

/**
 * The merchant sales Sales page's body, shared by the template
 * (MerchantSales.tsx, inside the template family's shell) and the Rift demo
 * (components/demos/RiftDemo.tsx, inside the library's AppLayout): the page head's
 * actions, the month's numbers as a KPI band, the year as two charts, the wired
 * orders table, and the confirmation a cancellation or refund from the selection
 * bar asks for. What the reader ticks or highlights becomes the assistant's focus
 * by itself (chatFocus.tsx). It needs OrderEditsProvider and MerchantChatProvider above
 * it, and the page's content wrapper to carry `styles.content`, which the focus
 * reads the page from.
 *
 * The KPI band and the charts are pinned figures (website/src/data/merchant-sales.ts),
 * read off the seeded ledger, until the reader changes an order; then they are
 * worked out from the edited ledger.
 */

import React, { useCallback, useMemo, type ReactNode } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { LegendTile } from "rift-ds/components/LegendTile/LegendTile";
import { AreaChart, ComboChart } from "rift-ds/charts";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Panel } from "rift-ds/components/Panel/Panel";
import type { TableToolbarSelection } from "rift-ds/components/TableToolbar/TableToolbar";
import styles from "./MerchantSales.module.css";
import type { TableBridge } from "./MerchantChat";
import { useChatFocus } from "./chatFocus";
import { useOrderEdits } from "./orderEdits";
import { showOrdersIn } from "./orderToast";
import { useOrderAction } from "./useOrderAction";
import { withEdit, type OrderActionId } from "@/lib/order-actions";
import {
  MERCHANT_CHANNELS,
  MERCHANT_CHART_LABELS,
  MERCHANT_CHARTS,
  MERCHANT_KPIS,
  MERCHANT_KPI_PERIOD,
  MERCHANT_OPENING_FILTER,
  MERCHANT_OPENING_SORT,
  MERCHANT_SHOWN_COLUMNS,
  chartLabels,
  computeCharts,
  computeKpis,
} from "@/data/merchant-sales";
import { nextView } from "@/lib/demos/engine/table-change";
import { Arrives, arrivalBlock, arrivalHead } from "@/components/demos/arrival";
import { ledgerRows } from "@/data/order-ledger";
import OrdersTable from "./OrdersTable";
import { useAppContext } from "@/lib/demos/engine/context";
import { useTemplateDensity } from "../TemplateShell/useTemplateLayout";

/* The charts' plot height: short enough that the band, both charts and the table's head share the first screen. */
const CHART_HEIGHT = 160;

/** The chart palette token for a 1-based series slot. */
const seriesSwatch = (series: number) => `var(--color-chart-series-${series})`;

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
  /** The table's title. "Orders" under the figures, and none without them unless given: the Rift demo names its own. */
  tableTitle?: string;
  /** Draws the KPI band and the charts above the table (SalesFigures). On by default; the Rift demo shows them on its Home page instead. */
  figures?: boolean;
  /** Shows the template's Print labels and Export in the selection bar. On by default; the Rift demo leaves them out, since they do nothing there. */
  templateBarActions?: boolean;
  /** An order's own address, which makes its row a link: the Rift demo opens the order beside the page. The template has no page for one. */
  rowHref?: (row: { id: string }) => string;
  /** Draws the table with no frame, its checkboxes hung at the row's start where `outerControl` says the page has room. The Rift demo's look; the template keeps the frame. */
  frameless?: boolean;
  outerControl?: boolean;
  /** Offers the Storefront column (the Rift demo's rail filters by it); the template has no storefronts. */
  storefronts?: boolean;
}

export function SalesBoard({ bridge, onAsk, renderHead, actions, onReset, renderReset, figures = true, tableTitle = figures ? "Orders" : undefined, templateBarActions = true, rowHref, frameless, outerControl, storefronts }: SalesBoardProps) {
  /* The rail's Density row sizes the head's actions as well as the shell. */
  const density = useTemplateDensity();
  const { setPageView, setFocus } = useChatFocus();

  /* The bar's order actions, on the ticked rows (useOrderAction owns when one asks first). */
  const { edits, reset } = useOrderEdits();
  const showOrders = useCallback(
    (ids: string[]) => {
      const table = tableOf(bridge);
      if (table) showOrdersIn(table, ids);
    },
    [bridge],
  );
  const { act, dialog } = useOrderAction(showOrders);
  const onAction = useCallback(
    (id: OrderActionId, selection: TableToolbarSelection) => {
      const except = new Set(selection.except);
      const ids = selection.allMatching ? (tableOf(bridge)?.matchingIds ?? []).filter((orderId) => !except.has(orderId)) : selection.ids;
      act(id, ids);
    },
    [bridge, act],
  );
  /* Reset starts the demo over: the edits, and the table, selection and focus they left behind (a filter to the changed orders, say). */
  const resetDemo = useCallback(() => {
    reset();
    onReset?.();
    setFocus(null);
    const table = tableOf(bridge);
    if (table) resetOrdersTable(table);
  }, [reset, onReset, setFocus, bridge]);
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
          <section className={figures ? `${styles.tableSection} ${styles.tableSectionUnderFigures}` : styles.tableSection} aria-label="Orders" {...arrivalBlock}>
            {tableTitle && <Heading level={2} tier="heading-3" className={arrivalHead}>{tableTitle}</Heading>}
            {/* After the page's four figures. */}
            <Arrives order={4}>{(loading) => <OrdersTable loading={loading} bridge={bridge} onPageView={setPageView} onAsk={onAsk} edits={edits} onAction={onAction} showTemplateBarActions={templateBarActions} rowHref={rowHref} frameless={frameless} outerControl={outerControl} storefronts={storefronts} />}</Arrives>
          </section>

          {/* A cancellation or a refund from the bar confirms first, naming what changes and what it leaves alone. */}
          {dialog}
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
/** The dates the figures cover, where a host lets the reader change them (the Rift demo's Dashboard); October, and the year to it, otherwise. */
export interface SalesDates {
  /** The band's dates as each card names them, and what they are measured against. */
  name: string;
  against: string;
  /** The band's orders and those it is measured against: placed from the first day to the last. */
  now: readonly [string, string];
  before: readonly [string, string];
  /** The charts' months, as many before them to measure against, and what to call them. */
  months: readonly string[];
  prior: readonly string[];
  over: string;
}

/** `glass` lets a scene behind the figures show softly through their cards (the Rift demo's Dashboard). */
export function SalesFigures({ glass = false, dates }: { glass?: boolean; dates?: SalesDates }) {
  const { edits } = useOrderEdits();
  /* On screen while mounted, so the assistant knows which figures are in front of the reader. */
  useAppContext("kpis");
  useAppContext("charts");
  /* The band and the charts as the reader has made them: worked out from the edited ledger once anything is changed, the pinned figures before (computeKpis and computeCharts give them exactly). */
  const { kpis, charts } = useMemo(() => {
    if (!dates && !Object.keys(edits).length) return { kpis: MERCHANT_KPIS, charts: MERCHANT_CHARTS };
    const rows = ledgerRows().map((row) => (edits[row.id] ? { ...row, values: withEdit(row.values, edits[row.id]) } : row));
    return { kpis: computeKpis(rows, dates?.now, dates?.before), charts: computeCharts(rows, dates?.months, dates?.prior) };
  }, [edits, dates]);
  const labels = useMemo(() => (dates ? chartLabels(dates.months) : MERCHANT_CHART_LABELS), [dates]);
  const over = dates?.over ?? "last 12 months";
  const revenueByMonth = useMemo(
    () => labels.map((month, at) => ({ month, revenue: charts.revenue.months[at], margin: charts.revenue.margins[at] })),
    [charts, labels],
  );
  const ordersByMonth = useMemo(
    /* Keyed by series slot, not label: the chart names each series' gradient after its key, and a space in a key breaks that reference. */
    () => labels.map((month, at) => ({ month, ...Object.fromEntries(MERCHANT_CHANNELS.map((channel, slot) => [`series${slot + 1}`, charts.orders.channels[channel][at]])) })),
    [charts, labels],
  );

  /* One KPI card: a Panel around a Stat. data-chat-source (CHAT_SOURCE_ATTRIBUTE) names the figure a highlight inside it is about; the period rides the card's top row, opposite the icon. */
  const card = (kpi: (typeof kpis)[number]) => (
    <Arrives key={kpi.label} order={kpis.findIndex(({ label }) => label === kpi.label)}>{(loading) => (
    <Panel bordered glass={glass} data-chat-source={kpi.label}>
      <Stat loading={loading} icon={kpi.icon} caption={dates?.name ?? MERCHANT_KPI_PERIOD} captionPlacement="label" value={kpi.value} label={kpi.label} delta={kpi.delta} trend={kpi.trend} deltaPlacement="stacked" />
    </Panel>
    )}</Arrives>
  );
  return (
    /* One group, the band and the year's charts, held at the cards' own gap (Grid's --gap-500), so a page that spaces its blocks further apart keeps these together. */
    <Stack gap="500">
      {/* The month: four cards in two pairs, so the band folds four across, then two by two, then one, never three and one. */}
      <Grid as="section" columns={2} minColumnWidth="26rem" aria-label={dates ? `${dates.name} against ${dates.against}` : "October against September"}>
        <Grid columns={2} minColumnWidth="12rem">{kpis.slice(0, 2).map(card)}</Grid>
        <Grid columns={2} minColumnWidth="12rem">{kpis.slice(2, 4).map(card)}</Grid>
      </Grid>

      {/* The year: the twelve months to October, against the twelve before, the same ledger as the band and the table. */}
      <Grid columns={2} minColumnWidth="26rem">
        <Arrives order={3}>{(loading) => (
        <Panel bordered glass={glass} role="region" aria-label="Net revenue by month">
          <Stat loading={loading} value={charts.revenue.total} label={`Net revenue, ${over}`} delta={charts.revenue.delta} trend={charts.revenue.trend} deltaPlacement="inline" />
          <ComboChart loading={loading} data={revenueByMonth} xKey="month" barKey="revenue" barLabel="Net revenue ($M)" lineKey="margin" lineLabel="Margin (%)" height={CHART_HEIGHT} bare />
          {/* The series' own measures, never the header's total again: an average month and the margin's spread. */}
          <Grid columns={3} minColumnWidth="7.5rem" gap="200">
            <LegendTile swatch={seriesSwatch(1)} label="Monthly average" value={charts.revenue.average} loading={loading} />
            <LegendTile swatch={seriesSwatch(2)} label="Margin range" value={charts.revenue.marginRange} loading={loading} />
          </Grid>
        </Panel>
        )}</Arrives>

        <Arrives order={4}>{(loading) => (
        <Panel bordered glass={glass} role="region" aria-label="Orders by channel">
          <Stat loading={loading} value={charts.orders.total} label={`Orders, ${over}`} delta={charts.orders.delta} trend={charts.orders.trend} deltaPlacement="inline" />
          <AreaChart
            loading={loading}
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
                loading={loading}
                swatch={seriesSwatch(at + 1)}
                label={group}
                value={charts.orders.channels[group].reduce((total, count) => total + count, 0).toLocaleString("en-US")}
              />
            ))}
          </Grid>
        </Panel>
        )}</Arrives>
      </Grid>
    </Stack>
  );
}
