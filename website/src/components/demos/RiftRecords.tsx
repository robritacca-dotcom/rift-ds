"use client";

/**
 * The Rift demo's records: an order, a customer, a product, a storefront or a
 * bank account, opened beside the page from any link to one and drawn again on
 * its own page, from one definition (recordPanel.tsx owns the panel's trail and
 * the two layouts). A record is its row of the catalogue
 * (lib/demos/rift-catalogue.ts), with its orders of the last twelve months, the
 * span its table covers, added up by the same functions; every figure follows
 * the page's edits.
 *
 * An order offers the order actions, everything else its kind's own
 * (RecordActions.tsx). One that was deleted, or not added yet, keeps its page,
 * which says so and offers to add it.
 */

import React, { useMemo } from "react";
import styles from "./records.module.css";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { trailCrumbs } from "rift-ds/behaviors/useTrail";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { BREAKPOINT_PHONE_PX, mediaBelow } from "rift-ds/tokens/breakpoints";
import { Pagination } from "rift-ds/components/Pagination/Pagination";
import { Badge } from "rift-ds/components/Badge/Badge";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { PaymentCard } from "rift-ds/components/PaymentCard/PaymentCard";
import { Meter } from "rift-ds/components/Meter/Meter";
import { Text } from "rift-ds/components/Text/Text";
import { Button } from "rift-ds/components/Button/Button";
import type { DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { Drawer } from "rift-ds/components/Drawer/Drawer";
import { DropdownMenu } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { SelectionCard } from "rift-ds/components/SelectionCard/SelectionCard";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Table, type TableColumn, type TableRow } from "rift-ds/components/Table/Table";
import { Timeline, type TimelineItem } from "rift-ds/components/Timeline/Timeline";
import { formatMoney } from "rift-ds/format";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { useOrderAction } from "@/components/templates/MerchantSales/useOrderAction";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { nextView } from "@/lib/demos/engine/table-change";
import { RIFT_RECORD_KINDS, findRiftRecord, ordersOf, riftRecordAt, riftRecordId, riftRecordName, riftRecordPath, riftRecordValues, type RiftRecordPage } from "@/lib/demos/rift-records";
import { ROLLUP_YEAR, axisDollars, customerRows, inRollupYear, productRows, storefrontRows } from "@/lib/demos/rollups";
import { termsMean, DIRECT_SALES_ID, catalogueRecord, editsOf, fieldText, listedRecords, receivingAccount, salesSources, sellsOn, slugOf, someOf, type FlatEdits } from "@/lib/demos/rift-catalogue";
import { KIND_WORDS } from "@/lib/demos/rift-record-actions";
import { LAST_SYNCED, LINKED_THROUGH } from "@/lib/demos/rift-accounts";
import { moneyBehind, onTheWay, spendingByCategory, spendingByMonth, spentThisMonth, type Movement, type OrderMoney } from "@/lib/demos/rift-money";
import { ORDER_ACTIONS, ORDER_ACTION_IDS, type OrderActionId } from "@/lib/order-actions";
import { useReaderRecord } from "rift-ds/chat";
import { DemoPageHeader, pageOf, useDemo, useRiftPlace } from "./RiftDemo";
import { OpenRecordContext, RecordLink as Link } from "./RecordLink";
import { RecordColumns, RecordTabs, Under, recordFacts, type RecordParts } from "./recordPanel";
import { editedRows } from "./StatBand";
import { CardBrand } from "./AccountMark";
import { Marked, markOf } from "./BusinessMark";
import { RecordActionButtons } from "./RecordActions";
import { StatusBadge } from "./StatusBadge";

type Size = "default" | "compact";
type Values = Record<string, unknown>;
/** Where a record is drawn: `narrow` in the panel, whose tables fold a column or two under another. */
type Host = { rows: readonly DataTableRow[]; density: Size; narrow: boolean; /** Draws every part in its own shape with nothing in it yet, while the page arrives (arrival.tsx). */ loading?: boolean };

/** How many of a customer's or a product's orders, and of the names they are split by, a record lists. */
const LATEST_ORDERS = 8;
const TOP_NAMES = 5;
/** How many of an account's payments a record lists, and how tall its spending chart stands. */
const MOVEMENTS_SHOWN = 12;
const SPENDING_HEIGHT = 220;

