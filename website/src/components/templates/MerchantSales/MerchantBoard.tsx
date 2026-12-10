"use client";

/**
 * The merchant's dashboard starter: the board Home's chat holds under its
 * composer (ChatWidget's `widgets` slot), the chat as the store's home page.
 * Every figure is the page's own ledger, the one the Sales page, the table
 * and the assistant read, so the board never says what the chat would
 * contradict: the month's numbers as the KPI band has them, the year's net
 * revenue, and October's orders that wait on the merchant (the latest
 * delayed and the largest overdue) with the customers who bought the most.
 * Each row that invites a question asks the assistant it, through `onAsk`.
 */
import { useMemo } from "react";
import { BarChart } from "rift-ds/charts";
import { PixelAvatar } from "rift-ds/components/PixelAvatar/PixelAvatar";
import { StatusDot } from "rift-ds/components/StatusDot/StatusDot";
import { Widget, WidgetGrid, WidgetGroup, WidgetRow } from "rift-ds/components/Widget/Widget";
import { ledgerRows } from "@/data/order-ledger";
import { MERCHANT_CHART_LABELS, MERCHANT_KPI_PERIOD, type MerchantCharts } from "@/data/merchant-sales";

type Kpi = { label: string; value: string; delta: string };
type Row = { values: Record<string, unknown> };

/** October's orders: the month the KPI band and the starters speak of. */
const MONTH_START = "2026-09-30";
/** Rows per list: enough to act on, few enough that the board fits a screen. */
const LIST_ROWS = 3;

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function boardFacts(rows: readonly Row[]) {
  const month = rows.filter((row) => String(row.values.placedOn) > MONTH_START);
  const delayed = month
    .filter((row) => row.values.status === "Delayed")
    .sort((a, b) => Number(b.values.daysLate) - Number(a.values.daysLate));
  const overdue = month
    .filter((row) => row.values.payment === "Overdue")
    .sort((a, b) => Number(b.values.netRevenue) - Number(a.values.netRevenue));
  const byCustomer = new Map<string, { revenue: number; orders: number }>();
  for (const row of month) {
    if (row.values.status === "Cancelled") continue;
    const name = String(row.values.customer);
    const now = byCustomer.get(name) ?? { revenue: 0, orders: 0 };
    byCustomer.set(name, { revenue: now.revenue + Number(row.values.netRevenue), orders: now.orders + 1 });
  }
  const customers = [...byCustomer.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, LIST_ROWS);
  return { delayed, overdue, customers };
}

export default function MerchantBoard({
  kpis,
  charts,
  onAsk,
}: {
  /** The month's figures, as the Sales page's KPI band shows them (with the reader's edits). */
  kpis: readonly Kpi[];
  /** The year's charts, as the Sales page draws them. */
  charts: MerchantCharts;
  /** Sends a question to the assistant, as a reader's own message. */
  onAsk: (prompt: string) => void;
}) {
  const { delayed, overdue, customers } = useMemo(() => boardFacts(ledgerRows()), []);
  const revenue = useMemo(
    () => MERCHANT_CHART_LABELS.map((label, at) => ({ label, value: charts.revenue.months[at] })),
    [charts],
  );

  return (
    <WidgetGrid>
      <Widget title={MERCHANT_KPI_PERIOD}>
        {kpis.map((kpi) => (
          <WidgetRow key={kpi.label} title={kpi.label} description={`${kpi.delta} on Sep`} meta={kpi.value} />
        ))}
      </Widget>

      <Widget title="Net revenue">
        <BarChart data={revenue} dataLabel="Net revenue ($M)" height={140} bare />
        <WidgetRow title="How does Oct compare to Sep?" meta="Ask" onClick={() => onAsk("How does Oct compare to Sep?")} />
      </Widget>

      <Widget title="Needs you" count={delayed.length + overdue.length}>
        <WidgetGroup label={`Delayed, ${delayed.length}`}>
          {delayed.slice(0, LIST_ROWS).map((row) => (
            <WidgetRow
              key={String(row.values.orderId)}
              leading={<StatusDot variant="warning" size="sm" aria-hidden="true" />}
              title={String(row.values.customer)}
              description={`${row.values.orderId} · ${row.values.carrier}`}
              meta={`${row.values.daysLate} days late`}
              onClick={() => onAsk("Show late orders, worst first")}
            />
          ))}
        </WidgetGroup>
        <WidgetGroup label={`Overdue, ${overdue.length}`}>
          {overdue.slice(0, LIST_ROWS).map((row) => (
            <WidgetRow
              key={String(row.values.orderId)}
              leading={<StatusDot variant="error" size="sm" aria-hidden="true" />}
              title={String(row.values.customer)}
              description={String(row.values.orderId)}
              meta={money.format(Number(row.values.netRevenue))}
              onClick={() => onAsk("How much is overdue?")}
            />
          ))}
        </WidgetGroup>
      </Widget>

      <Widget title="Top customers">
        {customers.map(([name, { revenue: total, orders }]) => (
          <WidgetRow
            key={name}
            leading={<PixelAvatar name={name} />}
            title={name}
            description={`${orders} ${orders === 1 ? "order" : "orders"} in Oct`}
            meta={money.format(total)}
            onClick={() => onAsk("Who orders the most?")}
          />
        ))}
      </Widget>
    </WidgetGrid>
  );
}
