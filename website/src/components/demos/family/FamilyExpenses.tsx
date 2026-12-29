"use client";

/**
 * Expenses, in two pages under one row of the rail. The first is the bills:
 * every charge that comes back on a schedule, found in the transactions (each
 * payment names its bill, so a bill's last payment and its year's cost are read
 * from them), in one table to search, filter and describe. A bill worth a
 * second look says why, and can be cancelled or kept: both are actions of the
 * app, so Rift AI and an agent do the same. The second is where the money
 * goes: spending by category and by who was paid, for the dates picked.
 */

import { useMemo, useState } from "react";
import { useAppAction, useAppConnection, useAppRecords } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { Meter } from "rift-ds/components/Meter/Meter";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Table } from "rift-ds/components/Table/Table";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import dates from "@/components/demos/StatsDates.module.css";
import { Under } from "@/components/demos/Under";
import { CardHead } from "@/components/demos/visuals";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { FAMILY_TODAY } from "@/data/family-ledger";
import type { AccountValues, BillValues, TransactionValues } from "@/lib/demos/family/features";
import { AccountMarked } from "./AccountMark";
import { billRows, describedColumns } from "@/lib/demos/family/tables";
import { makeChange } from "./act";
import { riftCash } from "./choices";
import { besidePath } from "./beside";
import { describeTable } from "./describe";
import { useMemberFilter } from "./MemberFilter";
import { PERIODS, monthlyFlow, monthsOf, spendingBy, type PeriodId } from "./figures";
import { cad, cadRound, fromCents, shortDate, sum, toCents } from "./money";

const dollars = (value: number) => cad(value.toFixed(2));
const monthly = (bill: BillValues) => (bill.cadence === "Yearly" ? Math.round(toCents(bill.amount) / 12) : toCents(bill.amount));

const COLUMNS: DataTableColumn[] = [
  {
    key: "payee",
    header: "Bill",
    rowHeader: true,
    /* The account a bill is paid from is how a row is known: wide enough for its name on one line, and held in place while the other columns scroll. */
    width: "17rem",
    minWidth: 250,
    maxWidth: 320,
    pin: "start",
    locked: true,
    cellText: "nowrap",
    render: (row) => (
      <AccountMarked account={String(row.values.account)}>
        <Under line={String(row.values.accountName)}>{String(row.values.payee)}</Under>
      </AccountMarked>
    ),
  },
  { key: "flag", header: "Flag", width: "9rem", minWidth: 140, render: (row) => (row.values.status === "cancelled" ? <Badge label="Cancelled" variant="neutral" /> : row.values.flag ? <Badge label={String(row.values.flag)} variant="warning" /> : "") },
  { key: "amount", header: "Amount", align: "end", width: "8.5rem", minWidth: 132, render: (row) => cad(String(row.values.amountText)) },
  { key: "cadence", header: "Repeats", minWidth: 150 },
  { key: "nextDue", header: "Next due", width: "10rem", minWidth: 156, render: (row) => (row.values.status === "cancelled" ? "" : shortDate(String(row.values.nextDue))) },
  { key: "lastPaid", header: "Last paid", width: "10rem", minWidth: 156, defaultHidden: true, render: (row) => (row.values.lastPaid ? shortDate(String(row.values.lastPaid)) : "") },
  /* Each column is wide enough for its header beside the sort and menu buttons. What is worth a look is a badge; why is in the bill's panel, and a column to turn on. */
  { key: "note", header: "Why", minWidth: 220, defaultHidden: true, cellText: "truncate", render: (row) => (row.values.status === "active" && row.values.note ? <span title={String(row.values.note)}>{String(row.values.note)}</span> : "") },
];

const TABLE_COLUMNS = describedColumns("bills", COLUMNS);
const DESCRIBE = describeTable("bills");

/* The transactions and bills a page of Expenses reads, narrowed to a member when the address names one. */
function useExpenses() {
  const { records: everyTransaction, error } = useAppRecords<TransactionValues>("transactions");
  const { records: everyBill } = useAppRecords<BillValues>("bills");
  const { records: accounts } = useAppRecords<AccountValues>("accounts");
  /* A member's name in the address narrows the page to what is spent from, and billed to, the accounts that are theirs alone. */
  const { member, picker } = useMemberFilter("expenses");
  const own = useMemo(() => (member && accounts ? new Set(accounts.filter(({ values }) => values.ownerIds.length === 1 && values.ownerIds[0] === member.id).map((account) => account.id)) : null), [accounts, member]);
  const transactions = useMemo(() => (member ? (own && everyTransaction ? everyTransaction.filter((row) => own.has(row.values.account)) : null) : everyTransaction), [everyTransaction, own, member]);
  const bills = useMemo(() => (member ? (own && everyBill ? everyBill.filter((row) => own.has(row.values.account)) : null) : everyBill), [everyBill, own, member]);
  const rows = useMemo(() => transactions ?? [], [transactions]);
  return { rows, bills, picker, error, loading: !transactions || !bills };
}

