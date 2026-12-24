"use client";

/**
 * What the Dashboard shows of each business page (the page itself opens with its
 * own small figures, PageFigures.tsx): each its own data in the form that suits
 * it, so no two rows are alike. Orders is the online ones by storefront, each under its logo, beside the largest orders, Customers
 * who spent most, beside how happy they were, Products a year of units
 * against the one before, beside how often each category comes back, Storefronts
 * the year stacked by storefront beside what each leaves after its fee, Accounts
 * what each holds today beside what the money went on, Calendar the deliveries due
 * and late by month beside each day of the week ahead. Every row
 * is two equal halves, the columns the Sales charts above them on the Dashboard take, so
 * the cards line up down the page (CardGrid), and every card wears one header
 * (CardHead). Every number comes from lib/demos/rollups.ts, over the
 * ledger with the page's edits laid on it, so a change made anywhere (the
 * selection bar, Rift AI's card, an agent over MCP) moves them as it moves the
 * table. Each row reports itself to Rift AI as the registry part it is.
 *
 * Every line that names something is a way to it, the whole line the target: an
 * order or a customer opens beside the page, a storefront opens Orders narrowed
 * to it over the same dates, and a category opens Products narrowed to it.
 */
import NextLink from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AreaChart } from "rift-ds/components/Chart/AreaChart";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Link } from "rift-ds/components/Link/Link";
import { LegendTile } from "rift-ds/components/LegendTile/LegendTile";
import { PieChart } from "rift-ds/components/Chart/PieChart";
import { StackedBarChart } from "rift-ds/components/Chart/StackedBarChart";
import { Meter } from "rift-ds/components/Meter/Meter";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Skeleton } from "rift-ds/components/Skeleton/Skeleton";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Table } from "rift-ds/components/Table/Table";
import { STOREFRONTS } from "@/data/order-ledger";
import { reportPath } from "@/lib/demos/report-settings";
import { COMING_DAYS, calendarSummary } from "@/lib/demos/rift-calendar";
import { CALENDAR_PATH } from "@/lib/demos/rift-plans";
import { cellText, figureMove, reportSummary } from "@/lib/demos/rift-reports";
import type { OpenPage } from "@/components/templates/MerchantSales/MerchantChat";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useAppContext } from "@/lib/demos/engine/context";
import { NO_TABLE_CHANGE, nextView, type TableChange } from "@/lib/demos/engine/table-change";
import { riftListPath, riftRecordId, riftRecordPath, type RiftRecordPage } from "@/lib/demos/rift-records";
import { LARGEST_CUSTOMERS_SHOWN, TOP_ORDERS_SHOWN, accountSummary, axisDollars, customerKpis, largestCustomers, npsSpread, ordersByStorefront, productKpis, periodDays, periodName, returnsIn, storefrontSummary, topOrders, trendOf, unitsByMonth, type RollupKpi, type StatsPeriod } from "@/lib/demos/rollups";
import { AccountMark } from "./AccountMark";
import { Marked } from "./BusinessMark";
import { Arrives } from "./arrival";
import { RecordLink } from "./RecordLink";
import { Under } from "./recordPanel";
import { useDemo } from "./RiftDemo";
import { useEditedRows } from "./StatBand";
import { StatusBadge } from "./StatusBadge";
import { Stack } from "rift-ds/components/Stack/Stack";
import { StorefrontMark } from "./StorefrontMark";
import { CardHead } from "./visuals";
import styles from "./visuals.module.css";

const LOCALE = "en-US";
/** The width, in pixels, under which Top orders folds to two columns. */
const CARD_TABLE_FOLD = 500;
const RETURNS_SHOWN = 5;
const SCORES_HEIGHT = 190;
const UNITS_HEIGHT = 230;
const STOREFRONTS_HEIGHT = 260;
const SPENDING_HEIGHT = 300;
const DELIVERIES_HEIGHT = 260;
const REPORT_CHART_HEIGHT = 230;
/** The places the accounts' list holds while it is worked out. */
const ACCOUNTS_HELD = 6;

