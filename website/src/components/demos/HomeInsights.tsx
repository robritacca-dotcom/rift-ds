"use client";

/**
 * Experiment: more of the business on the Rift demo's Home, under the Sales
 * summary. October's top customers and top products and the orders that need
 * attention, all worked out from the ledger as the reader has edited it, so a
 * change made on the Orders page, by Rift AI or by an agent moves these too.
 * Drawn from the library alone: Grid, Panel, Heading, Table, Stat and Badge.
 * Needs OrderEditsProvider.
 */

import { useMemo } from "react";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Table, type TableRow } from "rift-ds/components/Table/Table";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { ledgerRows } from "@/data/order-ledger";
import { withEdit } from "@/lib/order-actions";

/* The KPI band's month: the ledger's last full month before its "today". */
const MONTH = "2026-10";
const TOP = 5;

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const count = new Intl.NumberFormat("en-US");
const percent = (value: number) => `${value.toFixed(1)}%`;

type Values = Record<string, unknown>;
const num = (value: unknown) => (typeof value === "number" ? value : 0);
const str = (value: unknown) => (typeof value === "string" ? value : "");

interface Tally {
  name: string;
  group: string;
  orders: number;
  units: number;
  revenue: number;
  margin: number;
}

function topBy(rows: Values[], key: string, groupKey: string): Tally[] {
  const tallies = new Map<string, Tally>();
  for (const row of rows) {
    const name = str(row[key]);
    const tally = tallies.get(name) ?? { name, group: str(row[groupKey]), orders: 0, units: 0, revenue: 0, margin: 0 };
    tally.orders += 1;
    tally.units += num(row.units);
    tally.revenue += num(row.netRevenue);
    tally.margin += num(row.margin);
    tallies.set(name, tally);
  }
  return [...tallies.values()].sort((a, b) => b.revenue - a.revenue).slice(0, TOP);
}

const SEGMENT_TONE: Record<string, "info" | "positive" | "neutral"> = { Enterprise: "info", "Mid-market": "positive" };

export function HomeInsights() {
  const { edits } = useOrderEdits();
  const { customers, products, attention } = useMemo(() => {
    const all = ledgerRows().map((row) => (edits[row.id] ? withEdit(row.values, edits[row.id]) : row.values) as Values);
    const month = all.filter((row) => str(row.placedOn).startsWith(MONTH) && str(row.status) !== "Cancelled");
    const open = all.filter((row) => !["Delivered", "Returned", "Cancelled"].includes(str(row.status)));
    const overdue = all.filter((row) => str(row.payment) === "Overdue");
    const delayed = open.filter((row) => str(row.status) === "Delayed");
    const risky = open.filter((row) => str(row.risk) === "High");
    const sum = (rows: Values[]) => rows.reduce((total, row) => total + num(row.netRevenue), 0);
    return {
      customers: topBy(month, "customer", "segment"),
      products: topBy(month, "product", "category"),
      attention: [
        { label: "Overdue payments", value: count.format(overdue.length), caption: `${money.format(sum(overdue))} outstanding`, icon: "payments" },
        { label: "Delayed shipments", value: count.format(delayed.length), caption: `${money.format(sum(delayed))} in transit`, icon: "local_shipping" },
        { label: "High-risk open orders", value: count.format(risky.length), caption: `${money.format(sum(risky))} to review`, icon: "shield" },
      ],
    };
  }, [edits]);

  const customerRows: TableRow[] = customers.map((tally) => ({
    id: tally.name,
    cells: {
      customer: tally.name,
      segment: <Badge variant={SEGMENT_TONE[tally.group] ?? "neutral"} label={tally.group} />,
      orders: count.format(tally.orders),
      revenue: money.format(tally.revenue),
      margin: percent(tally.revenue ? (tally.margin / tally.revenue) * 100 : 0),
    },
  }));
  const productRows: TableRow[] = products.map((tally) => ({
    id: tally.name,
    cells: {
      product: tally.name,
      category: tally.group,
      units: count.format(tally.units),
      revenue: money.format(tally.revenue),
    },
  }));

  return (
    <>
      <Stack as="section" gap="400" aria-labelledby="home-attention">
        <Heading level={2} tier="heading-3" id="home-attention">
          Needs attention
        </Heading>
        <Grid columns={3} minColumnWidth="14rem">
          {attention.map((item) => (
            <Panel key={item.label} bordered data-chat-source={item.label}>
              <Stat icon={item.icon} value={item.value} label={item.label} caption={item.caption} captionPlacement="label" />
            </Panel>
          ))}
        </Grid>
      </Stack>

      <Grid columns={2} minColumnWidth="26rem">
        <Panel bordered role="region" aria-labelledby="home-customers" data-chat-source="Top customers">
          <Stack gap="300">
            <Heading level={2} tier="title-body" id="home-customers">
              Top customers in October
            </Heading>
            <Table
              frameless
              size="compact"
              caption="Top customers in October, by net revenue"
              captionHidden
              columns={[
                { key: "customer", header: "Customer", rowHeader: true },
                { key: "segment", header: "Segment" },
                { key: "orders", header: "Orders", align: "end" },
                { key: "revenue", header: "Net revenue", align: "end", sort: "desc" },
                { key: "margin", header: "Margin", align: "end" },
              ]}
              rows={customerRows}
            />
          </Stack>
        </Panel>

        <Panel bordered role="region" aria-labelledby="home-products" data-chat-source="Top products">
          <Stack gap="300">
            <Heading level={2} tier="title-body" id="home-products">
              Top products in October
            </Heading>
            <Table
              frameless
              size="compact"
              caption="Top products in October, by net revenue"
              captionHidden
              columns={[
                { key: "product", header: "Product", rowHeader: true },
                { key: "category", header: "Category" },
                { key: "units", header: "Units", align: "end" },
                { key: "revenue", header: "Net revenue", align: "end", sort: "desc" },
              ]}
              rows={productRows}
            />
          </Stack>
        </Panel>
      </Grid>
    </>
  );
}
