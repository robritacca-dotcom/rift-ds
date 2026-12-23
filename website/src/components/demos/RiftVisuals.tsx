"use client";

/**
 * What the Dashboard shows of Orders, Customers and Products (each page itself opens with
 * four small figures, PageFigures.tsx): each its own data in the form that suits
 * it, so no two rows are alike. Orders is the online ones by storefront, each under its logo, beside the largest orders, Customers
 * who spent most, beside how happy they were, Products a year of units
 * against the one before, beside how often each category comes back. Every row
 * is two equal halves, the columns the Sales charts above them on the Dashboard take, so
 * the cards line up down the page (CardGrid), and every card wears one header
 * (CardHead). Every number comes from lib/demos/rollups.ts, over the
 * ledger with the page's edits laid on it, so a change made anywhere (the
 * selection bar, Rift AI's card, an agent over MCP) moves them as it moves the
 * table. Each row reports itself to Rift AI as the registry part it is.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AreaChart } from "rift-ds/components/Chart/AreaChart";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { Grid } from "rift-ds/components/Grid/Grid";
import { LegendTile } from "rift-ds/components/LegendTile/LegendTile";
import { Meter } from "rift-ds/components/Meter/Meter";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Skeleton } from "rift-ds/components/Skeleton/Skeleton";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Table } from "rift-ds/components/Table/Table";
import { STOREFRONTS } from "@/data/order-ledger";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useAppContext } from "@/lib/demos/engine/context";
import { riftRecordId, riftRecordPath } from "@/lib/demos/rift-records";
import { LARGEST_CUSTOMERS_SHOWN, TOP_ORDERS_SHOWN, customerKpis, largestCustomers, npsSpread, ordersByStorefront, productKpis, periodName, returnsIn, topOrders, trendOf, unitsByMonth, type RollupKpi, type StatsPeriod } from "@/lib/demos/rollups";
import { Arrives } from "./arrival";
import { RecordLink } from "./RecordLink";
import { Under } from "./recordPanel";
import { useEditedRows } from "./StatBand";
import { StatusBadge } from "./StatusBadge";
import { StorefrontMark } from "./StorefrontMark";
import { CardHead } from "./visuals";
import styles from "./visuals.module.css";

const LOCALE = "en-US";
/** The width, in pixels, under which Top orders folds to two columns. */
const TOP_ORDERS_FOLD = 500;
const RETURNS_SHOWN = 5;
const SCORES_HEIGHT = 190;
const UNITS_HEIGHT = 230;

const series = (n: number) => `var(--color-chart-series-${n})`;
const count = (n: number) => n.toLocaleString(LOCALE);
const dollars = (n: number) => `$${count(Math.round(n))}`;

/** What a section of the Dashboard draws, over the dates its filter is set to. */
export type SummaryProps = { period: StatsPeriod };

/** A figure with its move on the dates before. `good` is the direction that is good news, which the arrow alone does not say; neither, for a figure that is only a level. The card's header names it. */
function Figure({ kpi, good, against, counts, loading }: { loading: boolean; kpi: RollupKpi; good: "up" | "down" | "neither"; against: string; /** What it counts, where the header does not say. */ counts?: string }) {
  return <Stat loading={loading} value={kpi.value} label={counts ? `${counts}, against ${against}` : `Against ${against}`} delta={kpi.delta} trend={kpi.trend} sentiment={good === "neither" ? "neutral" : kpi.trend === good ? "positive" : "negative"} deltaPlacement="auto" />;
}

/** The places a ranked list holds while it is worked out. */
const places = (n: number) => Array.from({ length: n }, (_, at) => at);
/** A name in one of them, of its own length. */
const Held = ({ at }: { at: number }) => <Skeleton variant="text" width={["72%", "54%", "64%"][at % 3]} aria-hidden="true" />;
const HeldValue = () => <Skeleton variant="text" width="3.5rem" aria-hidden="true" />;
/** Where the Sales section above leaves the page's cascade (SalesFigures). */
const AFTER_SALES = 4;

/** A row of cards on the page's two columns, folding to one as it narrows: the Grid the Sales charts sit in, so every card on the Dashboard shares their lines. */
function CardGrid({ label, cards }: { /** The row's accessible name. */ label: string; cards: readonly { id: string; node: (loading: boolean) => ReactNode }[] }) {
  return (
    <Grid as="section" columns={2} minColumnWidth="26rem" aria-label={label}>
      {cards.map((card, at) => (
        <Arrives key={card.id} order={AFTER_SALES + at}>
          {card.node}
        </Arrives>
      ))}
    </Grid>
  );
}