const num = (value: unknown) => Number(value) || 0;
const count = (value: unknown) => num(value).toLocaleString("en-US");
const money = (value: unknown) => formatMoney(num(value).toFixed(2), { currency: "USD", locale: "en-US" });
/* A total of many orders, in whole dollars as its table writes it. */
const dollars = (value: unknown) => formatMoney(num(value).toFixed(0), { currency: "USD", locale: "en-US", fractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const dateText = (date: unknown) => dateFormat.format(new Date(`${String(date)}T00:00:00Z`));

/** The kinds that are orders added up. */
type Summed = Exclude<RiftRecordPage, "orders" | "accounts">;

/** A link to a customer, a product, a storefront or an account, by its name. */
const nameLink = (page: Summed | "accounts", name: unknown) => (
  <Marked name={String(name)}>
    <Link href={riftRecordPath(page, riftRecordId(page, String(name)))}>{String(name)}</Link>
  </Marked>
);

function RecordTable({ caption, columns, rows, density, loading }: { loading?: boolean; caption: string; columns: TableColumn[]; rows: TableRow[]; density: Size }) {
  return <Table loading={loading} size={density} frameless rowLinks caption={caption} captionHidden columns={columns} rows={rows} />;
}

/* ---------------------------------------------------------------- an order */

function orderBanner(values: Values): RecordParts["banner"] {
  if (values.status === "Cancelled") return { variant: "neutral", title: "Cancelled.", description: values.payment === "Refunded" ? "The payment was refunded." : "No payment was taken back." };
  if (values.payment === "Failed") return { variant: "error", title: "Payment failed.", description: `${money(values.netRevenue)} was not collected.` };
  if (values.payment === "Overdue") return { variant: "warning", title: "Payment overdue.", description: `${money(values.netRevenue)} is still owed.` };
  if (values.status === "Delayed") return { variant: "warning", title: "Running late.", description: `It was promised for ${dateText(values.promisedOn)}.` };
  return null;
}

/** Where an open order stands with its courier, dated by the day it is due: waiting to be collected, on its way, or late. */
function courierStep(values: Values): TimelineItem {
  const due = dateText(values.promisedOn);
  const carrier = String(values.carrier);
  if (!values.shippedOn) return { title: "Waiting for courier", meta: `Due ${due}`, description: `${carrier}, ${String(values.service)}, collecting from ${String(values.warehouse)}`, icon: "hourglass_top" };
  if (values.status === "Delayed") return { title: "Running late", meta: `Was due ${due}`, description: `Still with ${carrier}`, icon: "schedule" };
  return { title: "On its way", meta: `Due ${due}`, description: `With ${carrier}`, icon: "distance" };
}

/** What has happened to an order, and what is due next. */
function orderHistory(values: Values, trail?: OrderMoney): TimelineItem[] {
  const { status } = values;
  const delivered = status === "Delivered" || status === "Returned";
  /* A date after the ledger's today is a forecast, so it is not given as the day something happened. */
  const on = (date: unknown) => (date && String(date) <= LEDGER_TODAY ? dateText(date) : undefined);
  const { received, refunded } = trail ?? {};
  const banked: TimelineItem[] = received
    ? [{ title: received.status === "On the way" ? "Payout on the way" : received.storefront ? "Paid out" : "Payment received", meta: received.status === "On the way" ? `Due ${dateText(received.date)}` : dateText(received.date), description: `${received.storefront ? `From ${received.storefront} into` : "Into"} ${received.account}`, icon: "account_balance" }]
    : [];
  /* A weekly payout can come after the delivery. */
  const late = Boolean(received && delivered && received.date > String(values.deliveredOn));
  return [
    { title: "Placed", meta: on(values.placedOn), icon: "shopping_cart" },
    ...(received && !received.storefront ? banked : []),
    ...(values.shippedOn ? [{ title: "Shipped", meta: on(values.shippedOn), description: `${String(values.carrier)}, ${String(values.service)}, from ${String(values.warehouse)}`, icon: "local_shipping" }] : []),
    ...(received?.storefront && !late ? banked : []),
    ...(delivered ? [{ title: "Delivered", meta: on(values.deliveredOn), description: num(values.daysLate) > 0 ? `${count(values.daysLate)} ${num(values.daysLate) === 1 ? "day" : "days"} late` : undefined, icon: "task_alt" }] : []),
    ...(received?.storefront && late ? banked : []),
    ...(status === "Returned" ? [{ title: "Returned", icon: "assignment_return" }] : []),
    ...(status === "Cancelled" ? [{ title: "Cancelled", icon: "cancel" }] : []),
    ...(refunded ? [{ title: "Refunded", meta: on(refunded.date), description: `Out of ${refunded.account}`, icon: "undo" }] : []),
    ...(delivered || status === "Cancelled" ? [] : [courierStep(values)]),
  ];
}

function orderRecord(host: Host, id: string): RecordParts | null {
  const { rows, density, narrow, loading } = host;
  const values = riftRecordValues(rows, "orders", id);
  if (!values) return null;
  const units = `${count(values.units)} × ${money(values.unitPrice)}`;
  const product = nameLink("products", values.product);
  return {
    title: id,
    description: `${String(values.customer)}, ${dateText(values.placedOn)}`,
    banner: orderBanner(values),
    sections: [
      {
        id: "details",
        title: "Details",
        tab: "Details",
        aside: true,
        boxed: true,
        body: recordFacts(density, [
          { term: "Customer", details: nameLink("customers", values.customer) },
          { term: "Status", details: <StatusBadge column="status" value={values.status} /> },
          { term: "Payment", details: <StatusBadge column="payment" value={values.payment} /> },
          { term: "Risk", details: <StatusBadge column="risk" value={values.risk} /> },
          { term: "Ships to", details: `${String(values.country)}, ${String(values.region)}` },
          { term: "Channel", details: String(values.channel) },
          ...(values.storefront ? [{ term: "Storefront", details: nameLink("storefronts", values.storefront) }] : []),
          { term: "Sales rep", details: String(values.salesRep) },
        ], loading, narrow ? "facts" : undefined),
      },
      {
        id: "items",
        title: "Items",
        tab: "Items",
        body: (
          <RecordTable
            loading={loading}
            density={density}
            caption={`Items in ${id}`}
            columns={[
              { key: "product", header: "Product", rowHeader: true },
              ...(narrow ? [] : [{ key: "units", header: "Units", align: "end" as const }, { key: "price", header: "Unit price", align: "end" as const }]),
              { key: "total", header: "Total", align: "end" },
            ]}
            rows={[{ id: String(values.sku), cells: { product: narrow ? <Under line={units}>{product}</Under> : product, units: count(values.units), price: money(values.unitPrice), total: money(values.grossRevenue) } }]}
          />
        ),
      },
      {
        id: "amounts",
        title: "Amounts",
        tab: "Items",
        body: recordFacts(density, [
          { term: "Items", details: money(values.grossRevenue) },
          ...(num(values.discountPct) > 0 ? [{ term: "Discount", details: `${count(values.discountPct)}%${values.promo ? `, ${String(values.promo)}` : ""}` }] : []),
          { term: "Net revenue", details: money(values.netRevenue) },
          { term: "Tax", details: money(values.tax) },
          { term: "Shipping cost", details: money(values.shippingCost) },
          { term: "Margin", details: `${money(values.margin)}, ${num(values.marginPct).toFixed(1)}%` },
          ...(num(values.refund) > 0 ? [{ term: "Refunded", details: money(values.refund) }] : []),
        ], loading, narrow ? "amounts" : undefined),
      },
      orderMoney(host, id, values),
      { id: "history", title: "History", tab: "History", aside: true, boxed: true, body: <Timeline loading={loading} size={narrow ? "compact" : density} items={orderHistory(values, moneyBehind(rows).order(id))} /> },
    ],
  };
}

/** The changes that would do something to an order as it stands. */
function OrderActions({ id, shown }: { id: string; /** How many stand as buttons, the rest in a More menu. */ shown: number }) {
  const density = useTemplateDensity();
  const { showChange } = useDemo();
  const { act, dialog } = useOrderAction(showChange);
  const offered = offeredFor(useOrderEdits().valuesOf(id));
  /* One order, so a catalogue label that says "orders" says "order". */
  const labelOf = (action: OrderActionId) => ORDER_ACTIONS[action].label.replace(/\borders$/, "order");
  const more = offered.slice(shown);
  return (
    <>
      {offered.slice(0, shown).map((action) => {
        const { icon, destructive } = ORDER_ACTIONS[action];
        const primary = action === "fulfil";
        return <Button /* reach: tool propose_order_action */ key={action} size={density} variant={primary ? "primary" : "secondary"} tone={primary ? "default" : destructive ? "destructive" : "neutral"} iconLeft={icon} label={labelOf(action)} onClick={() => act(action, [id])} />;
      })}
      {more.length > 0 ? (
        <DropdownMenu
          trigger={<IconButton icon="more_horiz" variant="secondary" tone="neutral" size={density} label="More actions" />}
          size={density}
          items={more.map((action) => ({ /* reach: tool propose_order_action */ label: labelOf(action), icon: ORDER_ACTIONS[action].icon, destructive: Boolean(ORDER_ACTIONS[action].destructive), onClick: () => act(action, [id]) }))}
        />
      ) : null}
      {dialog}
    </>
  );
}
const offeredFor = (values: Values | undefined) => (values ? ORDER_ACTION_IDS.filter((action) => ORDER_ACTIONS[action].skip(values) === null) : []);

/* ---------------------------------------------------------------- everything else */

/** Says a record is not in the business now, whether it was deleted or never added. */
const goneBanner = (page: Exclude<RiftRecordPage, "orders">, id: string, values: Values, edits: ReturnType<typeof editsOf>): RecordParts["banner"] =>
  values.listed ? null : { variant: "neutral", title: edits[id]?.listed === false ? (page === "accounts" ? "Disconnected." : "Deleted.") : "Not added yet.", description: `It is not in your ${KIND_WORDS[page].many} now.` };

/** Takes the reader to the Orders page, narrowed to a customer's or a product's orders of the last twelve months. */
function AllOrders({ page, name, total }: { page: Summed; name: string; total: number }) {
  const { openPage } = useDemo();
  const density = useTemplateDensity();
  const show = () =>
    openPage(pageOf("orders").path, (table) =>
      table.applyView(
        nextView(table.view, {
          search: "",
          filters: [
            { column: RIFT_RECORD_KINDS[page].column, operator: "is", value: name },
            { column: "placedOn", operator: "between", value: [...ROLLUP_YEAR] },
          ],
          sorts: null,
          visibleColumns: null,
          pinnedColumns: null,
          grouping: [],
          density: null,
        }),
      ),
    );
  return <Button /* reach: tool set_table */ size={density} variant="secondary" tone="neutral" label={total === 1 ? "Show it in Orders" : `Show all ${total.toLocaleString("en-US")} in Orders`} onClick={show} />;
}

/** The latest of a customer's or a product's orders, each a link, with the way to all of them. */
function latestOrders({ density, narrow, loading }: Host, orders: readonly DataTableRow[], page: Summed, name: string): RecordParts["sections"][number] {
  const other = page === "products" ? "customers" : "products";
  const latest = [...orders].sort((a, b) => String(b.values.placedOn).localeCompare(String(a.values.placedOn)) || b.id.localeCompare(a.id)).slice(0, LATEST_ORDERS);
  return {
    id: "orders",
    title: "Latest orders",
    tab: "Orders",
    body: (
      <Stack gap="400">
        <RecordTable
          loading={loading}
          density={density}
          caption={`Latest orders, ${name}`}
          columns={[
            { key: "order", header: "Order", rowHeader: true },
            ...(narrow ? [] : [{ key: "placed", header: "Placed", noWrap: true }, { key: "for", header: page === "products" ? "Customer" : "Product" }]),
            { key: "status", header: "Status" },
            { key: "total", header: "Net revenue", align: "end" },
          ]}
          rows={latest.map(({ id, values }) => {
            const link = <Link href={riftRecordPath("orders", id)}>{id}</Link>;
            return {
              id,
              cells: {
                order: narrow ? <Under line={dateText(values.placedOn)}>{link}</Under> : link,
                placed: dateText(values.placedOn),
                for: nameLink(other, values[RIFT_RECORD_KINDS[other].column]),
                status: <StatusBadge column="status" value={values.status} />,
                total: money(values.netRevenue),
              },
            };
          })}
        />
        <div>
          <AllOrders page={page} name={name} total={orders.length} />
        </div>
      </Stack>
    ),
  };
}

/** What a customer bought most of, or who bought most of a product, by net revenue. */
function topNames({ density, narrow, loading }: Host, orders: readonly DataTableRow[], page: "customers" | "products"): RecordParts["sections"][number] {
  const top = (page === "customers" ? customerRows : productRows)(orders).filter(({ values }) => num(values.orders) > 0).sort((a, b) => num(b.values.netRevenue) - num(a.values.netRevenue)).slice(0, TOP_NAMES);
  const title = page === "customers" ? "Top customers" : "Top products";
  return {
    id: "top",
    title,
    tab: page === "customers" ? "Customers" : "Products",
    body: (
      <RecordTable
        loading={loading}
        density={density}
        caption={title}
        columns={[
          { key: "name", header: page === "customers" ? "Customer" : "Product", rowHeader: true },
          ...(narrow ? [] : [{ key: "orders", header: "Orders", align: "end" as const }]),
          { key: "revenue", header: "Net revenue", align: "end" },
        ]}
        rows={top.map(({ id, values }) => {
          const link = nameLink(page, id);
          return { id, cells: { name: narrow ? <Under line={`${count(values.orders)} ${values.orders === 1 ? "order" : "orders"}`}>{link}</Under> : link, orders: count(values.orders), revenue: dollars(values.netRevenue) } };
        })}
      />
    ),
  };
}

const YEAR_TITLE = "Last 12 months";

function customerRecord(host: Host, id: string): RecordParts | null {
  const edits = editsOf(host.rows);
  const who = catalogueRecord(id, edits);
  const name = riftRecordName("customers", id, edits);
  if (!who || !name) return null;
  const orders = someOf(ordersOf(host.rows, "customers", id), (row) => inRollupYear(row.values));
  const totals = customerRows(orders).find((row) => row.id === name)?.values;
  const field = (key: string) => fieldText("customers", key, who[key]);
  return {
    title: name,
    description: [who.segment, who.region].filter(Boolean).join(", ") || "Customer",
    banner: goneBanner("customers", id, who, edits),
    sections: [
      {
        id: "details",
        title: "Details",
        tab: "Overview",
        aside: true,
        boxed: true,
        body: recordFacts(host.density, [
          { term: "Contact", details: field("contact") },
          { term: "Email", details: field("email") },
          { term: "Phone", details: field("phone") },
          { term: "Segment", details: field("segment") },
          { term: "Region", details: field("region") },
          { term: "Account owner", details: field("accountOwner") },
          { term: "Payment terms", details: who.terms ? `${field("terms")}. ${termsMean(who.terms)}` : field("terms") },
          { term: "Credit limit", details: field("creditLimit") },
        ], host.loading, host.narrow ? "facts" : undefined),
      },
      ...(orders.length && totals
        ? [
            {
              id: "year",
              title: YEAR_TITLE,
              tab: "Overview",
              aside: true,
              boxed: true,
              body: recordFacts(host.density, [
                { term: "Orders", details: count(totals.orders) },
                { term: "Net revenue", details: dollars(totals.netRevenue) },
                { term: "Margin", details: `${num(totals.marginPct).toFixed(1)}%` },
                { term: "Overdue", details: dollars(totals.overdue) },
                { term: "NPS", details: totals.nps === null ? "Not rated yet" : num(totals.nps).toFixed(1) },
                { term: "Last order", details: dateText(totals.lastOrder) },
              ], host.loading, host.narrow ? "facts" : undefined),
            },
            latestOrders(host, orders, "customers", name),
            topNames(host, orders, "products"),
          ]
        : []),
    ],
  };
}

function productRecord(host: Host, id: string): RecordParts | null {
  const edits = editsOf(host.rows);
  const what = catalogueRecord(id, edits);
  const name = riftRecordName("products", id);
  if (!what || !name) return null;
  const orders = someOf(ordersOf(host.rows, "products", id), (row) => inRollupYear(row.values));
  const totals = productRows(orders).find((row) => row.id === name)?.values;
  const places = sellsOn(what, edits);
  const [price, cost] = [num(what.price), num(what.cost)];
  const field = (key: string) => fieldText("products", key, what[key]);
  return {
    title: name,
    description: what.category == null ? "Product" : String(what.category),
    banner: goneBanner("products", id, what, edits),
    sections: [
      {
        id: "details",
        title: "Details",
        tab: "Overview",
        aside: true,
        boxed: true,
        body: (
          <Stack gap="400">
            {what.description == null ? null : <Text tier="paragraph-sm">{String(what.description)}</Text>}
            {recordFacts(host.density, [
              { term: "Price", details: field("price") },
              { term: "Cost", details: field("cost") },
              { term: "Made on each", details: what.price == null || what.cost == null ? "Needs a price and a cost" : `${money(price - cost)}, ${price ? Math.round(((price - cost) / price) * 100) : 0}%` },
              { term: "Category", details: field("category") },
              { term: "Sells on", details: places.length ? <Stack as="span" direction="row" wrap gap="300">{places.map((place) => <React.Fragment key={place}>{nameLink("storefronts", place)}</React.Fragment>)}</Stack> : "No storefront" },
            ], host.loading, host.narrow ? "facts" : undefined)}
          </Stack>
        ),
      },
      ...(orders.length && totals
        ? [
            {
              id: "year",
              title: YEAR_TITLE,
              tab: "Overview",
              aside: true,
              boxed: true,
              body: recordFacts(host.density, [
                { term: "Orders", details: count(totals.orders) },
                { term: "Units", details: count(totals.units) },
                { term: "Net revenue", details: dollars(totals.netRevenue) },
                { term: "Margin", details: `${num(totals.marginPct).toFixed(1)}%` },
                { term: host.narrow ? "Avg discount" : "Average discount", details: `${num(totals.discountPct).toFixed(1)}%` },
                { term: "Return rate", details: `${num(totals.returnPct).toFixed(1)}%` },
              ], host.loading, host.narrow ? "facts" : undefined),
            },
            topNames(host, orders, "customers"),
            latestOrders(host, orders, "products", name),
          ]
        : []),
    ],
  };
}

function storefrontRecord(host: Host, id: string): RecordParts | null {
  const edits = editsOf(host.rows);
  const place = catalogueRecord(id, edits);
  const name = riftRecordName("storefronts", id);
  if (!place || !name) return null;
  const orders = someOf(ordersOf(host.rows, "storefronts", id), (row) => inRollupYear(row.values));
  const totals = storefrontRows(orders).find((row) => row.id === name)?.values;
  const payouts = moneyBehind(host.rows).movements.filter((one) => one.storefront === name);
  const field = (key: string) => fieldText("storefronts", key, place[key]);
  return {
    title: name,
    description: String(place.kind),
    banner: goneBanner("storefronts", id, place, edits) ?? (place.status === "Paused" ? { variant: "warning", title: "Paused.", description: "It takes no new orders until it is open again." } : null),
    sections: [
      {
        id: "details",
        title: "Details",
        tab: "Overview",
        aside: true,
        boxed: true,
        body: recordFacts(host.density, [
          { term: "Status", details: field("status") },
          { term: "Kind", details: field("kind") },
          { term: "Fee", details: field("fee") },
          { term: "Payouts", details: field("payout") },
          { term: "Paid into", details: nameLink("accounts", place.into) },
          { term: "Products", details: count(listedRecords("products", edits).filter(({ values }) => sellsOn(values, edits).includes(name)).length) },
        ], host.loading, host.narrow ? "facts" : undefined),
      },
      ...(orders.length && totals
        ? [
            {
              id: "year",
              title: YEAR_TITLE,
              tab: "Overview",
              aside: true,
              boxed: true,
              body: recordFacts(host.density, [
                { term: "Orders", details: count(totals.orders) },
                { term: "Net revenue", details: dollars(totals.netRevenue) },
                { term: "Average order", details: dollars(totals.averageOrder) },
                { term: "Fees", details: dollars(totals.fees) },
              ], host.loading, host.narrow ? "facts" : undefined),
            },
            { id: "payouts", title: "Payouts", tab: "Payouts", body: <Movements key={name} payouts caption={`What ${name} paid out`} movements={payouts} density={host.density} narrow={host.narrow} loading={host.loading} /> },
            topNames(host, orders, "products"),
            latestOrders(host, orders, "storefronts", name),
          ]
        : []),
    ],
  };
}

/** A link that takes the reader to the Orders page with only these orders in it. */
function TheseOrders({ ids, label }: { ids: readonly string[]; label: string }) {
  const { openPage } = useDemo();
  const { path } = pageOf("orders");
  return (
    <NextLink /* reach: control record.panel */
      href={path}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openPage(path, (table) => table.applyView(nextView(table.view, { search: "", filters: [{ column: "orderId", operator: "isAnyOf", value: [...ids] }], sorts: null, visibleColumns: null, pinnedColumns: null, grouping: [], density: null })));
      }}
    >
      {label}
    </NextLink>
  );
}
const ordersIn = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "order" : "orders"}`;

const PHONE = mediaBelow(BREAKPOINT_PHONE_PX);
const watchPhone = (onChange: () => void) => {
  const media = window.matchMedia(PHONE);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
const usePhone = () => React.useSyncExternalStore(watchPhone, () => window.matchMedia(PHONE).matches, () => false);

/** What moved through an account, every row the same plain line in or out; or what a storefront paid out, each payout with its orders. Newest first with what is on its way above it, a few at a time. */
function Movements({ caption, movements, density, narrow: inPanel, loading, payouts = false }: Pick<Host, "density" | "narrow" | "loading"> & { caption: string; movements: readonly Movement[]; /** A storefront's own payouts: each names its date, not the storefront. */ payouts?: boolean }) {
  const phone = usePhone();
  /* A phone's page has the panel's width, so it folds the same way. */
  const narrow = inPanel || phone;
  const [turned, setTurned] = React.useState(1);
  const pages = Math.max(1, Math.ceil(movements.length / MOVEMENTS_SHOWN));
  const page = Math.min(turned, pages);
  useAppControl(pages > 1 ? { id: "record.activity-page", label: `${caption}: page`, does: "Shows a page of the open record's payments.", values: { kind: "number", min: 1, max: pages }, value: String(page), set: (next) => setTurned(Number(next)) } : null);
  /* Money in is green and money out red; the sign says it too. */
  const signed = (amount: number) => (
    <Text as="span" tier={phone || density === "compact" ? "paragraph-sm" : "paragraph"} numeric tone={amount > 0 ? "positive" : amount < 0 ? "error" : "default"}>
      {`${amount > 0 ? "+" : ""}${money(amount)}`}
    </Text>
  );
  const due = (one: Movement) => (one.status === "On the way" ? <Badge variant="info" label={`Due ${dateText(one.date)}`} /> : dateText(one.date));
  const orders = (one: Movement) => (one.orders ? <TheseOrders ids={one.orders} label={ordersIn(one.orders.length)} /> : null);
  return (
    <Stack gap="400">
      <RecordTable
        loading={loading}
        /* density: compact on a phone, so the amount stays in view beside the name */
        density={phone ? "compact" : density}
        caption={caption}
        columns={[
          { key: "name", header: payouts ? "Payout" : "From or to", rowHeader: true, noWrap: payouts },
          ...(narrow ? [] : payouts ? [{ key: "sales", header: "Sales", align: "end" as const }, { key: "taken", header: "Fees and refunds", align: "end" as const }] : [{ key: "date", header: "Date", noWrap: true }, { key: "category", header: "Category", noWrap: true }]),
          ...(payouts ? [{ key: "orders", header: "Orders", noWrap: true }] : []),
          { key: "amount", header: payouts ? "Paid out" : "Amount", align: "end" },
        ]}
        rows={movements.slice((page - 1) * MOVEMENTS_SHOWN, page * MOVEMENTS_SHOWN).map((one) => ({
          id: one.id,
          cells: {
            name: payouts ? due(one) : narrow ? <div className={styles.party}><Under line={one.status === "On the way" ? `${one.category}, due ${dateText(one.date)}` : `${one.category}, ${dateText(one.date)}`}>{one.name}</Under></div> : one.name,
            date: due(one),
            category: one.category,
            sales: money(one.sales),
            taken: money(-(num(one.fees) + num(one.refunds))),
            orders: orders(one),
            amount: signed(one.amount),
          },
        }))}
      />
      {loading ? null : (
        /* The foot every table here ends with (DataTable's): the count, and the pager where there is more than a page. */
        <Stack direction="row" justify="between" align="center" gap="200" wrap>
          <Text as="span" tier="paragraph-sm" tone="neutral" numeric>
            {movements.length === 1 ? "1 result" : `${movements.length.toLocaleString("en-US")} results`}
          </Text>
          {/* density: "Page X of Y" where the numbers have no room */}
          {pages > 1 ? <Pagination /* reach: control record.activity-page */ aria-label={`${caption}, pages`} page={page} pageCount={pages} onPageChange={setTurned} size={narrow ? "compact" : density} /> : null}
        </Stack>
      )}
    </Stack>
  );
}

/** Where an order's money is, a line a step: taken by its storefront, its fee, the account it reached and when, and anything given back. */
function orderMoney({ rows, density, narrow, loading }: Host, id: string, values: Values): RecordParts["sections"][number] {
  const trail = moneyBehind(rows).order(id);
  const net = num(values.netRevenue);
  const place = values.storefront ? String(values.storefront) : null;
  const when = ({ status, date }: Movement) => (status === "On the way" ? `On the way, due ${dateText(date)}` : dateText(date));
  const goesInto = receivingAccount(catalogueRecord(place ? slugOf(place) : DIRECT_SALES_ID, editsOf(rows))?.into, editsOf(rows));
  const waiting =
    values.payment === "Paid"
      ? `Paid by the customer. ${place} collects it when the order ships, then pays it into ${goesInto}.`
      : values.payment === "Refunded"
        ? `Cancelled before it shipped, so ${place ?? "the business"} gave the customer all of it back and nothing was paid out.`
        : `Nothing has come in yet: the payment is ${String(values.payment).toLowerCase()}. Once paid, it goes into ${goesInto}.`;
  return {
    id: "money",
    title: "Money",
    tab: "Money",
    aside: true,
    boxed: true,
    body: trail?.received
      ? recordFacts(density, [
          { term: place ? "Sold on" : "Paid by", details: place ? nameLink("storefronts", place) : nameLink("customers", values.customer) },
          { term: "Paid", details: money(net) },
          ...(place ? [{ term: "Storefront fee", details: money(-trail.fee) }, { term: "Left after the fee", details: money(net - trail.fee) }] : []),
          { term: "Paid into", details: nameLink("accounts", trail.received.account) },
          { term: place ? "Payout" : "Received", details: when(trail.received) },
          ...(trail.refunded ? [{ term: "Refunded", details: `${money(-net)}, ${place ? `from the ${dateText(trail.refunded.date)} payout` : dateText(trail.refunded.date)}` }] : []),
        ], loading, narrow ? "facts" : undefined)
      : <Text tier="paragraph-sm" tone="neutral">{waiting}</Text>,
  };
}

/** Which sales go into an account, and the way to send more of them here. */
function SalesPaidIn({ account, edits, density }: { account: string; edits: FlatEdits; density: Host["density"] }) {
  const { showChange } = useDemo();
  const { act, dialog } = useOrderAction(showChange);
  const [picked, setPicked] = React.useState<string[] | null>(null);
  const sources = salesSources(edits);
  const isHere = ({ values }: (typeof sources)[number]) => receivingAccount(values.into, edits) === account;
  const here = sources.filter(isHere);
  const others = sources.filter((source) => !isHere(source));
  const nameOf = ({ values }: (typeof sources)[number]) => String(values.name);
  return (
    <Stack gap="300" align="start">
      {here.length ? (
        <Text as="div" tier="paragraph-sm">
          <Stack direction="row" wrap gap="300">
            {here.map((source) => (
              <React.Fragment key={source.id}>{source.id === DIRECT_SALES_ID ? <Marked name={nameOf(source)} /> : nameLink("storefronts", nameOf(source))}</React.Fragment>
            ))}
          </Stack>
        </Text>
      ) : (
        <Text tier="paragraph-sm" tone="neutral">No sales go into this account.</Text>
      )}
      {others.length ? <Button /* reach: action route-sales */ size={density} variant="secondary" tone="neutral" label="Send sales here" onClick={() => setPicked([])} /> : null}
      <Dialog
        open={picked !== null}
        onOpenChange={(open) => !open && setPicked(null)}
        title={`Send sales to ${account}`}
        description="It starts with the next payout. Money already paid stays where it is."
        footer={
          <>
            <Button size={density} variant="secondary" tone="neutral" label="Cancel" onClick={() => setPicked(null)} />
            <Button /* reach: action route-sales */
              size={density}
              variant="primary"
              label="Send here"
              disabled={!picked?.length}
              onClick={() => {
                act("route-sales", picked!, { into: account });
                setPicked(null);
              }}
            />
          </>
        }
      >
        <SelectionCard /* reach: action route-sales */
          /* density: a card's rows take its own spacing, as in the connect dialog */
          mode="checkbox"
          aria-label={`Sales to send to ${account}`}
          value={picked ?? []}
          onValueChange={(next) => setPicked([...next])}
          options={others.map((source) => ({ value: source.id, label: nameOf(source), description: `Now into ${receivingAccount(source.values.into, edits)}`, icon: markOf(nameOf(source), "row") }))}
        />
      </Dialog>
      {dialog}
    </Stack>
  );
}

function accountRecord(host: Host, id: string): RecordParts | null {
  const edits = editsOf(host.rows);
  const account = catalogueRecord(id, edits);
  const name = riftRecordName("accounts", id);
  if (!account || !name) return null;
  const { density, narrow, loading } = host;
  const credit = account.type === "Credit card";
  const spent = spentThisMonth(host.rows, name);
  const balance = moneyBehind(host.rows).balance(name);
  const coming = onTheWay(host.rows, name);
  const limit = num(account.spendLimit);
  const used = limit ? spent / limit : 0;
  const field = (key: string) => fieldText("accounts", key, account[key]);
  const months = spendingByMonth(host.rows, name);
  const gone = goneBanner("accounts", id, account, edits);
  return {
    title: name,
    description: credit ? `${String(account.institution)} credit card` : `${String(account.institution)}, ends in ${String(account.last4)}`,
    banner: gone ?? (used >= 1 ? { variant: "error", title: "Over its budget.", description: `${dollars(spent)} has left it this month, against ${dollars(limit)}.` } : used >= 0.8 ? { variant: "warning", title: "Close to its budget.", description: `${dollars(limit - spent)} is left to spend this month.` } : null),
    sections: [
      /* A card is shown as the card itself, with only what the record holds: no expiry or full number is kept. */
      ...(credit
        ? [{
            id: "card",
            tab: "Overview",
            aside: true,
            body: (
              <PaymentCard /* density: a card keeps its own proportions and fills its column at either */
                brand={<CardBrand institution={String(account.institution)} />}
                holderName={field("owner")}
                last4={String(account.last4)}
                cardLabel={({ holderName, last4 }) => `${name} ending in ${last4}, ${holderName}`}
              />
            ),
          }]
        : []),
      {
        id: "summary",
        title: "Summary",
        tab: "Overview",
        aside: true,
        boxed: true,
        body: recordFacts(density, [
          { term: credit ? "Owed" : "Balance", details: money(balance) },
          ...(coming ? [{ term: "On the way", details: money(coming) }] : []),
          ...(credit ? [{ term: "Credit left", details: money(num(account.credit) - balance) }] : []),
          { term: "Type", details: String(account.type) },
          { term: "Used for", details: field("use") },
          { term: "Looked after by", details: field("owner") },
          { term: "Alerts", details: field("alerts") },
          { term: "Linked by", details: LINKED_THROUGH },
          { term: "Last synced", details: `${dateText(LEDGER_TODAY)}, ${LAST_SYNCED}` },
        ], loading, narrow ? "facts" : undefined),
      },
      {
        id: "limit",
        title: "Monthly budget",
        tab: "Overview",
        aside: true,
        boxed: true,
        body: (
          <Stack gap="200">
            <Meter size={density} variant={used >= 1 ? "error" : used >= 0.8 ? "warning" : "info"} aria-label={`Spent of ${name}'s monthly budget`} value={Math.min(spent, limit)} max={Math.max(limit, 1)} locale="en-US" />
            <Text tier="paragraph-sm" tone="neutral">{`${dollars(spent)} of ${dollars(limit)} this month`}</Text>
          </Stack>
        ),
      },
      ...(gone || credit ? [] : [{ id: "sales", title: "Sales paid in", tab: "Overview", aside: true, boxed: true, body: <SalesPaidIn account={name} edits={edits} density={density} /> }]),
      ...(gone
        ? []
        : [
            ...(months.length ? [{ id: "months", title: "Spending by month", tab: "Spending", body: <BarChart loading={loading} bare data={months} xKey="label" yKey="amount" dataLabel="Spent" drawingLabel={`What left ${name} in each of the last 12 months`} height={SPENDING_HEIGHT} yAxisFormatter={axisDollars} valueFormatter={dollars} locale="en-US" /> },
            { id: "categories", title: "What it went on", tab: "Spending", aside: true, boxed: true, body: recordFacts(density, spendingByCategory(host.rows, name).map(({ category, amount }) => ({ term: category, details: dollars(amount) })), loading, narrow ? "amounts" : undefined) }] : []),
            { id: "activity", title: "Activity", tab: "Activity", body: <Movements key={name} caption={`What moved through ${name}`} movements={moneyBehind(host.rows).of(name)} density={density} narrow={narrow} loading={loading} /> },
          ]),
    ],
  };
}