const series = (n: number) => `var(--color-chart-series-${n})`;
const count = (n: number) => n.toLocaleString(LOCALE);
const dollars = (n: number) => `$${count(Math.round(n))}`;
const shortDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString(LOCALE, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** What a section of the Dashboard draws, over the dates its filter is set to. */
export type SummaryProps = { period: StatsPeriod; /** Takes the reader to a page, then runs something on its table. */ openPage: OpenPage };

/** A line of a card that opens a page with its table narrowed to what the line counts. Its address is the page's own, so a new tab goes there too. */
export function NarrowedLink({ page, change, openPage, ...rest }: { page: RiftRecordPage; change: Partial<TableChange>; openPage: OpenPage; className?: string; "aria-label"?: string; children: ReactNode }) {
  const href = riftListPath(page);
  return (
    <NextLink /* reach: tool set_table */
      {...rest}
      href={href}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openPage(href, (table) => table.applyView(nextView(table.view, { ...NO_TABLE_CHANGE, search: "", grouping: [], ...change })), page);
      }}
    />
  );
}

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

/** Whether a card is too narrow for a table's every column, for one that then puts a column under another. */
function useNarrow() {
  const seat = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (!seat.current) return;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < CARD_TABLE_FOLD));
    observer.observe(seat.current);
    return () => observer.disconnect();
  }, []);
  return { seat, narrow };
}

/** The largest orders of the section's dates. In a card too narrow for four columns the customer goes under the order and the status is left to the order's record, so the revenue they are ranked by stays in view. */
function TopOrders({ orders, dates, loading }: { loading: boolean; orders: ReturnType<typeof topOrders>; dates: string }) {
  const density = useTemplateDensity();
  const { seat, narrow } = useNarrow();
  return (
    <div ref={seat} className={loading && narrow ? `${styles.fits} ${styles.heldTwoLines}` : styles.fits}>
      <Table
        size={density}
        frameless
        rowLinks
        loading={loading}
        caption={`The largest orders by net revenue, ${dates}`}
        captionHidden
        columns={[
          { key: "order", header: "Order", rowHeader: true, noWrap: !narrow },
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
export function OrdersVisuals({ period, openPage }: SummaryProps) {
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
              <ol className={`${styles.storefronts} ${styles.pressList}`}>
                {loading && places(STOREFRONTS.length).map((at) => (
                  <li key={at}>
                    <div className={`${styles.storefront} ${styles.pressRow}`}>
                      <Skeleton variant="rectangular" width="var(--icon-size)" height="var(--icon-size)" aria-hidden="true" />
                      <span className={styles.storefrontName}><Held at={at} /></span>
                      <HeldValue />
                      <Meter size={density} className={styles.storefrontBar} aria-hidden="true" value={0} />
                    </div>
                  </li>
                ))}
                {!loading && storefronts.map(({ name, placed }) => (
                  <li key={name}>
                    <NarrowedLink
                      page="orders"
                      openPage={openPage}
                      className={`${styles.storefront} ${styles.pressRow}`}
                      aria-label={`${name}, ${count(placed)} orders`}
                      change={{ filters: [{ column: "placedOn", operator: "between", value: [...periodDays(period)] }, { column: "storefront", operator: "isAnyOf", value: [name] }] }}
                    >
                      <StorefrontMark name={name} />
                      <span className={styles.storefrontName}>{name}</span>
                      <span className={styles.storefrontValue}>{count(placed)}</span>
                      <Meter size={density} className={styles.storefrontBar} aria-hidden="true" value={placed} max={most} locale={LOCALE} />
                    </NarrowedLink>
                  </li>
                ))}
              </ol>
              <Grid columns={3} minColumnWidth="7.5rem" gap="200">
                {[total.revenue, total.average, total.margin].map(({ label, value }) => (
                  <LegendTile key={label} label={label} value={value} loading={loading} />
                ))}
              </Grid>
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
              <ol className={`${styles.ranked} ${styles.pressList}`}>
                {loading && places(LARGEST_CUSTOMERS_SHOWN).map((at) => (
                  <li key={at}>
                    <div className={`${styles.rankedRow} ${styles.pressRow}`}>
                      <span className={styles.rankedName}><Held at={at} /></span>
                      <Meter size={density} className={styles.rankedBar} aria-hidden="true" value={0} />
                      <span className={styles.rankedValue}><HeldValue /></span>
                    </div>
                  </li>
                ))}
                {!loading && largest.map((customer) => (
                  <li key={customer.name}>
                    <RecordLink href={riftRecordPath("customers", riftRecordId("customers", customer.name))} className={`${styles.rankedRow} ${styles.pressRow}`} aria-label={`${customer.name}, ${dollars(customer.revenue)}`}>
                      <span className={styles.rankedName}>{customer.name}</span>
                      <Meter size={density} className={styles.rankedBar} aria-hidden="true" value={customer.revenue} max={most} locale={LOCALE} />
                      <span className={styles.rankedValue}>{dollars(customer.revenue)}</span>
                    </RecordLink>
                  </li>
                ))}
              </ol>
              <Grid columns={3} minColumnWidth="7.5rem" gap="200">
                {[active, topShare, perCustomer].map((kpi) => (
                  <div key={kpi.label} data-chat-source={kpi.label}>
                    <LegendTile label={kpi.label} value={kpi.value} loading={loading} />
                  </div>
                ))}
              </Grid>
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
export function ProductsVisuals({ period, openPage }: SummaryProps) {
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
              <div className={`${styles.meters} ${styles.pressList}`}>
                {loading && places(RETURNS_SHOWN).map((at) => (
                  <div key={at} className={`${styles.heldMeter} ${styles.pressRow}`} aria-hidden="true">
                    <Held at={at} />
                    <Meter size={density} value={0} />
                  </div>
                ))}
                {!loading && returns.slice(0, RETURNS_SHOWN).map((row) => (
                  <NarrowedLink
                    key={row.category}
                    page="products"
                    openPage={openPage}
                    className={styles.pressRow}
                    aria-label={`${row.category}, ${row.rate.toFixed(1)}% returned`}
                    change={{ filters: [{ column: "category", operator: "isAnyOf", value: [row.category] }], sorts: [{ key: "returnPct", direction: "desc" }] }}
                  >
                    <Meter size={density} aria-hidden="true" label={row.category} value={row.rate} max={most} showValue valueText={`${row.rate.toFixed(1)}%`} variant="neutral" locale={LOCALE} />
                  </NarrowedLink>
                ))}
              </div>
              <Grid columns={3} minColumnWidth="7.5rem" gap="200">
                {[perUnit, discount].map((kpi) => (
                  <div key={kpi.label} data-chat-source={kpi.label}>
                    <LegendTile label={kpi.label} value={kpi.value} loading={loading} />
                  </div>
                ))}
              </Grid>
            </Panel>
          ),
        },
      ]}
    />
  );
}