/** The largest orders of the section's dates. In a card too narrow for four columns the customer goes under the order and the status is left to the order's record, so the revenue they are ranked by stays in view. */
function TopOrders({ orders, dates, loading }: { loading: boolean; orders: ReturnType<typeof topOrders>; dates: string }) {
  const density = useTemplateDensity();
  const seat = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (!seat.current) return;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < TOP_ORDERS_FOLD));
    observer.observe(seat.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={seat} className={loading && narrow ? `${styles.fits} ${styles.heldTwoLines}` : styles.fits}>
      <Table
        size={density}
        frameless
        loading={loading}
        caption={`The largest orders by net revenue, ${dates}`}
        captionHidden
        columns={[
          { key: "order", header: "Order", rowHeader: true },
          ...(narrow ? [] : [{ key: "customer", header: "Customer" }, { key: "status", header: "Status" }]),
          { key: "revenue", header: narrow ? "Revenue" : "Net revenue", align: "end" },
        ]}
        rows={loading ? places(TOP_ORDERS_SHOWN).map((at) => ({ id: String(at), cells: {} })) : orders.map(({ values }) => {
          const id = String(values.orderId);
          const name = String(values.customer);
          const order = <RecordLink href={riftRecordPath("orders", id)}>{id}</RecordLink>;
          const customer = <RecordLink href={riftRecordPath("customers", riftRecordId("customers", name))}>{name}</RecordLink>;
          return {
            id,
            cells: {
              order: narrow ? <Under line={customer}>{order}</Under> : order,
              customer,
              status: <StatusBadge column="status" value={values.status} />,
              revenue: dollars(Number(values.netRevenue)),
            },
          };
        })}
      />
    </div>
  );
}

/** Orders: the online ones by storefront, busiest first, beside the largest, each a way to its record. */
export function OrdersVisuals({ period }: SummaryProps) {
  useAppContext("order-kpis");
  const density = useTemplateDensity();
  const rows = useEditedRows();
  const { online, top } = useMemo(() => ({ online: ordersByStorefront(rows, period), top: topOrders(rows, TOP_ORDERS_SHOWN, period) }), [rows, period]);
  const { total, storefronts } = online;
  const most = Math.max(1, ...storefronts.map(({ placed }) => placed));
  return (
    <CardGrid
      label={`Orders, ${period.dates} against ${period.against}`}
      cards={[
        {
          id: "storefronts",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title="Orders by storefront" note={periodName(period)} />
              <Figure loading={loading} kpi={total.orders} good="up" against={period.against} counts="Online orders" />
              <ol className={styles.storefronts}>
                {loading && places(STOREFRONTS.length).map((at) => (
                  <li key={at} className={styles.storefront}>
                    <Skeleton variant="rectangular" width="var(--icon-size)" height="var(--icon-size)" aria-hidden="true" />
                    <span className={styles.storefrontName}><Held at={at} /></span>
                    <HeldValue />
                    <Meter size={density} className={styles.storefrontBar} aria-hidden="true" value={0} />
                  </li>
                ))}
                {!loading && storefronts.map(({ name, placed }) => (
                  <li key={name} className={styles.storefront}>
                    <StorefrontMark name={name} />
                    <span className={styles.storefrontName}>{name}</span>
                    <span className={styles.storefrontValue}>{count(placed)}</span>
                    <Meter size={density} className={styles.storefrontBar} aria-label={`${name} orders`} value={placed} max={most} valueText={count(placed)} locale={LOCALE} />
                  </li>
                ))}
              </ol>
              <div className={styles.splitLegend}>
                {[total.revenue, total.average, total.margin].map(({ label, value }) => (
                  <LegendTile key={label} label={label} value={value} loading={loading} />
                ))}
              </div>
            </Panel>
          ),
        },
        {
          id: "top-orders",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title="Top orders" note={`${periodName(period)}, by net revenue`} />
              <TopOrders loading={loading} orders={top} dates={period.dates} />
            </Panel>
          ),
        },
      ]}
    />
  );
}

