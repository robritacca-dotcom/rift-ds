"use client";

/**
 * The Rift demo's Customers and Products pages: the order ledger
 * added up by customer and by product (lib/demos/rollups.ts), each a KPI band in
 * the Sales band's recipe (SalesFigures) above a table of the twelve months to
 * October. Both follow the page's edits, so cancelling a customer's orders, here
 * or from an agent, moves its row and the band at once.
 *
 * A row opens its customer or product beside the table (RiftRecords.tsx).
 *
 * Read-only on purpose: the demo's actions act on orders, and these pages show
 * no control that would not do something. Each table is a row of
 * lib/demos/tables.ts drawn by DemoTableView, so it reports itself on screen,
 * and Rift AI and an agent over MCP can filter, sort and group it.
 */

import { useEffect, useMemo } from "react";
import { DataTable, useDataTable } from "rift-ds/components/DataTable/DataTable";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { askTable } from "@/lib/order-ledger-command";
import { useAppContext } from "@/lib/demos/engine/context";
import { DEMO_TABLES, tablePart, type DrawnTableId } from "@/lib/demos/tables";
import { useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { DemoPageHeader, ROLLUP_HREFS, useDemo, usePendingRun } from "./RiftDemo";
import { usePageFocus } from "@/components/templates/MerchantSales/SalesBoard";
import { useEditedRows } from "./StatBand";
import { CustomersVisuals, ProductsVisuals } from "./RiftVisuals";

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
  return (
    <DataTable
      columns={spec.columns}
      rows={rows}
      caption={drawn.caption}
      /* A row opens its customer or product beside the table (RiftRecords.tsx). */
      rowHref={ROLLUP_HREFS[id]}
      defaultSort={spec.sort}
      defaultPageSize={25}
      multiSort
      columnMenu
      resizableColumns
      reorderableColumns
      totalsRow={"totals" in drawn ? drawn.totals : undefined}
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
          />
        </>
      }
    />
  );
}

/** /demo/customers: every customer who ordered in the last twelve months. */
export function RiftDemoCustomers() {
  /* A highlight on the page becomes Rift AI's focus, as on every demo page. */
  usePageFocus(useDemo().bridge, { orderRows: false });
  return (
    <>
      <DemoPageHeader title="Customers" description="Every customer who ordered in the last 12 months, added up from their orders." />
      <CustomersVisuals />
      <DemoTableView id="customers" />
    </>
  );
}

/** /demo/products: every product sold in the last twelve months. */
export function RiftDemoProducts() {
  usePageFocus(useDemo().bridge, { orderRows: false });
  return (
    <>
      <DemoPageHeader title="Products" description="Every product sold in the last 12 months, added up from its orders." />
      <ProductsVisuals />
      <DemoTableView id="products" />
    </>
  );
}
