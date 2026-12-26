"use client";

/**
 * What the family owes. Debts lists every one of them; the mortgage has a page
 * of its own, with the house it is on and its whole schedule, payment by
 * payment, so every cent of interest paid is on the page. The schedule is the
 * app's own records (mortgage-payments), worked out in the ledger so that it
 * and the mortgage account agree to the cent.
 */

import { useContext, useMemo, useState } from "react";
import { AppActionButton, useAppRecords } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Button } from "rift-ds/components/Button/Button";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Badge } from "rift-ds/components/Badge/Badge";
import { StackedBarChart } from "rift-ds/components/Chart/StackedBarChart";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Table } from "rift-ds/components/Table/Table";
import { Tabs } from "rift-ds/components/Tabs/Tabs";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { OpenRecordContext } from "@/components/demos/RecordLink";
import { recordFacts, type RecordParts } from "@/components/demos/recordPanel";
import { Under } from "@/components/demos/Under";
import { CardHead } from "@/components/demos/visuals";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { FAMILY_TODAY, INSTITUTIONS, MORTGAGE } from "@/data/family-ledger";
import { FAMILY_PATH, type AccountValues, type HomeSaleValues, type HomeValues, type MortgagePaymentValues } from "@/lib/demos/family/features";
import { debtRows, describedColumns, paymentRows } from "@/lib/demos/family/tables";
import { AccountMarked } from "./AccountMark";
import { BankMark, bankNamed } from "./BankMark";
import { besidePath, minimizedPath } from "./beside";
import { describeTable } from "./describe";
import { cad, cadRound, fromCents, longDate, sum, toCents } from "./money";
import styles from "./family.module.css";

const DEBT_KINDS = ["mortgage", "loan", "credit card"];
export const DEBTS_PATH = `${FAMILY_PATH}/accounts/debts`;
export const MORTGAGE_PATH = `${DEBTS_PATH}/mortgage`;
const fullDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const shortMonth = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-CA", { year: "numeric", month: "short", timeZone: "UTC" });
const shortDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
const short = (value: number) => `$${Math.round(value / 1000)}K`;
const dollars = (value: number) => cad(value.toFixed(2));

/* The schedule as figures: what has been paid, what is still to come, and when it ends. Cents. */
function scheduleTotals(rows: readonly MortgagePaymentValues[]) {
  const paid = rows.filter((row) => row.status === "paid");
  const left = rows.filter((row) => row.status === "scheduled");
  const of = (list: readonly MortgagePaymentValues[], key: "interest" | "principal" | "extra" | "payment") => sum(list.map((row) => toCents(row[key])));
  return { paid, left, interestPaid: of(paid, "interest"), principalPaid: of(paid, "principal") + of(paid, "extra"), interestLeft: of(left, "interest"), owed: toCents(paid.at(-1)?.balance ?? "0"), ends: rows.at(-1)?.date ?? "" };
}

const DEBT_COLUMNS = describedColumns("debts", [
  {
    key: "name",
    header: "Debt",
    rowHeader: true,
    width: "18rem",
    minWidth: 270,
    maxWidth: 340,
    pin: "start",
    locked: true,
    cellText: "nowrap",
    render: (row) => (
      <span className={styles.marked}>
        <BankMark id={bankNamed(String(row.values.institution))} />
        <Under line={`${String(row.values.institution)}${row.values.last4 ? ` ••${String(row.values.last4)}` : ""}`}>{String(row.values.name)}</Under>
      </span>
    ),
  },
  /* No width of its own: it takes what the others leave, so the last column, what is owed, sits at the table's end edge. */
  { key: "kind", header: "Type", minWidth: 110 },
  { key: "rate", header: "Rate", align: "end", width: "7rem", minWidth: 108, render: (row) => (row.values.rate ? `${String(row.values.rate)}%` : "") },
  { key: "limit", header: "Limit", align: "end", width: "7.5rem", minWidth: 116, render: (row) => (row.values.limit ? cadRound(Math.round(Number(row.values.limit) * 100)) : "") },
  { key: "owed", header: "Owed", align: "end", width: "8rem", minWidth: 120, render: (row) => cad(Number(row.values.owed).toFixed(2)) },
]);
const DEBT_DESCRIBE = describeTable("debts");

