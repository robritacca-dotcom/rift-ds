"use client";

/**
 * What the Rift demo's Orders, Customers and Products open with, on their own
 * pages and on Home: each its own data in the form that suits it, so no two start
 * alike. Orders is a pipeline by the day each was placed, beside which carriers ran late and what went wrong, Customers two equal
 * halves (who spent most, and how happy they were), Products a year of units
 * against the one before, beside how often each category comes back. Every card
 * wears one header (CardHead). Every number comes from lib/demos/rollups.ts, over the
 * ledger with the page's edits laid on it, so a change made anywhere (the
 * selection bar, Rift AI's card, an agent over MCP) moves them as it moves the
 * table. Each row reports itself to Rift AI as the registry part it is.
 */
import { useMemo } from "react";
import { AreaChart } from "rift-ds/components/Chart/AreaChart";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { LegendTile } from "rift-ds/components/LegendTile/LegendTile";
import { Meter } from "rift-ds/components/Meter/Meter";
import { Panel } from "rift-ds/components/Panel/Panel";
import { StackedBarChart } from "rift-ds/components/Chart/StackedBarChart";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Text } from "rift-ds/components/Text/Text";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useAppContext } from "@/lib/demos/engine/context";
import { riftRecordId, riftRecordPath } from "@/lib/demos/rift-records";
import { ROLLUP_PERIOD, customerKpis, largestCustomers, lateByCarrier, npsSpread, openByDay, openByStatus, orderKpis, orderTrouble, productKpis, returnsByCategory, unitsByMonth, type RollupKpi } from "@/lib/demos/rollups";
import { RecordLink } from "./RecordLink";
import { useEditedRows } from "./StatBand";
import { CardHead, VisualRow } from "./visuals";
import styles from "./visuals.module.css";

const LOCALE = "en-US";
const CUSTOMERS_SHOWN = 6;
const RETURNS_SHOWN = 5;
const PIPELINE_HEIGHT = 210;
const CARRIERS_HEIGHT = 240;
const SCORES_HEIGHT = 190;
const UNITS_HEIGHT = 230;

const series = (n: number) => `var(--color-chart-series-${n})`;
const count = (n: number) => n.toLocaleString(LOCALE);
const dollars = (n: number) => `$${count(Math.round(n))}`;

/** A figure with its move on September. `good` is the direction that is good news, which the arrow alone does not say; neither, for a figure that is only a level. The card's header names it, so `label` is for a figure sharing its card. */
function Figure({ kpi, good, label = "Against September" }: { kpi: RollupKpi; good: "up" | "down" | "neither"; label?: string }) {
  return <Stat value={kpi.value} label={kpi.note ?? label} delta={kpi.delta} trend={kpi.trend} sentiment={good === "neither" ? "neutral" : kpi.trend === good ? "positive" : "negative"} deltaPlacement="auto" />;
}

/* The four stages of an order on its way, each its own colour; Delayed takes the warm one. */
const STAGE_SWATCH = { Placed: series(1), Picking: series(3), Shipped: series(2), Delayed: series(4) };

/** Orders: the open ones by the day they were placed, the carriers behind the late ones, and what went wrong. */
export function OrdersVisuals() {
  useAppContext("order-kpis");
  const rows = useEditedRows();
  const { figures, stages, days, late, trouble } = useMemo(() => ({ figures: orderKpis(rows), stages: openByStatus(rows), days: openByDay(rows), late: lateByCarrier(rows), trouble: orderTrouble(rows) }), [rows]);
  const [open, overdue, onTime, cancelled] = figures;
  return (
    <VisualRow
      label={`Orders, ${ROLLUP_PERIOD} against September`}
      cards={[
        {
          id: "open",
          wide: true,
          node: (
            <Panel bordered className={styles.card} data-chat-source={open.label}>
              <CardHead title={open.label} note={ROLLUP_PERIOD} />
              <div className={styles.figureRow}>
                <Figure kpi={open} good="neither" />
                <div className={styles.stages}>
                  {stages.map(({ status, orders }) => (
                    <LegendTile key={status} label={status} value={count(orders)} swatch={STAGE_SWATCH[status]} />
                  ))}
                </div>
              </div>
              <StackedBarChart
                bare
                data={days}
                xKey="day"
                series={stages.map(({ status }) => ({ dataKey: status, label: status, color: STAGE_SWATCH[status] }))}
                showLegend={false}
                drawingLabel="Open orders by the day they were placed, split by status"
                height={PIPELINE_HEIGHT}
                locale={LOCALE}
              />
            </Panel>
          ),
        },
        {
          id: "on-time",
          node: (
            <Panel bordered className={styles.card} data-chat-source={onTime.label}>
              <CardHead title={onTime.label} note={ROLLUP_PERIOD} />
              <Figure kpi={onTime} good="up" />
              <div className={styles.captioned}>
                <Text tier="paragraph-sm" tone="neutral">
                  Late orders by carrier
                </Text>
                <BarChart
                  bare
                  orientation="horizontal"
                  data={late}
                  xKey="carrier"
                  yKey="late"
                  dataLabel="Late"
                  drawingLabel="Share of finished orders that arrived late, by carrier"
                  barColor={series(4)}
                  yAxisFormatter={(value) => `${value}%`}
                  valueFormatter={(value) => `${value.toFixed(1)}%`}
                  height={CARRIERS_HEIGHT}
                  locale={LOCALE}
                />
              </div>
            </Panel>
          ),
        },
        {
          id: "trouble",
          node: (
            <Panel bordered className={styles.card}>
              <CardHead title="Needs attention" note={ROLLUP_PERIOD} />
              <div className={styles.stats}>
                {[overdue, ...trouble, cancelled].map((kpi) => (
                  <div key={kpi.label} data-chat-source={kpi.label}>
                    <Figure kpi={kpi} good="down" label={kpi.label} />
                  </div>
                ))}
              </div>
            </Panel>
          ),
        },
      ]}
    />
  );
}