/** Customers: the month's largest, each a way to its record, beside the scores customers gave. */
export function CustomersVisuals({ period }: SummaryProps) {
  useAppContext("customer-kpis");
  const density = useTemplateDensity();
  const rows = useEditedRows();
  const { figures, largest, scores } = useMemo(() => ({ figures: customerKpis(rows, period), largest: largestCustomers(rows, LARGEST_CUSTOMERS_SHOWN, period), scores: npsSpread(rows, period) }), [rows, period]);
  const [active, topShare, perCustomer, nps] = figures;
  const most = Math.max(1, ...largest.map((customer) => customer.revenue));
  return (
    <CardGrid
      label={`Customers, ${period.dates} against ${period.against}`}
      cards={[
        {
          id: "largest",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title="Largest customers" note={`${periodName(period)}, by net revenue`} />
              <ol className={styles.ranked}>
                {loading && places(LARGEST_CUSTOMERS_SHOWN).map((at) => (
                  <li key={at} className={styles.rankedRow}>
                    <span className={styles.rankedName}><Held at={at} /></span>
                    <Meter size={density} className={styles.rankedBar} aria-hidden="true" value={0} />
                    <span className={styles.rankedValue}><HeldValue /></span>
                  </li>
                ))}
                {!loading && largest.map((customer) => (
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
                    <LegendTile label={kpi.label} value={kpi.value} loading={loading} />
                  </div>
                ))}
              </div>
            </Panel>
          ),
        },
        {
          id: "scores",
          node: (loading) => (
            <Panel bordered className={styles.card} data-chat-source={nps.label}>
              <CardHead title={nps.label} note={periodName(period)} />
              <Figure loading={loading} kpi={nps} good="up" against={period.against} />
              <BarChart loading={loading} bare data={scores} xKey="score" yKey="orders" dataLabel="Orders" drawingLabel="Finished orders by the score their customer gave, 0 to 10" height={SCORES_HEIGHT} locale={LOCALE} />
            </Panel>
          ),
        },
      ]}
    />
  );
}

/** Products: the year's units against the year before, beside how often each category comes back. */
export function ProductsVisuals({ period }: SummaryProps) {
  useAppContext("product-kpis");
  const density = useTemplateDensity();
  const rows = useEditedRows();
  const { figures, units, returns } = useMemo(() => ({ figures: productKpis(rows, period), units: unitsByMonth(rows, period), returns: returnsIn(rows, period) }), [rows, period]);
  const [sold, perUnit, returned, discount] = figures;
  const trend = trendOf(period);
  const most = Math.max(1, ...returns.map((row) => row.rate));
  return (
    <CardGrid
      label={`Products, ${period.dates} against ${period.against}`}
      cards={[
        {
          id: "units",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title={sold.label} note={periodName(period)} />
              <div data-chat-source={sold.label}>
                <Figure loading={loading} kpi={sold} good="up" against={period.against} />
              </div>
              <AreaChart
                bare
                loading={loading}
                data={units}
                xKey="month"
                series={[
                  { dataKey: "units", label: trend.label, color: series(1) },
                  { dataKey: "before", label: trend.id === "12-months" ? "The 12 before" : trend.against.charAt(0).toUpperCase() + trend.against.slice(1), color: "var(--color-text-tertiary)" },
                ]}
                height={UNITS_HEIGHT}
                locale={LOCALE}
              />
            </Panel>
          ),
        },
        {
          id: "returns",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title={returned.label} note={periodName(period)} />
              <div data-chat-source={returned.label}>
                <Figure loading={loading} kpi={returned} good="down" against={period.against} />
              </div>
              <div className={styles.meters}>
                {loading && places(RETURNS_SHOWN).map((at) => (
                  <div key={at} className={styles.heldMeter} aria-hidden="true">
                    <Held at={at} />
                    <Meter size={density} value={0} />
                  </div>
                ))}
                {!loading && returns.slice(0, RETURNS_SHOWN).map((row) => (
                  <Meter key={row.category} size={density} label={row.category} value={row.rate} max={most} showValue valueText={`${row.rate.toFixed(1)}%`} variant="neutral" locale={LOCALE} />
                ))}
              </div>
              <div className={styles.splitLegend}>
                {[perUnit, discount].map((kpi) => (
                  <div key={kpi.label} data-chat-source={kpi.label}>
                    <LegendTile label={kpi.label} value={kpi.value} loading={loading} />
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
