"use client";

/**
 * The Rift demo's Customers and Products pages: the order ledger
 * added up by customer and by product (lib/demos/rollups.ts), each its key stats
 * (PageFigures.tsx, with a date filter of their own) above a table of the twelve
 * months to October. Both follow the page's edits, so cancelling a customer's orders, here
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
import { Heading } from "rift-ds/components/Heading/Heading";
import { Stack } from "rift-ds/components/Stack/Stack";
import { TableToolbar, type TableToolbarSelection } from "rift-ds/components/TableToolbar/TableToolbar";
import { askTable } from "@/lib/order-ledger-command";
import { useAppContext } from "@/lib/demos/engine/context";
import { DEMO_TABLES, tablePart, type DrawnTableId } from "@/lib/demos/tables";
import { useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { nextView } from "@/lib/demos/engine/table-change";
import { RIFT_RECORD_KINDS } from "@/lib/demos/rift-records";
import { ROLLUP_YEAR } from "@/lib/demos/rollups";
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
  /* The ticked customers' or products' own orders, over the months this table adds up. */
  const showOrders = ({ ids, allMatching, except }: TableToolbarSelection) => {
    const names = allMatching ? (tables.current.get(id)?.matchingIds ?? []).filter((name) => !except?.includes(name)) : ids;
    openPage(pageOf("orders").path, (table) =>
      table.applyView(
        nextView(table.view, {
          search: "",
          filters: [
            { column: RIFT_RECORD_KINDS[id].column, operator: "isAnyOf", value: names },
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
            columns={spec.columns}
            rows={loading ? [] : rows}
            loading={loading}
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
                  bulkActions={[{ id: "orders", label: "Show in Orders", icon: "receipt_long", onSelect: showOrders }]}
                />
              </>
            }
          />
        )}
      </Arrives>
    </Stack>
  );
}

/** /demo/customers: every customer who ordered in the last twelve months. */
export function RiftDemoCustomers() {
  return (
    <>
      <DemoPageHeader title="Customers" />
      <CustomersFigures />
      <DemoTableView id="customers" />
    </>
  );
}

/** /demo/products: every product sold in the last twelve months. */
export function RiftDemoProducts() {
  return (
    <>
      <DemoPageHeader title="Products" />
      <ProductsFigures />
      <DemoTableView id="products" />
    </>
  );
}
