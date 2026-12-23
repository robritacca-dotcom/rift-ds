"use client";

/**
 * The Rift demo's records: an order, a customer or a product, opened beside the
 * page from any link to one and drawn again on its own page, from one
 * definition (recordPanel.tsx owns the panel's trail and the two layouts). The
 * ledger holds orders only, so a customer or a product is its orders of the
 * last twelve months, the span its table covers, added up by the same functions
 * (lib/demos/rift-records.ts); every figure follows the page's edits.
 *
 * Only an order can be changed here, by the three order actions, since those
 * are the demo's: a customer's and a product's figures move with their orders.
 */

import React, { useMemo } from "react";
import NextLink from "next/link";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { trailCrumbs } from "rift-ds/behaviors/useTrail";
import { Button } from "rift-ds/components/Button/Button";
import type { DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { Drawer } from "rift-ds/components/Drawer/Drawer";
import { DropdownMenu } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Table, type TableColumn, type TableRow } from "rift-ds/components/Table/Table";
import { Timeline, type TimelineItem } from "rift-ds/components/Timeline/Timeline";
import { formatMoney } from "rift-ds/format";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { useOrderAction } from "@/components/templates/MerchantSales/useOrderAction";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { nextView } from "@/lib/demos/engine/table-change";
import { RIFT_RECORD_KINDS, findRiftRecord, ordersOf, riftRecordId, riftRecordName, riftRecordPath, riftRecordValues, type RiftRecordPage } from "@/lib/demos/rift-records";
import { ROLLUP_YEAR, customerRows, inRollupYear, productRows } from "@/lib/demos/rollups";
import { ORDER_ACTIONS, ORDER_ACTION_IDS, type OrderActionId } from "@/lib/order-actions";
import { useReaderRecord } from "rift-ds/chat";
import { DemoPageHeader, pageOf, useDemo } from "./RiftDemo";
import { OpenRecordContext, RecordLink as Link } from "./RecordLink";
import { RecordColumns, RecordTabs, Under, recordFacts, type RecordParts } from "./recordPanel";
import { editedRows } from "./StatBand";
import { StatusBadge } from "./StatusBadge";

type Size = "default" | "compact";
type Values = Record<string, unknown>;
/** Where a record is drawn: `narrow` in the panel, whose tables fold a column or two under another. */
type Host = { rows: readonly DataTableRow[]; density: Size; narrow: boolean; /** Draws every part in its own shape with nothing in it yet, while the page arrives (arrival.tsx). */ loading?: boolean };

/** How many of a customer's or a product's orders, and of the names they are split by, a record lists. */
const LATEST_ORDERS = 8;
const TOP_NAMES = 5;