/** Customers: the month's largest, each a way to its record, beside the scores customers gave. */
export function CustomersVisuals() {
  useAppContext("customer-kpis");
  const density = useTemplateDensity();
  const rows = useEditedRows();
  const { figures, largest, scores } = useMemo(() => ({ figures: customerKpis(rows), largest: largestCustomers(rows, CUSTOMERS_SHOWN), scores: npsSpread(rows) }), [rows]);
  const [active, topShare, perCustomer, nps] = figures;
  const most = Math.max(1, ...largest.map((customer) => customer.revenue));
  return (
    <VisualRow
      label={`Customers, ${ROLLUP_PERIOD} against September`}
      cards={[
        {
          id: "largest",
          wide: true,
          node: (
            <Panel bordered className={styles.card}>
              <CardHead title="Largest customers" note={`${ROLLUP_PERIOD}, by net revenue`} />
              <ol className={styles.ranked}>
                {largest.map((customer) => (
                  <li key={customer.name} className={styles.rankedRow}>
                    <span className={styles.rankedName}>
                      <RecordLink href={riftRecordPath("customers", riftRecordId("customers", customer.name))}>{customer.name}</RecordLink>
                    </span>
                    <Meter size={density} className={styles.rankedBar} aria-label={customer.name} value={customer.revenue} max={most} valueText={dollars(customer.revenue)} locale={LOCALE} />
                    <span className={styles.rankedValue}>{dollars(customer.revenue)}</span>
                  </li>
                ))}
              </ol>
              <div className={styles.splitLegend}>
                {[active, topShare, perCustomer].map((kpi) => (
                  <div key={kpi.label} data-chat-source={kpi.label}>
                    <LegendTile label={kpi.label} value={kpi.value} />
                  </div>
                ))}
              </div>
            </Panel>
          ),
        },
        {
          id: "scores",
          wide: true,
          node: (
            <Panel bordered className={styles.card} data-chat-source={nps.label}>
              <CardHead title={nps.label} note={ROLLUP_PERIOD} />
              <Figure kpi={nps} good="up" />
              <BarChart bare data={scores} xKey="score" yKey="orders" dataLabel="Orders" drawingLabel="Finished orders by the score their customer gave, 0 to 10" height={SCORES_HEIGHT} locale={LOCALE} />
            </Panel>
          ),
        },
      ]}
    />
  );
}

/** Products: the year's units against the year before, beside how often each category comes back. */
export function ProductsVisuals() {
  useAppContext("product-kpis");
  const density = useTemplateDensity();
  const rows = useEditedRows();
  const { figures, units, returns } = useMemo(() => ({ figures: productKpis(rows), units: unitsByMonth(rows), returns: returnsByCategory(rows) }), [rows]);
  const [sold, perUnit, returned, discount] = figures;
  const most = Math.max(1, ...returns.map((row) => row.rate));
  return (
    <VisualRow
      label={`Products, ${ROLLUP_PERIOD} against September`}
      cards={[
        {
          id: "units",
          wide: true,
          node: (
            <Panel bordered className={styles.card}>
              <CardHead title={sold.label} note={ROLLUP_PERIOD} />
              <div data-chat-source={sold.label}>
                <Figure kpi={sold} good="up" />
              </div>
              <AreaChart
                bare
                data={units}
                xKey="month"
                series={[
                  { dataKey: "units", label: "Last 12 months", color: series(1) },
                  { dataKey: "before", label: "The 12 before", color: "var(--color-text-tertiary)" },
                ]}
                height={UNITS_HEIGHT}
                locale={LOCALE}
              />
            </Panel>
          ),
        },
        {
          id: "returns",
          node: (
            <Panel bordered className={styles.card}>
              <CardHead title={returned.label} note={ROLLUP_PERIOD} />
              <div data-chat-source={returned.label}>
                <Figure kpi={returned} good="down" />
              </div>
              <div className={styles.meters}>
                {returns.slice(0, RETURNS_SHOWN).map((row) => (
                  <Meter key={row.category} size={density} label={row.category} value={row.rate} max={most} showValue valueText={`${row.rate.toFixed(1)}%`} variant="neutral" locale={LOCALE} />
                ))}
              </div>
              <div className={styles.splitLegend}>
                {[perUnit, discount].map((kpi) => (
                  <div key={kpi.label} data-chat-source={kpi.label}>
                    <LegendTile label={kpi.label} value={kpi.value} />
                  </div>
                ))}
              </div>
            </Panel>
          ),
        },
      ]}
    />
  );
}