const RECORDS: Record<RiftRecordPage, (host: Host, id: string) => RecordParts | null> = { orders: orderRecord, customers: customerRecord, products: productRecord, storefronts: storefrontRecord, accounts: accountRecord };

/** A record's parts as the page's edits leave it; null with none to draw, so a closed panel never builds the ledger. */
function useRecordParts(record: { page: RiftRecordPage; id: string } | null, narrow: boolean, loading = false): RecordParts | null {
  const density = useTemplateDensity();
  const { edits } = useOrderEdits();
  const open = record !== null;
  const rows = useMemo(() => (open ? editedRows(edits) : []), [open, edits]);
  return useMemo(() => (record ? RECORDS[record.page]({ rows, density, narrow, loading }, record.id) : null), [record, rows, density, narrow, loading]);
}

/* ---------------------------------------------------------------- the page and the panel */

/** A record's own page. The route has checked that the ledger holds it. */
export function RiftRecordPage({ page, id }: { page: RiftRecordPage; id: string }) {
  const density = useTemplateDensity();
  const record = useMemo(() => ({ page, id }), [page, id]);
  const parts = useRecordParts(record, false);
  const held = useRecordParts(record, false, true) ?? undefined;
  if (!parts) return null;
  return (
    <>
      <DemoPageHeader media={markOf(parts.title, "title")} title={parts.title} description={parts.description} actions={page === "orders" ? <OrderActions key={id} id={id} shown={3} /> : <RecordActionButtons key={id} kind={page} id={id} />} />
      <RecordColumns parts={parts} held={held} size={density} empty={page === "accounts" ? "Nothing has moved through this account." : `No orders for this ${RIFT_RECORD_KINDS[page].noun} in the last 12 months.`} />
    </>
  );
}

