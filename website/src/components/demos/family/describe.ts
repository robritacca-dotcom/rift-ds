import type { TableToolbarCommandRequest } from "rift-ds/components/TableToolbar/TableToolbar";
import { FAMILY_API } from "@/lib/demos/family/features";
import { FAMILY_TABLES, type FamilyTableId } from "@/lib/demos/family/tables";

/**
 * A table's Describe, as its toolbar takes it: the sentence and the table's setup go to the family demo's table command,
 * and a new setup and a line saying what it did come back. Every family table is given this, so each has the same button.
 */
export function describeTable(table: FamilyTableId) {
  return {
    command: {
      onSubmit: async ({ text, view, signal }: TableToolbarCommandRequest) => {
        const response = await fetch(`${FAMILY_API}/table-command`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, view, table }), signal });
        /* A platform error page is not JSON; an empty message lets the toolbar say its own. */
        const body = (await response.json().catch(() => null)) as { view: TableToolbarCommandRequest["view"]; message: string; error?: string } | null;
        if (!response.ok || !body) throw new Error(body?.error ?? "");
        return { view: body.view, message: body.message };
      },
    },
    commandPlaceholder: FAMILY_TABLES[table].describe,
  };
}
