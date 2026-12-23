"use client";

/**
 * The Rift demo's Customers, Products, Storefronts and Accounts pages: each
 * opens with its figures above its table (lib/demos/tables.ts), which reads the
 * catalogue (lib/demos/rift-catalogue.ts) and what the orders add up to over
 * the twelve months to October (lib/demos/rollups.ts). All of them follow the
 * page's edits, so a price raised or an order cancelled, here or by an agent,
 * moves its row and the figures at once.
 *
 * A row opens its record beside the table (RiftRecords.tsx). The toolbar adds
 * one, and a row's menu or the bar over ticked rows changes it, by the actions
 * the catalogue has for that kind and no others (RecordActions.tsx). Each table
 * is drawn by DemoTableView, so it reports itself on screen, and Rift AI and an
 * agent over MCP can filter, sort and group it.
 */

import { useEffect, useMemo } from "react";
import { DataTable, useDataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { Button } from "rift-ds/components/Button/Button";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Stack } from "rift-ds/components/Stack/Stack";
import { useChatWidget } from "rift-ds/chat";
import { Table } from "rift-ds/components/Table/Table";
import { TableToolbar, type TableToolbarSelection } from "rift-ds/components/TableToolbar/TableToolbar";
import { VisuallyHidden } from "rift-ds/behaviors/VisuallyHidden";
import { askTable } from "@/lib/order-ledger-command";
import { useAppContext } from "@/lib/demos/engine/context";
import { LINKED_THROUGH } from "@/lib/demos/rift-accounts";
import { DEMO_TABLES, tablePart, type DrawnTableId } from "@/lib/demos/tables";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { nextView } from "@/lib/demos/engine/table-change";
import { DIRECT_SALES_ID, NAME_COLUMN, editsOf, receivingAccount, salesSources, slugOf } from "@/lib/demos/rift-catalogue";
import { RECORD_ACTIONS, addActionOf } from "@/lib/demos/rift-record-actions";
import { ROLLUP_YEAR, accountFigures, storefrontFigures } from "@/lib/demos/rollups";
import { Marked, withMarks } from "./BusinessMark";
import { changesTo, useRecordActions } from "./RecordActions";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Arrives, arrivalBlock, arrivalHead } from "./arrival";
import { DemoPageHeader, ROLLUP_HREFS, pageOf, useDemo, usePendingRun } from "./RiftDemo";
import { useEditedRows } from "./StatBand";
import { useRoomForOuterControl } from "./useRoomForOuterControl";
import { CustomersFigures, ProductsFigures } from "./PageFigures";

/* Hands the chat and the agent's show this table while it is drawn, by its id: it renders nothing, and sits in the toolbar slot because that is inside the table's context. */
function TableSeat({ id }: { id: DrawnTableId }) {
  const table = useDataTable();
  const { tables } = useDemo();
  useEffect(() => {
    if (table) tables.current.set(id, table);
  });
  useEffect(() => () => void tables.current.delete(id), [id, tables]);
  /* What the assistant or an agent asked of this table from another page lands once its rows are there. */
  usePendingRun(id);
  return null;
}

/* A storefront and an account wear their company's mark beside their name, as the rail does. */
const MARKED: Partial<Record<DrawnTableId, NonNullable<DataTableColumn["render"]>>> = {
  storefronts: (row: DataTableRow) => <Marked name={row.id} size="row" />,
  accounts: (row: DataTableRow) => <Marked name={row.id} size="row" under={`${String(row.values.institution)}, through ${LINKED_THROUGH}`} />,
};
/* The tables whose rows orders name, so their orders can be shown. */
const HAS_ORDERS: readonly DrawnTableId[] = ["customers", "products", "storefronts"];

/**
 * A table of lib/demos/tables.ts, drawn from its row: the one way the demo draws
 * one, so the table reports itself on screen, Describe drives it, and Rift AI
 * and an agent over MCP can set and reset it, with nothing else written.
 */