/** Storefronts: the year stacked by storefront, beside what each leaves once its fee is taken. */
export function StorefrontsVisuals({ period }: SummaryProps) {
  useAppContext("storefront-summary");
  const density = useTemplateDensity();
  const { seat, narrow } = useNarrow();
  const rows = useEditedRows();
  const { figures, each, months } = useMemo(() => storefrontSummary(rows, period), [rows, period]);
  const [revenue, fees, left] = figures;
  return (
    <CardGrid
      label={`Storefronts, ${period.dates} against ${period.against}`}
      cards={[
        {
          id: "online",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title={revenue.label} note={periodName(period)} />
              <Figure loading={loading} kpi={revenue} good="up" against={period.against} />
              <StackedBarChart
                bare
                loading={loading}
                data={months}
                xKey="month"
                /* One that has sold nothing yet has no bar to name. */
                series={each.filter(({ name }) => months.some((month) => Number((month as Record<string, unknown>)[name]) > 0)).map(({ name }, at) => ({ dataKey: name, label: name, color: series(at + 1) }))}
                height={STOREFRONTS_HEIGHT}
                drawingLabel="Online revenue by month, by storefront"
                yAxisFormatter={axisDollars}
                valueFormatter={dollars}
                locale={LOCALE}
              />
            </Panel>
          ),
        },
        {
          id: "after-fees",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title="After fees" note={`${periodName(period)}, by net revenue`} />
              <div ref={seat} className={styles.fits}>
                <Table
                  size={density}
                  frameless
                  rowLinks
                  loading={loading}
                  caption={`What each storefront leaves after its fee, ${period.dates}`}
                  captionHidden
                  columns={[
                    { key: "storefront", header: "Storefront", rowHeader: true },
                    { key: "revenue", header: "Revenue", align: "end" },
                    ...(narrow ? [] : [{ key: "fee", header: "Fee", align: "end" as const }]),
                    { key: "left", header: "Left", align: "end" },
                  ]}
                  rows={loading ? places(STOREFRONTS.length).map((at) => ({ id: String(at), cells: {} })) : each.map(({ name, removed, revenue: earned, fee, left: over }) => ({
                    id: name,
                    cells: {
                      storefront: (
                        <Marked name={name} size="row" under={[removed ? "Deleted" : "", narrow ? (fee ? `${fee}% fee` : "No fee") : ""].filter(Boolean).join(", ") || undefined}>
                          {removed ? name : <RecordLink href={riftRecordPath("storefronts", riftRecordId("storefronts", name))}>{name}</RecordLink>}
                        </Marked>
                      ),
                      revenue: dollars(earned),
                      fee: fee ? `${fee}%` : "None",
                      left: dollars(over),
                    },
                  }))}
                />
              </div>
              <Grid columns={3} minColumnWidth="7.5rem" gap="200">
                {[fees, left].map(({ label, value }) => (
                  <LegendTile key={label} label={label} value={value} loading={loading} />
                ))}
              </Grid>
            </Panel>
          ),
        },
      ]}
    />
  );
}