export function FamilyDebts() {
  const [tableSize, setTableSize] = useTemplateTableSize();
  const { records: accounts } = useAppRecords<AccountValues>("accounts");
  const { records: payments } = useAppRecords<MortgagePaymentValues>("mortgage-payments");
  const { records: homes } = useAppRecords<HomeValues>("home");
  const loading = !accounts || !payments || !homes;
  const debtTable = useMemo(() => debtRows(accounts ?? []), [accounts]);
  const debts = (accounts ?? []).filter((account) => DEBT_KINDS.includes(account.values.kind)).sort((a, b) => toCents(a.values.balance) - toCents(b.values.balance));
  const owed = -sum(debts.map((account) => toCents(account.values.balance)));
  const schedule = (payments ?? []).map((row) => row.values);
  const year = FAMILY_TODAY.slice(0, 4);
  const interestYear = sum(schedule.filter((row) => row.status === "paid" && row.date.startsWith(year)).map((row) => toCents(row.interest)));
  const mortgage = debts.find((account) => account.values.kind === "mortgage");
  const value = toCents(homes?.[0]?.values.value ?? "0");
  const equity = value + toCents(mortgage?.values.balance ?? "0");
  return (
    <>
      <PageHeader title="Liabilities" breadcrumbFromBar />
      <FigureRow label="Key figures">
        <FigureCard label="Owed" caption={`Across ${debts.length} debts, ${longDate(FAMILY_TODAY)}`} value={cadRound(owed)} loading={loading} />
        <FigureCard label="Home equity" caption={value ? `${Math.round((equity / value) * 100)}% of the home's estimated value` : "The home's value less the mortgage"} value={cadRound(equity)} loading={loading} />
        <FigureCard label="Mortgage interest" caption={`Paid in ${year}, to the cent`} value={cad(fromCents(interestYear))} loading={loading} />
        <FigureCard label="Mortgage payment" caption="On the first of each month" value={cad(fromCents(MORTGAGE.payment))} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={DEBT_COLUMNS}
        rows={debtTable}
        loading={loading}
        caption="Debts"
        /* A row opens its account beside the page; the mortgage's panel goes on to the house and the whole schedule. */
        rowHref={(row) => `${FAMILY_PATH}/accounts/${row.id}`}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={tableSize}
        onSizeChange={setTableSize}
        toolbar={<TableToolbar /* density: follows its DataTable */ command={DEBT_DESCRIBE.command} labels={{ search: "Search debts", commandPlaceholder: DEBT_DESCRIBE.commandPlaceholder }} />}
      />
    </>
  );
}

const COLUMNS: DataTableColumn[] = [
  { key: "number", header: "No.", width: "4.5rem", minWidth: 60, align: "end" },
  { key: "date", header: "Date", rowHeader: true, width: "9rem", minWidth: 130, cellText: "nowrap", render: (row) => shortDay(String(row.values.date)) },
  /* Where each payment comes from and goes to: the account it is taken from, under its bank's mark, then the lender. */
  { key: "accountName", header: "Paid from", minWidth: 190, cellText: "truncate", render: (row) => <AccountMarked account={String(row.values.account)}>{String(row.values.accountName)}</AccountMarked> },
  { key: "paidTo", header: "Paid to", minWidth: 140, cellText: "nowrap" },
  { key: "payment", header: "Paid", align: "end", minWidth: 110, render: (row) => cad(String(row.values.paymentText)) },
  { key: "interest", header: "Interest", align: "end", minWidth: 110, render: (row) => cad(String(row.values.interestText)) },
  { key: "principal", header: "Principal", align: "end", minWidth: 110, render: (row) => cad(String(row.values.principalText)) },
  { key: "extra", header: "Lump sum", align: "end", minWidth: 110, defaultHidden: true, render: (row) => (Number(row.values.extra) ? cad(String(row.values.extraText)) : "") },
  { key: "balance", header: "Owed after", align: "end", minWidth: 130, render: (row) => cad(String(row.values.balanceText)) },
  { key: "rate", header: "Rate", align: "end", width: "5.5rem", minWidth: 70, render: (row) => `${String(row.values.rate)}%` },
  { key: "status", header: "Status", width: "7rem", minWidth: 90, render: (row) => <Badge label={String(row.values.status)} variant={row.values.status === "Paid" ? "positive" : "neutral"} /> },
];

