import { FAMILY_TODAY } from "@/data/family-ledger";
import type { AccountValues, BillValues, MortgagePaymentValues, TransactionValues } from "@/lib/demos/family/features";
import { FAMILY_ON, familyServer } from "@/lib/demos/family/server";
import { whoseRequest } from "@/lib/demos/family/visitor";
import { FAMILY_TABLES, accountRows, billRows, debtRows, isFamilyTable, paymentRows, transactionRows } from "@/lib/demos/family/tables";
import { tableTools } from "@/lib/order-ledger-tools";
import { runTableCommand } from "@/lib/table-command";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Rec<V> = { id: string; values: V };

/**
 * Describe over the family demo's tables: one sentence and a table's setup in, a new setup out (lib/table-command.ts makes
 * the model call, behind the site chat's guardrails). The rows it counts are the family app's own records as the person
 * signed in may see them, read here for each request, so a change made a moment ago is counted. Nothing is stored.
 */
export function POST(request: Request) {
  return runTableCommand(request, async ({ table }) => {
    if (!FAMILY_ON || !isFamilyTable(table)) return null;
    /* The visitor's own household; one who has changed nothing yet, or has no cookie yet, reads the seeded one. */
    const person = await familyServer.whoIs(whoseRequest(request));
    if (!person) return null;
    const read = <V,>(entity: string) => familyServer.read(person, entity) as unknown as Promise<Rec<V>[]>;
    const rows =
      table === "accounts"
        ? accountRows(await read<AccountValues>("accounts"))
        : table === "transactions"
          ? transactionRows(await read<TransactionValues>("transactions"))
          : table === "bills"
            ? billRows(await read<BillValues>("bills"), await read<TransactionValues>("transactions"))
            : table === "debts"
              ? debtRows(await read<AccountValues>("accounts"))
              : paymentRows(await read<MortgagePaymentValues>("mortgage-payments"));
    const spec = FAMILY_TABLES[table];
    return { about: spec.about, rowKey: spec.rowKey, today: FAMILY_TODAY, tools: tableTools({ columns: spec.columns as unknown as Parameters<typeof tableTools>[0]["columns"], rows: () => rows, rowNoun: spec.rowNoun, today: () => FAMILY_TODAY }) };
  });
}
