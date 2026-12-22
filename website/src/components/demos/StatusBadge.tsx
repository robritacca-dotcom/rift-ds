import { Badge } from "rift-ds/components/Badge/Badge";
import type { DataTableColumn } from "rift-ds/components/DataTable/DataTable";
import { LEDGER_COLUMNS } from "@/data/order-ledger";

/** A ledger value as its column's badge, in the tone the Orders table gives it. */
export function StatusBadge({ column, value }: { column: "status" | "payment" | "risk"; value: unknown }) {
  const label = String(value);
  const option = (LEDGER_COLUMNS as readonly DataTableColumn[]).find((col) => col.key === column)?.options?.find((row) => row.value === label);
  return <Badge label={label} variant={option?.status} />;
}