const SCHEDULE_COLUMNS = describedColumns("mortgage-payments", COLUMNS);
const SCHEDULE_DESCRIBE = describeTable("mortgage-payments");

type Fact = { term: string; details: React.ReactNode };
type Totals = ReturnType<typeof scheduleTotals>;
const sourced = (home: HomeValues) => (home.valueFrom === "own" ? "the family's own figure" : "from sales nearby");

/* The mortgage's facts, written once: its page draws them on cards and its panel under tabs. */
const houseFacts = (home: HomeValues): Fact[] => [
  { term: "Address", details: home.address },
  { term: "Type", details: `${home.kind}, built ${home.built}` },
  { term: "Size", details: `${home.bedrooms} bedrooms, ${home.bathrooms} bathrooms, ${home.area.toLocaleString("en-CA")} sq ft` },
  { term: "Lot", details: home.lot },
  { term: "Price paid", details: cad(home.paid) },
  { term: "Down payment", details: `${cad(home.downPayment)} (${Math.round((toCents(home.downPayment) / toCents(home.paid)) * 100)}%)` },
  { term: "Value", details: `${cad(home.value)}, ${sourced(home)}` },
  { term: "Property tax", details: `${cad(home.propertyTax)} a year` },
];
const loanFacts = ({ interestPaid, interestLeft, ends }: Totals): Fact[] => {
  const term = MORTGAGE.terms.at(-1)!;
  return [
    { term: "Lender", details: INSTITUTIONS[MORTGAGE.lender].name },
    { term: "Borrowed", details: `${cad(fromCents(MORTGAGE.borrowed))} over ${MORTGAGE.amortization} years` },
    { term: "First term", details: `${MORTGAGE.terms[0].name} at ${MORTGAGE.terms[0].rate}%, from ${fullDate(MORTGAGE.terms[0].from)}` },
    { term: "This term", details: `${term.name} at ${term.rate}%, from ${fullDate(term.from)}` },
    { term: "Payment", details: `${cad(fromCents(MORTGAGE.payment))} on the first of each month` },
    { term: "Interest still to come", details: `${cad(fromCents(interestLeft))} at today's rate` },
    { term: "Cost of borrowing", details: `${cad(fromCents(interestPaid + interestLeft))} in interest over the life of the loan` },
    { term: "Paid off", details: ends ? `${fullDate(ends)}, if nothing changes` : "" },
  ];
};
const worthFacts = (home: HomeValues): Fact[] => [
  { term: "Estimate", details: cad(home.estimate) },
  { term: "Likely range", details: `${cadRound(toCents(home.low))} to ${cadRound(toCents(home.high))}` },
  { term: "How", details: `The middle price a square foot of those sales, times this home's ${home.area.toLocaleString("en-CA")} sq ft` },
  { term: "Value in use", details: home.valueFrom === "own" ? `${cad(home.value)}, the family's own figure` : "The estimate" },
  { term: "Source", details: "A listings feed, checked daily. In this demo the sales are samples and no service is called." },
];
type Sale = HomeSaleValues & { id: string };
const salesTable = (sales: readonly Sale[], size: "default" | "compact", loading: boolean) => (
  <Table
    caption="Sales nearby"
    captionHidden
    frameless
    size={size}
    loading={loading}
    columns={[{ key: "address", header: "Sold nearby", rowHeader: true }, { key: "price", header: "Sold for", align: "end" }, { key: "rate", header: "A sq ft", align: "end" }]}
    rows={sales.map((sale) => ({
      id: sale.id,
      cells: {
        address: <Under line={`${fullDate(sale.sold)} · ${sale.bedrooms} bed, ${sale.area.toLocaleString("en-CA")} sq ft · ${sale.distance} km`}>{sale.address}</Under>,
        price: cadRound(toCents(sale.price)),
        rate: cadRound(toCents(sale.perSquareFoot)),
      },
    }))}
  />
);