const num = (value: unknown) => Number(value) || 0;
const count = (value: unknown) => num(value).toLocaleString("en-US");
const money = (value: unknown) => formatMoney(num(value).toFixed(2), { currency: "USD", locale: "en-US" });
/* A total of many orders, in whole dollars as its table writes it. */
const dollars = (value: unknown) => formatMoney(num(value).toFixed(0), { currency: "USD", locale: "en-US", fractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const dateText = (date: unknown) => dateFormat.format(new Date(`${String(date)}T00:00:00Z`));

/** A link to a customer or a product, by the name an order carries. */
const nameLink = (page: "customers" | "products", name: unknown) => <Link href={riftRecordPath(page, riftRecordId(page, String(name)))}>{String(name)}</Link>;

/** An id or a date in a table: read whole, never broken at its hyphen or space. */
const OneLine = ({ children }: { children: React.ReactNode }) => <span style={{ whiteSpace: "nowrap" }}>{children}</span>;

function RecordTable({ caption, columns, rows, density, loading }: { loading?: boolean; caption: string; columns: TableColumn[]; rows: TableRow[]; density: Size }) {
  return <Table loading={loading} size={density} frameless caption={caption} captionHidden columns={columns} rows={rows} />;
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
function orderHistory(values: Values): TimelineItem[] {
  const { status } = values;
  const delivered = status === "Delivered" || status === "Returned";
  /* A date after the ledger's today is a forecast, so it is not given as the day something happened. */
  const on = (date: unknown) => (date && String(date) <= LEDGER_TODAY ? dateText(date) : undefined);
  return [
    { title: "Placed", meta: on(values.placedOn), icon: "shopping_cart" },
    ...(values.shippedOn ? [{ title: "Shipped", meta: on(values.shippedOn), description: `${String(values.carrier)}, ${String(values.service)}, from ${String(values.warehouse)}`, icon: "local_shipping" }] : []),
    ...(delivered ? [{ title: "Delivered", meta: on(values.deliveredOn), description: num(values.daysLate) > 0 ? `${count(values.daysLate)} ${num(values.daysLate) === 1 ? "day" : "days"} late` : undefined, icon: "task_alt" }] : []),
    ...(status === "Returned" ? [{ title: "Returned", icon: "assignment_return" }] : []),
    ...(status === "Cancelled" ? [{ title: "Cancelled", icon: "cancel" }] : []),
    ...(delivered || status === "Cancelled" ? [] : [courierStep(values)]),
  ];
}

function orderRecord({ rows, density, narrow, loading }: Host, id: string): RecordParts | null {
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
          ...(values.storefront ? [{ term: "Storefront", details: String(values.storefront) }] : []),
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
      { id: "history", title: "History", tab: "History", aside: true, boxed: true, body: <Timeline loading={loading} size={narrow ? "compact" : density} items={orderHistory(values)} /> },
    ],
  };
}

/** The changes that would do something to an order as it stands. */
function OrderActions({ id, shown }: { id: string; /** How many stand as buttons, the rest in a More menu. */ shown: number }) {
  const density = useTemplateDensity();
  const { act, dialog } = useOrderAction();
  const offered = offeredFor(useOrderEdits().valuesOf(id));
  /* One order, so a catalogue label that says "orders" says "order". */
  const labelOf = (action: OrderActionId) => ORDER_ACTIONS[action].label.replace(/\borders$/, "order");
  const more = offered.slice(shown);
  return (
    <>
      {offered.slice(0, shown).map((action) => {
        const { icon, destructive } = ORDER_ACTIONS[action];
        const primary = action === "fulfil";
        return <Button key={action} size={density} variant={primary ? "primary" : "secondary"} tone={primary ? "default" : destructive ? "destructive" : "neutral"} iconLeft={icon} label={labelOf(action)} onClick={() => act(action, [id])} />;
      })}
      {more.length > 0 ? (
        <DropdownMenu
          trigger={<IconButton icon="more_horiz" variant="secondary" tone="neutral" size={density} label="More actions" />}
          size={density}
          items={more.map((action) => ({ label: labelOf(action), icon: ORDER_ACTIONS[action].icon, destructive: Boolean(ORDER_ACTIONS[action].destructive), onClick: () => act(action, [id]) }))}
        />
      ) : null}
      {dialog}
    </>
  );
}
const offeredFor = (values: Values | undefined) => (values ? ORDER_ACTION_IDS.filter((action) => ORDER_ACTIONS[action].skip(values) === null) : []);

/* ---------------------------------------------------------------- a customer or a product */

/** Takes the reader to the Orders page, narrowed to a customer's or a product's orders of the last twelve months. */
function AllOrders({ page, name, total }: { page: "customers" | "products"; name: string; total: number }) {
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
  return <Button size={density} variant="secondary" tone="neutral" label={total === 1 ? "Show it in Orders" : `Show all ${total.toLocaleString("en-US")} in Orders`} onClick={show} />;
}

/** The latest of a customer's or a product's orders, each a link, with the way to all of them. */
function latestOrders({ density, narrow, loading }: Host, orders: readonly DataTableRow[], page: "customers" | "products", name: string): RecordParts["sections"][number] {
  const other = page === "customers" ? "products" : "customers";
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
            ...(narrow ? [] : [{ key: "placed", header: "Placed" }, { key: "for", header: page === "customers" ? "Product" : "Customer" }]),
            { key: "status", header: "Status" },
            { key: "total", header: "Net revenue", align: "end" },
          ]}
          rows={latest.map(({ id, values }) => {
            const link = <Link href={riftRecordPath("orders", id)}>{id}</Link>;
            return {
              id,
              cells: {
                order: narrow ? <Under line={dateText(values.placedOn)}>{link}</Under> : <OneLine>{link}</OneLine>,
                placed: <OneLine>{dateText(values.placedOn)}</OneLine>,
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
  const top = (page === "customers" ? customerRows : productRows)(orders).sort((a, b) => num(b.values.netRevenue) - num(a.values.netRevenue)).slice(0, TOP_NAMES);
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
  const name = riftRecordName("customers", id);
  if (!name) return null;
  const all = ordersOf(host.rows, "customers", id);
  const orders = all.filter((row) => inRollupYear(row.values));
  /* A customer with no order in the twelve months keeps who it is, from an older one. */
  const totals = customerRows(orders)[0]?.values;
  const who = totals ?? all[0].values;
  return {
    title: name,
    description: `${String(who.segment)}, ${String(who.region)}`,
    sections: [
      {
        id: "year",
        title: YEAR_TITLE,
        tab: "Overview",
        aside: true,
        boxed: true,
        body: recordFacts(host.density, [
          { term: "Account owner", details: String(who.accountOwner) },
          { term: "Orders", details: count(totals?.orders) },
          ...(totals
            ? [
                { term: "Net revenue", details: dollars(totals.netRevenue) },
                { term: "Margin", details: `${num(totals.marginPct).toFixed(1)}%` },
                { term: "Overdue", details: dollars(totals.overdue) },
                { term: "NPS", details: totals.nps === null ? "Not rated yet" : num(totals.nps).toFixed(1) },
                { term: "Last order", details: dateText(totals.lastOrder) },
              ]
            : []),
        ], host.loading, host.narrow ? "facts" : undefined),
      },
      ...(orders.length ? [latestOrders(host, orders, "customers", name), topNames(host, orders, "products")] : []),
    ],
  };
}

function productRecord(host: Host, id: string): RecordParts | null {
  const name = riftRecordName("products", id);
  if (!name) return null;
  const all = ordersOf(host.rows, "products", id);
  const orders = all.filter((row) => inRollupYear(row.values));
  const totals = productRows(orders)[0]?.values;
  return {
    title: name,
    description: String(all[0].values.category),
    sections: [
      {
        id: "year",
        title: YEAR_TITLE,
        tab: "Overview",
        aside: true,
        boxed: true,
        body: recordFacts(host.density, [
          { term: "Orders", details: count(totals?.orders) },
          ...(totals
            ? [
                { term: "Units", details: count(totals.units) },
                { term: "Net revenue", details: dollars(totals.netRevenue) },
                { term: "Margin", details: `${num(totals.marginPct).toFixed(1)}%` },
                { term: host.narrow ? "Avg discount" : "Average discount", details: `${num(totals.discountPct).toFixed(1)}%` },
                { term: "Return rate", details: `${num(totals.returnPct).toFixed(1)}%` },
              ]
            : []),
        ], host.loading, host.narrow ? "facts" : undefined),
      },
      ...(orders.length ? [topNames(host, orders, "customers"), latestOrders(host, orders, "products", name)] : []),
    ],
  };
}

const RECORDS: Record<RiftRecordPage, (host: Host, id: string) => RecordParts | null> = { orders: orderRecord, customers: customerRecord, products: productRecord };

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
      <DemoPageHeader title={parts.title} description={parts.description} actions={page === "orders" ? <OrderActions key={id} id={id} shown={3} /> : undefined} />
      <RecordColumns parts={parts} held={held} size={density} empty={`No orders for this ${RIFT_RECORD_KINDS[page].noun} in the last 12 months.`} />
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
  const { valuesOf } = useOrderEdits();
  const density = useTemplateDensity();
  /* A link pressed inside the panel adds to its trail, where one on the page starts it afresh. */
  const openWithin = React.useCallback((href: string) => openRecord(href, "into"), [openRecord]);
  const trail = useMemo(() => trailCrumbs(besideTrail, { label: (step) => riftRecordName(step.page, step.id) ?? step.id, href: (step) => riftRecordPath(step.page, step.id) }), [besideTrail]);
  const [shown, setShown] = React.useState(beside);
  const [tab, setTab] = React.useState<string | null>(null);
  if (beside && beside !== shown) setShown(beside);
  const record = beside ?? shown;
  const parts = useRecordParts(record, true);
  const key = record ? `${record.page}/${record.id}` : "none";
  /* The open record is what the reader points at until they point at something else: the note over the composer names it. */
  useReaderRecord(beside ? { id: beside.id, label: riftRecordName(beside.page, beside.id) ?? beside.id, kind: RIFT_RECORD_KINDS[beside.page].noun } : null);
  /* Registered, so Rift AI and an agent open any record the reader can, as a link does. */
  useAppControl({
    id: "record.panel",
    label: "Record panel",
    does: "Opens one record beside the page the reader is on, with its details: an order by its id (ORD-1000042), with its actions, or a customer or a product by its exact name (Task chair), with its totals and latest orders. Use it when asked to open or show one order, customer or product. none closes it.",
    values: { kind: "text", maxLength: 60 },
    value: beside ? (riftRecordName(beside.page, beside.id) ?? beside.id) : "none",
    set: (next) => {
      if (next.trim().toLowerCase() === "none") return setBeside(null);
      const found = findRiftRecord(next);
      if (!found) return `there is no order, customer or product called ${next}.`;
      setBeside(found);
    },
    valueLabel: (name) => (name === "none" ? "Closed" : name),
  });
  const actions = record?.page === "orders" && offeredFor(valuesOf(record.id)).length > 0;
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
        description={parts?.description}
        closeLabel="Close panel"
        actions={
          record ? (
            <IconButton /* density: compact by design, beside the panel's compact close */ size="compact" variant="tertiary" tone="neutral" icon="open_in_full" label={`Open ${RIFT_RECORD_KINDS[record.page].noun} page`} href={riftRecordPath(record.page, record.id)} linkComponent={NextLink} onClick={(event: React.MouseEvent) => (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ? undefined : carryWay())} />
          ) : undefined
        }
        footer={actions ? <OrderActions key={key} id={record.id} shown={2} /> : undefined}
      >
        {parts ? <RecordTabs key={key} parts={parts} size={density} tab={tab} onTabChange={setTab} /> : null}
      </Drawer>
    </OpenRecordContext.Provider>
  );
}