/**
 * The record a link opened, beside the page: the same parts its own page draws,
 * under the actions an order's page offers, with a button in the panel's header
 * that goes on to that page. It stays on the record it showed while it closes.
 */
export function RiftRecordPanel() {
  const { beside, setBeside, besideTrail, carryWay, openRecord } = useDemo();
  /* Read again when an order changes, so the footer goes with the last action it could offer. */
  const { valuesOf, edits } = useOrderEdits();
  const density = useTemplateDensity();
  /* A link pressed inside the panel adds to its trail, where one on the page starts it afresh. */
  const pathname = usePathname();
  const openWithin = React.useCallback((href: string) => (href === pathname ? (setBeside(null), true) : openRecord(href, "into")), [openRecord, pathname, setBeside]);
  /* The trail opens on the page behind the panel, as the app bar's does, so its first level is always there: pressing it closes the panel. On a record's own page that page is the first level. */
  const place = useRiftPlace();
  const trail = useMemo(() => {
    const steps = trailCrumbs(besideTrail, { label: (step) => riftRecordName(step.page, step.id, edits) ?? step.id, href: (step) => riftRecordPath(step.page, step.id) });
    return [{ label: place.trail.at(-1)!.label, href: pathname, icon: place.page.icon }, ...steps];
  }, [besideTrail, place, pathname, edits]);
  const [shown, setShown] = React.useState(beside);
  const [tab, setTab] = React.useState<string | null>(null);
  if (beside && beside !== shown) setShown(beside);
  const record = beside ?? shown;
  const parts = useRecordParts(record, true);
  const key = record ? `${record.page}/${record.id}` : "none";
  /* The open record, in the panel or on its own page, is what the reader points at until they point at something else: the note over the composer names it. */
  const looking = beside ?? riftRecordAt(pathname);
  useReaderRecord(looking ? { id: looking.id, label: riftRecordName(looking.page, looking.id, edits) ?? looking.id, kind: RIFT_RECORD_KINDS[looking.page].noun } : null);
  /* Registered, so Rift AI and an agent open any record the reader can, as a link does. */
  useAppControl({
    id: "record.panel",
    label: "Record panel",
    does: "Opens one record beside the page the reader is on, with its details: an order by its id (ORD-1003768), with its actions, or a customer, a product, a storefront or a bank account by its exact name (Task chair, eBay, Brex Card), with its details, totals and latest orders or payments. Use it when asked to open or show one. none closes it.",
    values: { kind: "text", maxLength: 60 },
    value: beside ? (riftRecordName(beside.page, beside.id, edits) ?? beside.id) : "none",
    set: (next) => {
      if (next.trim().toLowerCase() === "none") return setBeside(null);
      const found = findRiftRecord(next, edits);
      if (!found) return `there is no order, customer, product, storefront or account called ${next}.`;
      setBeside(found);
    },
    valueLabel: (name) => (name === "none" ? "Closed" : name),
  });
  const actions = record?.page !== "orders" || offeredFor(valuesOf(record.id)).length > 0;
  return (
    <OpenRecordContext.Provider value={openWithin}>
      <Drawer
        open={Boolean(beside && parts)}
        onOpenChange={(open) => !open && setBeside(null)}
        layout="docked"
        breadcrumb={trail}
        breadcrumbLabel="Records opened in this panel"
        linkComponent={Link}
        title={parts?.title ?? ""}
        /* A storefront and an account wear their logo here as their page's title does. */
        media={parts && markOf(parts.title, "title")}
        description={parts?.description}
        closeLabel="Close panel"
        actions={
          record ? (
            <IconButton /* reach: tool open_page */ /* density: compact by design, beside the panel's compact close */ size="compact" variant="tertiary" tone="neutral" icon="open_in_full" label={`Open ${RIFT_RECORD_KINDS[record.page].noun} page`} href={riftRecordPath(record.page, record.id)} linkComponent={NextLink} onClick={(event: React.MouseEvent) => (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ? undefined : carryWay())} />
          ) : undefined
        }
        footer={record && actions ? (record.page === "orders" ? <OrderActions key={key} id={record.id} shown={2} /> : <RecordActionButtons key={key} kind={record.page} id={record.id} />) : undefined}
      >
        {parts ? <RecordTabs key={key} parts={parts} size={density} tab={tab} onTabChange={setTab} /> : null}
      </Drawer>
    </OpenRecordContext.Provider>
  );
}