export function DemoTableView({ id }: { id: DrawnTableId }) {
  const spec = DEMO_TABLES[id];
  const { drawn } = spec;
  useAppContext(tablePart(id));
  const edited = useEditedRows();
  const rows = useMemo(() => spec.rows(edited), [spec, edited]);
  const [size, setSize] = useTemplateTableSize();
  const roomy = useRoomForOuterControl();
  const { openPage, tables } = useDemo();
  const { setOpen } = useChatWidget();
  const columns = useMemo(() => {
    const render = MARKED[id];
    const marked = withMarks(spec.columns, ["storefronts", "into"]);
    return render ? marked.map((column) => (column.key === NAME_COLUMN[id] ? { ...column, render } : column)) : marked;
  }, [id, spec]);
  const { start, dialog } = useRecordActions();
  const add = RECORD_ACTIONS[addActionOf(id)];
  const changes = changesTo(id);
  const namesIn = ({ ids, allMatching, except }: TableToolbarSelection) => (allMatching ? (tables.current.get(id)?.matchingIds ?? []).filter((name) => !except?.includes(name)) : ids);
  /* The ticked rows' own orders, over the months this table adds up. */
  const showOrders = (selection: TableToolbarSelection) => {
    const names = namesIn(selection);
    openPage(pageOf("orders").path, (table) =>
      table.applyView(
        nextView(table.view, {
          search: "",
          filters: [
            { column: NAME_COLUMN[id], operator: "isAnyOf", value: names },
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
  };
  return (
    <Stack as="section" gap="400" aria-labelledby={`${id}-title`} {...arrivalBlock}>
      <Heading level={2} tier="heading-3" id={`${id}-title`} className={arrivalHead}>
        {drawn.title}
      </Heading>
      {/* After the page's four figures. */}
      <Arrives order={4}>
        {(loading) => (
          <DataTable
            frameless
            selectable
            /* The checkbox hangs at the row's start and shows on hover, on focus, when ticked, or while any row is. */
            outerControl={roomy}
            columns={columns}
            rows={loading ? [] : rows}
            loading={loading}
            caption={drawn.caption}
            /* A row opens its record beside the table (RiftRecords.tsx). */
            rowHref={ROLLUP_HREFS[id]}
            rowActions={(row: DataTableRow) => changes.map(({ id: action, label, icon, destructive }) => ({ id: action, label, icon, destructive, onSelect: () => start(action, [slugOf(row.id)]) }))}
            defaultSort={spec.sort}
            defaultPageSize={25}
            multiSort
            columnMenu
            resizableColumns
            reorderableColumns
            totalsRow={"totals" in drawn ? drawn.totals : undefined}
            /* The header holds under the page's bar as the rows scroll (DataTable's default), and the totals at the screen's foot, as the studio's tables do. */
            stickyFooter={"totals" in drawn ? drawn.totals : undefined}
            phoneLayout="stack"
            size={size}
            onSizeChange={setSize}
            /* The standard bar, as on Orders: Describe (a sentence the table command's route turns into this table's filters, sort and grouping), search, filters as chips, Columns, density and the count. */
            toolbar={
              <>
                <TableSeat id={id} />
                <TableToolbar
                  /* density: follows its DataTable */
                  command={{
                    onSubmit: async (request) => {
                      const { view, message } = await askTable(id, request);
                      return { view, message };
                    },
                  }}
                  labels={{ search: drawn.searchPlaceholder, commandPlaceholder: drawn.describePlaceholder }}
                  primaryAction={{ id: add.id, label: add.label, icon: add.icon, onSelect: () => start(add.id) }}
                  bulkActions={[
                    { id: "ask", label: "Ask AI", icon: "auto_awesome", onSelect: () => setOpen(true) },
                    ...(HAS_ORDERS.includes(id) ? [{ id: "orders", label: "Show in Orders", icon: "receipt_long", onSelect: showOrders }] : []),
                    ...changes.map(({ id: action, label, icon, destructive }) => ({ id: action, label, icon, destructive, onSelect: (selection: TableToolbarSelection) => start(action, namesIn(selection).map(slugOf)) })),
                  ]}
                />
              </>
            }
          />
        )}
      </Arrives>
      {dialog}
    </Stack>
  );
}

/** A page's three figures as they stand, each in a bordered card: what the storefronts bring in and charge, or what the accounts hold and owe. */
function ThreeFigures({ part, label, read }: { /** The registry part the row is, reported to the assistant as on screen. */ part: string; label: string; read: typeof accountFigures }) {
  useAppContext(part);
  const rows = useEditedRows();
  const figures = useMemo(() => read(rows), [read, rows]);
  return (
    <Grid as="section" columns={3} minColumnWidth="14rem" aria-label={label} {...arrivalBlock}>
      {figures.map(({ icon, label: name, value, caption }, at) => (
        <Arrives key={name} order={at}>
          {(loading) => (
            <Panel bordered data-chat-source={name}>
              <Stat icon={icon} label={name} value={value} caption={caption} captionPlacement="label" loading={loading} />
            </Panel>
          )}
        </Arrives>
      ))}
    </Grid>
  );
}

/** /demo/customers: every customer. */
export function RiftDemoCustomers() {
  return (
    <>
      <DemoPageHeader title="Customers" />
      <CustomersFigures />
      <DemoTableView id="customers" />
    </>
  );
}

/** /demo/products: every product the business sells. */
export function RiftDemoProducts() {
  return (
    <>
      <DemoPageHeader title="Products" />
      <ProductsFigures />
      <DemoTableView id="products" />
    </>
  );
}

/** /demo/storefronts: every place the business sells online. */
export function RiftDemoStorefronts() {
  return (
    <>
      <DemoPageHeader title="Storefronts" />
      <ThreeFigures part="storefront-kpis" label="Storefronts, last 12 months" read={storefrontFigures} />
      <DemoTableView id="storefronts" />
    </>
  );
}

/** Where each kind of sale is paid, with the way to change it: a setting of the business, so it is under the accounts it fills. */
function WhereSalesGo() {
  useAppContext("sales-into");
  const edits = editsOf(useEditedRows());
  const { start, dialog } = useRecordActions();
  const density = useTemplateDensity();
  return (
    <Stack as="section" gap="400" aria-labelledby="sales-into-title" {...arrivalBlock}>
      <Heading level={2} tier="heading-3" id="sales-into-title" className={arrivalHead}>
        Where sales go
      </Heading>
      <Table
        size={density}
        frameless
        caption="Where sales go"
        captionHidden
        columns={[
          { key: "source", header: "Sales from", rowHeader: true },
          { key: "payout", header: "Payouts" },
          { key: "into", header: "Paid into" },
          { key: "change", header: <VisuallyHidden>Change</VisuallyHidden>, align: "end" },
        ]}
        rows={salesSources(edits).map(({ id, values }) => {
          const name = String(values.name);
          return {
            id,
            cells: {
              source: <Marked name={name} size="row" under={id === DIRECT_SALES_ID ? "Phone, partner and field" : undefined} />,
              payout: String(values.payout),
              into: <Marked name={receivingAccount(values.into, edits)} />,
              change: <Button /* density: compact by design, in a table's row */ size="compact" variant="tertiary" tone="neutral" label="Change" aria-label={`Change where ${name} pays in`} onClick={() => start("route-sales", [id])} />,
            },
          };
        })}
      />
      {dialog}
    </Stack>
  );
}

/** /demo/accounts: the business's bank accounts and credit cards. */
export function RiftDemoAccounts() {
  return (
    <>
      <DemoPageHeader title="Accounts" />
      <ThreeFigures part="account-kpis" label="Accounts, today" read={accountFigures} />
      <DemoTableView id="accounts" />
      <WhereSalesGo />
    </>
  );
}
