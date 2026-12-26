"use client";

/**
 * Every transaction across every account the person signed in may see, in one
 * table: the family's money added together, as All accounts adds its balances.
 * Four figures for the month so far, then the table under its toolbar. A move
 * between two of the family's own accounts is listed, and counted as neither
 * money in nor money out (figures.ts).
 */

import { useMemo } from "react";
import { useAppAction, useAppRecords } from "rift-ds/app/client";
import { Banner } from "rift-ds/components/Banner/Banner";
import { Button } from "rift-ds/components/Button/Button";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Stack } from "rift-ds/components/Stack/Stack";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { FAMILY_TODAY } from "@/data/family-ledger";
import type { AccountValues, TransactionValues } from "@/lib/demos/family/features";
import { Under } from "@/components/demos/Under";
import { describedColumns, transactionRows } from "@/lib/demos/family/tables";
import { AccountMarked, PaidBy } from "./AccountMark";
import { besidePath } from "./beside";
import { describeTable } from "./describe";
import { monthlyFlow } from "./figures";
import { useMemberFilter } from "./MemberFilter";
import { Amount } from "./Amount";
import { cadRound, longDate, shortDate, toCents } from "./money";

const COLUMNS: DataTableColumn[] = [
  { key: "date", header: "Date", width: "7rem", minWidth: 96, cellText: "nowrap", render: (row) => shortDate(String(row.values.date)) },
  {
    key: "payee",
    header: "To or from",
    rowHeader: true,
    width: "19rem",
    minWidth: 280,
    maxWidth: 320,
    pin: "start",
    locked: true,
    cellText: "nowrap",
    /* Held in place while the other columns scroll. The row leads with the mark of the bank its account is held at, and names the account under who was paid. */
    render: (row) => (
      <AccountMarked account={String(row.values.account)}>
        <Under line={String(row.values.accountName)}>{String(row.values.payee)}</Under>
      </AccountMarked>
    ),
  },
  { key: "category", header: "Category", minWidth: 130 },
  { key: "method", header: "Method", width: "10rem", minWidth: 140, cellText: "nowrap", render: (row) => <PaidBy account={String(row.values.account)} method={String(row.values.method)} /> },
  { key: "amount", header: "Amount", align: "end", width: "8.5rem", minWidth: 120, render: (row) => <Amount cents={toCents(String(row.values.amountText))} /> },
];

const TABLE_COLUMNS = describedColumns("transactions", COLUMNS);
const DESCRIBE = describeTable("transactions");

export function FamilyTransactions() {
  const [size, setSize] = useTemplateTableSize();
  const { records: every, error } = useAppRecords<TransactionValues>("transactions");
  const { records: accounts } = useAppRecords<AccountValues>("accounts");
  /* A member's name in the address narrows the page to the accounts that are theirs alone, as their own dashboard counts them. */
  const { member, picker } = useMemberFilter("transactions");
  const records = useMemo(() => {
    if (!member || !every || !accounts) return every;
    const own = new Set(accounts.filter(({ values }) => values.ownerIds.length === 1 && values.ownerIds[0] === member.id).map((account) => account.id));
    return every.filter((row) => own.has(row.values.account));
  }, [every, accounts, member]);
  const loading = !records && !error;
  const rows = useMemo<DataTableRow[]>(() => transactionRows(records ?? []), [records]);
  const month = monthlyFlow(records ?? []).find((row) => row.month === FAMILY_TODAY.slice(0, 7)) ?? { in: 0, out: 0 };
  const count = (records ?? []).filter((row) => row.values.date.startsWith(FAMILY_TODAY.slice(0, 7))).length;
  const period = `December 1 to ${longDate(FAMILY_TODAY).split(" ")[1]}`;
  /* Every transaction on the page, as a spreadsheet any program opens: built here from the records, nothing fetched. */
  const exportAll = () => {
    const cell = (text: string) => (/[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);
    const lines = [["Date", "To or from", "Account", "Category", "Method", "Amount"], ...[...(records ?? [])].sort((x, y) => y.values.date.localeCompare(x.values.date)).map(({ values }) => [values.date, values.payee, values.accountName, values.category, values.method, values.amount])];
    const url = URL.createObjectURL(new Blob([lines.map((line) => line.map(cell).join(",")).join("\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `Transactions to ${FAMILY_TODAY}.csv` }).click();
    URL.revokeObjectURL(url);
  };
  /* A row files itself under another category from its own menu, through the action's form. */
  const file = useAppAction("recategorize", { label: "Change category" });
  return (
    <>
      <PageHeader
        title="Transactions"
        breadcrumbFromBar
        actions={
          <Stack direction="row" gap="200" wrap>
            {picker}
            <Button /* person only: saves a file to the person's own device; the assistant reads the same records instead */ size={size} variant="secondary" tone="neutral" iconLeft="download" onClick={exportAll}>
              Export
            </Button>
          </Stack>
        }
      />
      {error ? <Banner variant="error" title={error} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Money in" caption={period} value={cadRound(Math.round(month.in * 100))} loading={loading} />
        <FigureCard label="Money out" caption={period} value={cadRound(Math.round(month.out * 100))} loading={loading} />
        <FigureCard label="Kept" caption="Money in less money out" value={cadRound(Math.round((month.in - month.out) * 100))} loading={loading} />
        <FigureCard label="Transactions" caption={period} value={count.toLocaleString("en-CA")} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={TABLE_COLUMNS}
        /* A transaction opens beside the page; it has no page of its own. */
        rowHref={(row) => besidePath("transactions", row.id)}
        rowActions={(row) => [{ /* reach: action recategorize */ id: "category", label: "Change category", icon: "label", onSelect: () => file.run({ records: [row.id] }) }]}
        rows={rows}
        loading={loading}
        caption="Transactions"
        defaultSort={{ key: "date", direction: "desc" }}
        defaultPageSize={25}
        multiSort
        columnMenu
        resizableColumns
        reorderableColumns
        phoneLayout="stack"
        size={size}
        onSizeChange={setSize}
        toolbar={<TableToolbar /* density: follows its DataTable */ command={DESCRIBE.command} labels={{ search: "Search transactions", commandPlaceholder: DESCRIBE.commandPlaceholder }} />}
      />
      {file.dialog}
    </>
  );
}