/** The Reports section: what was sold and what was left of it by month, beside what customers owe today by how late it is. Each opens its report. */
export function ReportsVisuals({ period }: SummaryProps) {
  useAppContext("report-summary");
  const density = useTemplateDensity();
  const rows = useEditedRows();
  const { profit, owed } = useMemo(() => reportSummary(rows, period), [rows, period]);
  const left = profit.figures.find(({ label }) => label === "Net profit");
  const move = left && figureMove(left);
  const total = owed.figures[0];
  const late = owed.chart?.data ?? [];
  const money = (value: number) => cellText(value, "money");
  return (
    <CardGrid
      label={`Reports, ${period.dates} against ${period.against}`}
      cards={[
        {
          id: "net-profit",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title={left?.label ?? "Net profit"} note={periodName(period)} />
              <Figure loading={loading} kpi={{ icon: "trending_up", label: "Net profit", value: left ? cellText(left.value, left.format) : "", delta: move?.text, trend: move ? (move.up ? "up" : "down") : undefined }} good="up" against={period.against} />
              <StackedBarChart bare stacked={false} loading={loading} data={profit.chart?.data ?? []} xKey="label" series={(profit.chart?.series ?? []).map(({ key, label }) => ({ dataKey: key, label }))} height={REPORT_CHART_HEIGHT} drawingLabel={profit.chart?.title} yAxisFormatter={axisDollars} valueFormatter={money} locale={LOCALE} />
              <div><Link size={density} variant="standalone" linkComponent={NextLink} href={reportPath("profit-and-loss")}>Profit and loss</Link></div>
            </Panel>
          ),
        },
        {
          id: "owed",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title="Owed by customers" note="Today" />
              <Stat loading={loading} value={total ? cellText(total.value, total.format) : ""} label={loading ? "On unpaid orders" : (total?.caption ?? "")} />
              <BarChart bare loading={loading} data={late} xKey="label" yKey="now" dataLabel="Owed" height={REPORT_CHART_HEIGHT} drawingLabel={owed.chart?.title} yAxisFormatter={axisDollars} valueFormatter={money} locale={LOCALE} />
              <div><Link size={density} variant="standalone" linkComponent={NextLink} href={reportPath("receivables-aging")}>Receivables aging</Link></div>
            </Panel>
          ),
        },
      ]}
    />
  );
}

/** Accounts: what each holds or owes today, each a way to its record, beside what the money went on. */
export function AccountsVisuals({ period }: SummaryProps) {
  useAppContext("account-summary");
  const rows = useEditedRows();
  const { balance, owed, accounts, spent, categories } = useMemo(() => accountSummary(rows, period), [rows, period]);
  return (
    <CardGrid
      label={`Accounts, ${period.dates} against ${period.against}`}
      cards={[
        {
          id: "balances",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title={balance.label} note="Today" />
              <Stat loading={loading} value={balance.value} label={balance.caption} />
              <ol className={`${styles.ranked} ${styles.pressList}`}>
                {loading && places(ACCOUNTS_HELD).map((at) => (
                  <li key={at}>
                    <div className={`${styles.account} ${styles.pressRow}`}>
                      <Skeleton variant="rectangular" width="var(--icon-size-800)" height="var(--icon-size-800)" aria-hidden="true" />
                      <span className={styles.rankedName}><Held at={at} /></span>
                      <HeldValue />
                    </div>
                  </li>
                ))}
                {!loading && accounts.map((account) => (
                  <li key={account.name}>
                    <RecordLink href={riftRecordPath("accounts", riftRecordId("accounts", account.name))} className={`${styles.account} ${styles.pressRow}`} aria-label={`${account.name}, ${dollars(account.balance)}${account.owed ? " owed" : ""}`}>
                      <AccountMark institution={account.institution} />
                      <span className={styles.rankedName}>{account.name}</span>
                      <span className={styles.rankedValue}>{dollars(account.balance)}{account.owed ? " owed" : ""}</span>
                    </RecordLink>
                  </li>
                ))}
              </ol>
              <Grid columns={2} minColumnWidth="8.5rem" gap="200">
                <LegendTile label={owed.label} value={owed.value} loading={loading} />
              </Grid>
            </Panel>
          ),
        },
        {
          id: "money-out",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <Stack gap="400">
                <CardHead title={spent.label} note={periodName(period)} />
                <Figure loading={loading} kpi={spent} good="neither" against={period.against} />
              </Stack>
              <PieChart bare loading={loading} data={categories.map((slice, at) => ({ ...slice, color: series(at + 1) }))} innerRadius="62%" height={SPENDING_HEIGHT} drawingLabel="Money out by what it went on" valueFormatter={dollars} locale={LOCALE} />
            </Panel>
          ),
        },
      ]}
    />
  );
}