/** Expenses, first page: the bills and charges that come back, in one table. */
export function FamilyExpenses() {
  const [tableSize, setTableSize] = useTemplateTableSize();
  const connection = useAppConnection();
  const { rows, bills, picker, error, loading } = useExpenses();
  const [problem, setProblem] = useState<string | null>(null);
  const active = (bills ?? []).filter((bill) => bill.values.status === "active");
  const flagged = active.filter((bill) => bill.values.flag);
  const monthEnd = `${FAMILY_TODAY.slice(0, 7)}-31`;
  const due = active.filter((bill) => bill.values.nextDue >= FAMILY_TODAY && bill.values.nextDue <= monthEnd);
  /* What falls due in the next week, the figure a person opens Bills to see. */
  const weekOn = new Date(Date.parse(`${FAMILY_TODAY}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  const soon = active.filter((bill) => bill.values.nextDue >= FAMILY_TODAY && bill.values.nextDue <= weekOn);
  const table = useMemo<DataTableRow[]>(() => billRows(bills ?? [], rows), [bills, rows]);
  /* Pay now asks which Rift account the money leaves, so the row opens the action's own form with its bill filled in. */
  const { records: payAccounts } = useAppRecords<AccountValues>("accounts");
  const payFrom = riftCash(payAccounts ?? []);
  const pay = useAppAction("pay-bill", { label: "Pay a bill", records: payFrom[0] ? [payFrom[0].value] : [], recordChoice: { label: "From", options: payFrom } });
  const change = (action: string, id: string) => makeChange(connection, action, [id], {}).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
  return (
    <>
      <PageHeader title="Bills" breadcrumbFromBar actions={picker} />
      {error || problem ? <Banner variant="error" title={error ?? problem ?? ""} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Due in 7 days" caption={`${soon.length} of ${active.length} bills, by ${shortDate(weekOn)}`} value={cadRound(sum(soon.map((bill) => toCents(bill.values.amount))))} loading={loading} />
        <FigureCard label="Bills a month" caption="A year's cost spread over it" value={cadRound(sum(active.map((bill) => monthly(bill.values))))} loading={loading} />
        <FigureCard label="Still due this month" caption={`${due.length} bills before the month ends`} value={cadRound(sum(due.map((bill) => toCents(bill.values.amount))))} loading={loading} />
        <FigureCard label="Worth a look" caption={`${flagged.length} bills, a year's cost if kept`} value={cadRound(sum(flagged.map((bill) => monthly(bill.values) * 12)))} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={TABLE_COLUMNS}
        rows={table}
        loading={loading}
        caption="Bills and recurring charges"
        /* A bill opens beside the page, with its payments and the two things to do about it. */
        rowHref={(row) => besidePath("bills", row.id)}
        defaultPageSize={25}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={tableSize}
        onSizeChange={setTableSize}
        rowActions={(row) => [
          ...(row.values.status === "active" && payFrom.length ? [{ /* reach: action pay-bill */ id: "pay", label: "Pay now", icon: "payments", onSelect: () => pay.run({ startWith: { bill: row.id } }) }] : []),
          ...(row.values.status === "active" && !["Housing", "Insurance"].includes(String(row.values.category)) ? [{ /* reach: action cancel-bill */ id: "cancel", label: "Cancel", icon: "cancel", destructive: true, onSelect: () => void change("cancel-bill", row.id) }] : []),
          ...(row.values.status === "cancelled" ? [{ /* reach: action resume-bill */ id: "resume", label: "Resume", icon: "play_circle", onSelect: () => void change("resume-bill", row.id) }] : []),
          ...(row.values.status === "active" && row.values.flag ? [{ /* reach: action keep-bill */ id: "keep", label: "Keep it", icon: "check_circle", onSelect: () => void change("keep-bill", row.id) }] : []),
        ]}
        toolbar={<TableToolbar /* density: follows its DataTable */ command={DESCRIBE.command} labels={{ search: "Search bills", commandPlaceholder: DESCRIBE.commandPlaceholder }} />}
      />
      {pay.dialog}
    </>
  );
}

/* What is spent, never a move between the family's own accounts. */
const NOT_SPENDING = ["Transfer", "Savings and investing", "Debt payment", "Interest", "Income"];

/** Expenses, second page: where the money goes over the dates picked, by category and by who was paid. */
export function FamilySpending() {
  const size = useTemplateDensity();
  const { rows, picker, error, loading } = useExpenses();
  const [period, setPeriod] = useState<PeriodId>("month");
  useAppControl({ id: "expenses.dates", label: "Expenses: dates", does: "Which dates the Expenses breakdown's spending by category and merchants cover.", values: PERIODS.map(({ id }) => id), value: period, valueLabel: (value) => PERIODS.find((row) => row.id === value)?.label ?? value, set: (next) => setPeriod(next as PeriodId) });
  const months = useMemo(() => monthsOf(period, monthlyFlow(rows).map((row) => row.month)), [period, rows]);
  const covers = PERIODS.find((row) => row.id === period)!.label.toLowerCase();
  const spent = spendingBy(rows, months);
  const total = sum(spent.map(({ value }) => value));
  /* Every purchase and bill over those dates, then the same by who was paid. */
  const purchases = useMemo(() => rows.filter(({ values }) => months.includes(values.date.slice(0, 7)) && toCents(values.amount) < 0 && !NOT_SPENDING.includes(values.category)), [rows, months]);
  /* Who was paid, and from which account: the same shop paid from two accounts is two rows, so every dollar has its source beside its destination. */
  const merchants = useMemo(() => {
    const totals = new Map<string, { payee: string; account: string; accountName: string; amount: number; times: number; category: string }>();
    for (const { values } of purchases) {
      const key = `${values.payee}|${values.account}`;
      const held = totals.get(key) ?? { payee: values.payee, account: values.account, accountName: values.accountName, amount: 0, times: 0, category: values.category };
      totals.set(key, { ...held, amount: held.amount - toCents(values.amount), times: held.times + 1 });
    }
    return [...totals].sort(([, a], [, b]) => b.amount - a.amount);
  }, [purchases]);
  const paidTo = new Set(merchants.map(([, row]) => row.payee)).size;
  const times = (category: string) => purchases.filter((row) => row.values.category === category).length;
  /* The accounts a category was paid from, the one that paid most first. */
  const paidFrom = (category: string) => {
    const by = new Map<string, number>();
    for (const { values } of purchases) if (values.category === category) by.set(values.accountName, (by.get(values.accountName) ?? 0) - toCents(values.amount));
    return [...by].sort(([, a], [, b]) => b - a).map(([name]) => name).join(", ");
  };
  const share = (value: number) => (total ? `${Math.round((value / total) * 100)}%` : "");
  return (
    <>
      <PageHeader title="Expenses" breadcrumbFromBar actions={<Stack direction="row" gap="200" wrap>{picker}<Dropdown /* reach: control expenses.dates */ aria-label="Expenses dates" className={dates.dates} size={size} options={PERIODS.map(({ id, label }) => ({ value: id, label }))} value={period} onValueChange={(next) => setPeriod(next as PeriodId)} /></Stack>} />
      {error ? <Banner variant="error" title={error} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Spent" caption={`Purchases and bills, ${covers}`} value={cadRound(Math.round(total * 100))} loading={loading} />
        <FigureCard label="Largest category" caption={spent[0] ? `${dollars(spent[0].value)}, ${share(spent[0].value)} of it` : ""} value={spent[0]?.label ?? ""} loading={loading} />
        <FigureCard label="Purchases" caption={purchases.length ? `${dollars(total / purchases.length)} each, on average` : ""} value={String(purchases.length)} loading={loading} />
        <FigureCard label="Paid to" caption="Different shops, services and billers" value={String(paidTo)} loading={loading} />
      </FigureRow>
      {/* One card, each category's bar in its own row, so nothing stands beside a table of another height. */}
      <Panel bordered role="region" aria-label="Spending by category">
        <CardHead title="By category" note={`Largest first, ${covers}`} />
        <Table
          caption="Spending by category"
          captionHidden
          frameless
          size={size}
          loading={loading}
          columns={[{ key: "category", header: "Category", rowHeader: true, width: "14rem", noWrap: true }, { key: "bar", header: "Share of spending" }, { key: "from", header: "Paid from" }, { key: "times", header: "Times", align: "end" }, { key: "amount", header: "Amount", align: "end" }, { key: "share", header: "Share", align: "end" }]}
          rows={[
            ...spent.map(({ label, value }) => ({ id: label, cells: { category: label, from: paidFrom(label), bar: <Meter size={size} aria-label={`${label}, share of spending`} value={value} max={Math.max(spent[0]?.value ?? 1, 1)} valueText={share(value)} />, times: String(times(label)), amount: dollars(value), share: share(value) } })),
            { id: "all", variant: "total" as const, cells: { category: "All spending", bar: "", from: "", times: String(purchases.length), amount: dollars(total), share: total ? "100%" : "" } },
          ]}
        />
      </Panel>
      <Panel bordered role="region" aria-label="Where it went">
        <CardHead title="Where it went" note={`The ${Math.min(15, merchants.length)} paid most, ${covers}`} />
        <Table
          caption="Merchants paid most"
          captionHidden
          frameless
          size={size}
          loading={loading}
          columns={[{ key: "payee", header: "Paid to", rowHeader: true }, { key: "from", header: "Paid from" }, { key: "times", header: "Times", align: "end" }, { key: "amount", header: "Amount", align: "end" }, { key: "share", header: "Share", align: "end" }]}
          rows={merchants.slice(0, 15).map(([key, { payee, account, accountName, amount, times: count, category }]) => ({
            id: key,
            cells: { payee: <Under line={category}>{payee}</Under>, from: <AccountMarked account={account}>{accountName}</AccountMarked>, times: String(count), amount: cad(fromCents(amount)), share: share(amount / 100) },
          }))}
        />
      </Panel>
    </>
  );
}
