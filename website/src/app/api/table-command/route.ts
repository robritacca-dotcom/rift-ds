/**
 * The table command's model route, for the Rift
 * demo's Orders, Customers and Products tables (`table` names which; the
 * ledger when absent, lib/model-tables.ts) and the labs bench: one sentence and the table's current
 * setup in, a new setup and a one-line account out. Claude never sees the
 * rows wholesale. It reads the schema, asks the ledger questions through two
 * tools that run here over the same seeded rows the browser shows, and answers
 * in a schema that can only name real columns. Public, so it runs behind the
 * site chat's guardrails: the same per-visitor limits, daily breaker and budget,
 * with its own caps on the request's size and the number of turns. Nothing is
 * stored here, and the ledger is seeded and fictional.
 */

import { LEDGER_TODAY } from '@/data/order-ledger';
import { LEDGER_COLUMNS_TEXT, withoutStorefront } from '@/lib/order-ledger-tools';
import { MODEL_TABLE_IDS, modelTable, type ModelTableId } from '@/lib/model-tables';
import { runTableCommand } from '@/lib/table-command';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** The model call itself is lib/table-command.ts; this names the table a request means and what of it this request is offered. */
export function POST(request: Request) {
  return runTableCommand(request, ({ table: tableId, storefronts }) => {
    if (tableId !== undefined && !MODEL_TABLE_IDS.includes(tableId as ModelTableId)) return null;
    const table = modelTable((tableId as ModelTableId | undefined) ?? 'orders');
    /* The ledger's storefront column is offered only for a table that shows it, the Rift demo's. */
    const withheld = table.tools === modelTable('orders').tools && storefronts !== true;
    return { about: table.about, rowKey: table.rowKey, today: LEDGER_TODAY, tools: table.tools, ...(withheld ? { columnsText: LEDGER_COLUMNS_TEXT, offer: withoutStorefront } : {}) };
  });
}