/* The mortgage as the app holds it: the home, the sales it is valued from, and the schedule with its totals. */
function useMortgage() {
  const { records: payments } = useAppRecords<MortgagePaymentValues>("mortgage-payments");
  const { records: homes } = useAppRecords<HomeValues>("home");
  const { records: sold } = useAppRecords<HomeSaleValues>("home-sales");
  return useMemo(() => {
    const schedule = (payments ?? []).map((row) => row.values).sort((a, b) => a.number - b.number);
    const sales: Sale[] = [...(sold ?? [])].map((row) => ({ id: row.id, ...row.values })).sort((x, y) => y.sold.localeCompare(x.sold));
    return { payments, home: homes?.[0]?.values, sales, salesLoading: !sold, schedule, totals: scheduleTotals(schedule), loading: !payments || !homes };
  }, [payments, homes, sold]);
}

/** The mortgage beside the page: the loan, the house, what it is worth and the payments around today, under tabs. Its page is the whole of it. */
export function useMortgageParts(size: "default" | "compact"): RecordParts | null {
  const { home, sales, salesLoading, schedule, totals } = useMortgage();
  return useMemo(() => {
    if (!home || !schedule.length) return null;
    const term = MORTGAGE.terms.at(-1)!;
    const value = toCents(home.value);
    const at = totals.paid.length;
    const around = schedule.slice(Math.max(0, at - 6), at + 6);
    return {
      title: "Mortgage",
      description: `${INSTITUTIONS[MORTGAGE.lender].name}, ${term.name} at ${term.rate}%`,
      sections: [
        {
          id: "figures",
          tab: "Loan",
          body: recordFacts(size, [
            { term: "Owed", details: `${cad(fromCents(totals.owed))}, after ${at} of ${schedule.length} payments` },
            { term: "Interest paid so far", details: cad(fromCents(totals.interestPaid)) },
            { term: "Principal paid so far", details: cad(fromCents(totals.principalPaid)) },
            { term: "Home equity", details: `${cadRound(value - totals.owed)}, ${Math.round(((value - totals.owed) / value) * 100)}% of the home` },
          ]),
        },
        { id: "loan", title: "The loan", tab: "Loan", body: recordFacts(size, loanFacts(totals)) },
        { id: "house", title: "The house", tab: "House", body: recordFacts(size, houseFacts(home)) },
        { id: "worth", title: "What it is worth", tab: "Value", body: recordFacts(size, worthFacts(home)) },
        { id: "sales", title: "Sold nearby", tab: "Value", body: salesTable(sales, size, salesLoading) },
        {
          id: "schedule",
          title: "Payments around today",
          tab: "Schedule",
          body: (
            <Table
              caption="Payments around today"
              captionHidden
              frameless
              size={size}
              columns={[{ key: "date", header: "Date", rowHeader: true, noWrap: true }, { key: "interest", header: "Interest", align: "end" }, { key: "principal", header: "Principal", align: "end" }, { key: "balance", header: "Owed after", align: "end" }]}
              rows={around.map((row) => ({ id: row.date, cells: { date: `${shortMonth(row.date)}${row.status === "paid" ? "" : " (to come)"}`, interest: cad(row.interest), principal: cad(fromCents(toCents(row.principal) + toCents(row.extra))), balance: cad(row.balance) } }))}
            />
          ),
        },
      ],
    };
  }, [home, sales, salesLoading, schedule, totals, size]);
}

const VIEWS = [
  { value: "payments", label: "Payments" },
  { value: "charts", label: "Amortization" },
] as const;
type View = (typeof VIEWS)[number]["value"];