/** Calendar: how many deliveries were due and how many ran late by month, beside each of the next seven days. */
export function CalendarVisuals({ period }: SummaryProps) {
  useAppContext("calendar-summary");
  const density = useTemplateDensity();
  const { setCalendar } = useDemo();
  const rows = useEditedRows();
  const { due, late, lateShare, move, months, over, ahead } = useMemo(() => calendarSummary(rows, period), [rows, period]);
  const shown: RollupKpi = { icon: "local_shipping", label: "Late deliveries", value: `${lateShare.toFixed(1)}%`, delta: `${move >= 0 ? "+" : "−"}${Math.abs(move).toFixed(1)} pts`, trend: move >= 0 ? "up" : "down" };
  return (
    <CardGrid
      label={`Calendar, ${period.dates} against ${period.against}`}
      cards={[
        {
          id: "late",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title={shown.label} note={periodName(period)} />
              <Figure loading={loading} kpi={shown} good="down" against={period.against} />
              <StackedBarChart
                bare
                loading={loading}
                data={months}
                xKey="month"
                series={[
                  { dataKey: "onTime", label: "On time", color: series(1) },
                  { dataKey: "late", label: "Late", color: series(2) },
                ]}
                height={DELIVERIES_HEIGHT}
                drawingLabel={`Deliveries due by month, ${over}, on time and late`}
                valueFormatter={count}
                locale={LOCALE}
              />
              <Grid columns={2} minColumnWidth="8.5rem" gap="200">
                <LegendTile label="Due" value={count(due)} loading={loading} />
                <LegendTile label="Late" value={count(late)} loading={loading} />
              </Grid>
            </Panel>
          ),
        },
        {
          id: "ahead",
          node: (loading) => (
            <Panel bordered className={styles.card}>
              <CardHead title="The week ahead" note={`Next ${COMING_DAYS} days`} />
              <Table
                size={density}
                frameless
                rowLinks
                loading={loading}
                caption={`Deliveries due, money expected in and set costs out on each of the next ${COMING_DAYS} days`}
                captionHidden
                columns={[
                  { key: "day", header: "Day", rowHeader: true, noWrap: true },
                  { key: "due", header: "Due", align: "end" },
                  { key: "in", header: "In", align: "end" },
                  { key: "out", header: "Out", align: "end" },
                ]}
                rows={loading ? places(COMING_DAYS).map((at) => ({ id: String(at), cells: {} })) : ahead.days.map(({ date, deliveries, payouts, costs }) => ({
                  id: date,
                  cells: {
                    day: <NextLink /* reach: control calendar.view, control calendar.date */ href={CALENDAR_PATH} onClick={() => setCalendar({ view: "day", date, open: null })}>{shortDay(date)}</NextLink>,
                    due: count(deliveries?.due ?? 0),
                    in: dollars(payouts?.amount ?? 0),
                    out: dollars(costs.reduce((total, { amount }) => total + amount, 0)),
                  },
                }))}
              />
              <Grid columns={3} minColumnWidth="7.5rem" gap="200">
                <LegendTile label="Expected in" value={dollars(ahead.payouts)} loading={loading} />
                <LegendTile label="Set costs out" value={dollars(ahead.costs)} loading={loading} />
                <LegendTile label="Your plans" value={count(ahead.plans.length)} loading={loading} />
              </Grid>
            </Panel>
          ),
        },
      ]}
    />
  );
}