export function FamilyMortgage() {
  const size = useTemplateDensity();
  const [tableSize, setTableSize] = useTemplateTableSize();
  const { payments, home, sales, schedule, totals, loading } = useMortgage();
  const { paid, interestPaid, principalPaid, owed } = totals;
  const [view, setView] = useState<View>("payments");
  const openRecord = useContext(OpenRecordContext);
  /* Registered, so Rift AI and an agent turn the page as the reader does. */
  useAppControl({ id: "mortgage.view", label: "Mortgage: tab", does: "Which part of the Mortgage page shows: every payment, or the amortization chart of interest and principal by year.", values: VIEWS.map((row) => row.value), value: view, valueLabel: (value) => VIEWS.find((row) => row.value === value)?.label ?? value, set: (next) => setView(next as View) });
  const value = toCents(home?.value ?? "0");
  const equity = value - owed;
  /*
   * One point a year: what the year's payments are made of. The chart marks this year, so what is paid and what is still to come read from one pair of series.
   */
  const thisYear = Number(FAMILY_TODAY.slice(0, 4));
  const years = useMemo(
    () =>
      [...new Set(schedule.map((row) => row.year))].map((year) => {
        const own = schedule.filter((row) => row.year === year);
        const of = (key: "interest" | "principal") => sum(own.map((row) => toCents(row[key]) + (key === "principal" ? toCents(row.extra) : 0))) / 100;
        return { label: String(year), interest: of("interest"), principal: of("principal") };
      }),
    [schedule],
  );
  const rows = useMemo<DataTableRow[]>(() => paymentRows(payments ?? []), [payments]);
  return (
    <>
      {/* The house, the loan and what the home is worth sit beside the page, a press away; the page itself is the payments. */}
      <PageHeader
        title="Mortgage"
        breadcrumbFromBar
        actions={
          <Stack direction="row" gap="200" wrap>
            {home?.valueFrom === "own" ? (
              <AppActionButton action="use-sales-estimate" records={["home"]} label="Use the sales estimate" iconLeft="auto_awesome" size={size} variant="secondary" tone="neutral" />
            ) : (
              <AppActionButton action="update-home-value" records={["home"]} label="Use my own value" iconLeft="edit" size={size} variant="secondary" tone="neutral" />
            )}
            <Button /* reach: control record.panel */ size={size} variant="secondary" tone="neutral" iconLeft="info" onClick={() => openRecord(`${FAMILY_PATH}/accounts/mortgage`)}>
              House and loan
            </Button>
            <IconButton /* reach: control record.panel */ size={size} variant="tertiary" tone="neutral" icon="close_fullscreen" label="Show beside the list" href={minimizedPath(DEBTS_PATH, "accounts", "mortgage")} />
          </Stack>
        }
      />
      <FigureRow label="Key figures">
        <FigureCard label="Owed" caption={`${cad(fromCents(owed))} after ${paid.length} of ${schedule.length} payments`} value={cadRound(owed)} loading={loading} />
        <FigureCard label="Interest paid" caption={`${cad(fromCents(interestPaid))} since ${fullDate(MORTGAGE.firstPayment)}`} value={cadRound(interestPaid)} loading={loading} />
        <FigureCard label="Principal paid" caption={`${cad(fromCents(principalPaid))}, with the lump sum at renewal`} value={cadRound(principalPaid)} loading={loading} />
        <FigureCard label="Home equity" caption={value ? `${Math.round((equity / value) * 100)}% of ${cadRound(value)}, ${home?.valueFrom === "own" ? "the family's own figure" : `from ${sales.length} sales nearby`}` : "The home's value less what is owed"} value={cadRound(equity)} loading={loading} />
      </FigureRow>
      <Tabs /* reach: control mortgage.view */ aria-label="Parts of the mortgage" fullWidthLine size={size} value={view} onValueChange={(next) => setView(next as View)} tabs={VIEWS.map((row) => (row.value === "payments" ? { ...row, count: schedule.length } : { ...row }))} />
      {view === "charts" ? (
      <Panel bordered role="region" aria-label="Interest and principal, by year">
        <CardHead title="Interest and principal" note={`Each year's payments: paid before ${thisYear}, still to come after`} />
        <StackedBarChart bare height={420} loading={loading} data={years} series={[{ dataKey: "interest", label: "Interest" }, { dataKey: "principal", label: "Principal" }]} markers={[{ at: String(thisYear), label: "Today" }]} drawingLabel="Interest and principal, by year" valueFormatter={dollars} yAxisFormatter={short} />
      </Panel>
      ) : null}
      {view === "payments" ? (
        <DataTable
          frameless
          columns={SCHEDULE_COLUMNS}
          rows={rows}
          loading={loading}
          caption="Amortization schedule"
          /* A payment opens beside the page: what it was made of, and the interest paid up to it. */
          rowHref={(row) => besidePath("payments", row.id)}
          defaultPageSize={50}
          columnMenu
          resizableColumns
          phoneLayout="stack"
          size={tableSize}
          onSizeChange={setTableSize}
          toolbar={<TableToolbar /* density: follows its DataTable */ command={SCHEDULE_DESCRIBE.command} labels={{ search: "Search the schedule", commandPlaceholder: SCHEDULE_DESCRIBE.commandPlaceholder }} />}
        />
      ) : null}
    </>
  );
}
