"use client";

/**
 * The family's reports, drawn as the Shop's are: a list of them, and each one
 * as four figures, its charts, then its table. Every figure is worked out here
 * from the app's own records (months, month-spending, holdings), the same
 * records Rift AI and an agent read, so a report and an answer cannot disagree.
 * A month since September is its transactions; an earlier one is the totals
 * the banks keep.
 */

import { useState } from "react";
import Link from "next/link";
import { AppActionButton, useAppRecords } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Banner } from "rift-ds/components/Banner/Banner";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { LineChart } from "rift-ds/components/Chart/LineChart";
import { PieChart } from "rift-ds/components/Chart/PieChart";
import { StackedBarChart } from "rift-ds/components/Chart/StackedBarChart";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Icon } from "rift-ds/components/Icon/Icon";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Table } from "rift-ds/components/Table/Table";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import dates from "@/components/demos/StatsDates.module.css";
import { CardHead } from "@/components/demos/visuals";
import { Under } from "@/components/demos/Under";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { CAR_LOAN, FAMILY_TODAY, SPEND_CATEGORIES } from "@/data/family-ledger";
import { INVEST_ACCOUNT, REPORT_PERIODS, REPORT_SHOWS, monthsIn, type SavedReportValues, type AccountValues, type HoldingValues, type MonthSpendingValues, type MonthValues, type MortgagePaymentValues } from "@/lib/demos/family/features";
import { MORTGAGE_PATH } from "./FamilyDebts";
import { AccountMarked } from "./AccountMark";
import { cad, cadRound, sum, toCents } from "./money";
import { besidePath, minimizedPath } from "./beside";
import { riftCash } from "./choices";
import { FAMILY_REPORTS, REPORTS_PATH } from "./reports";
import { Amount } from "./Amount";
import styles from "./family.module.css";

/* Thousands as "$4K"; anything under two thousand in dollars, so a small report's axis is not all "$0K". */
const short = (value: number) => (Math.abs(value) >= 2000 ? `$${Math.round(value / 1000)}K` : `$${Math.round(value)}`);
const dollars = (value: number) => cad(value.toFixed(2));
const shortDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "UTC" });
const monthName = (month: string, year = false) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-CA", { month: "short", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });
/* A change against a year or a month before, as a card writes it: "+4.2%", which way it went, and whether that is the good way. */
function change(now: number, before: number, moreIsBetter: boolean) {
  if (!before) return {};
  const moved = (now - before) / Math.abs(before);
  return { delta: `${moved >= 0 ? "+" : ""}${(moved * 100).toFixed(1)}%`, trend: moved >= 0 ? ("up" as const) : ("down" as const), better: moved === 0 ? null : moved > 0 === moreIsBetter };
}

/** Every report in one table, each with the figure it leads with, under four of the household's own: the group's page. */
export function FamilyReports() {
  const [size, setSize] = useTemplateTableSize();
  const { records: months } = useAppRecords<MonthValues>("months");
  const { records: holdings } = useAppRecords<HoldingValues>("holdings");
  const { records: mortgage } = useAppRecords<MortgagePaymentValues>("mortgage-payments");
  const { records: car } = useAppRecords<MortgagePaymentValues>("car-loan-payments");
  const { records: saved } = useAppRecords<SavedReportValues>("saved-reports");
  const density = useTemplateDensity();
  const loading = !months || !holdings || !mortgage || !car;
  const rows = [...(months ?? [])].map((row) => row.values).sort((a, b) => a.month.localeCompare(b.month));
  const year = (which: number, key: "income" | "spending" | "kept") => sum(rows.filter((row) => row.year === which).map((row) => toCents(row[key])));
  const latest = rows.at(-1);
  const gain = sum((holdings ?? []).map((row) => toCents(row.values.gain)));
  const interest = (schedule: typeof mortgage) => sum((schedule ?? []).filter((row) => row.values.status === "paid").map((row) => toCents(row.values.interest)));
  const lastFull = rows.at(-2);
  /* What each report leads with, worked out from the records it reads. */
  const headline: Record<string, { figure: string; of: string }> = {
    "year-over-year": { figure: cadRound(year(2026, "kept")), of: `Kept in 2026, ${change(year(2026, "kept"), year(2025, "kept"), true).delta ?? ""} on 2025` },
    "month-to-month": { figure: cadRound(toCents(lastFull?.kept ?? "0")), of: lastFull ? `Kept in ${monthName(lastFull.month, true)}` : "" },
    investments: { figure: cadRound(gain), of: "Gain on what the holdings cost" },
    mortgage: { figure: cad((interest(mortgage) / 100).toFixed(2)), of: "Interest paid so far" },
    "car-loan": { figure: cad((interest(car) / 100).toFixed(2)), of: "Interest paid so far" },
  };
  /* The app's own five, then the ones the family made, newest first. */
  const made: DataTableRow[] = [...(saved ?? [])].reverse().map(({ id, values }) => ({ id, values: { name: values.name, icon: "add_chart", shows: `${labelOf(REPORT_SHOWS, values.shows)}${values.category ? `, ${values.category} alone` : ""}. Made by the family.`, covers: labelOf(REPORT_PERIODS, values.period), figure: "", of: `Made ${shortDay(values.made)}` } }));
  const table: DataTableRow[] = [...FAMILY_REPORTS.map((report) => ({ id: report.id, values: { name: report.title, icon: report.icon, shows: report.description, covers: report.covers, figure: headline[report.id].figure, of: headline[report.id].of } })), ...made];
  const columns: DataTableColumn[] = [
    {
      key: "name",
      header: "Report",
      rowHeader: true,
      minWidth: 170,
      render: (row) => (
        <span className={styles.marked}>
          <span>
            <Icon name={String(row.values.icon)} />
          </span>
          <span>{String(row.values.name)}</span>
        </span>
      ),
    },
    { key: "shows", header: "What it shows", minWidth: 220 },
    { key: "covers", header: "Covers", width: "9rem", minWidth: 120 },
    { key: "figure", header: "Leads with", align: "end", width: "13rem", minWidth: 170, render: (row) => <Under end line={String(row.values.of)}>{String(row.values.figure)}</Under> },
  ];
  return (
    <>
      <PageHeader title="Reports" breadcrumbFromBar actions={<AppActionButton action="create-report" label="New report" iconLeft="add_chart" size={density} variant="primary" />} />
      {/* About the reports themselves, not the money in them: how many there are and what they are worked out from. */}
      <FigureRow label="Key figures">
        <FigureCard label="Reports" caption="Each opens from the table below" value={String(FAMILY_REPORTS.length + (saved?.length ?? 0))} loading={loading} />
        <FigureCard label="Months covered" caption={rows.length ? `${monthName(rows[0].month, true)} to ${monthName(rows.at(-1)!.month, true)}` : ""} value={String(rows.length)} loading={loading} />
        <FigureCard label="Records read" caption="Months, holdings and loan payments" value={(rows.length + (holdings?.length ?? 0) + (mortgage?.length ?? 0) + (car?.length ?? 0)).toLocaleString("en-CA")} loading={loading} />
        <FigureCard label="Up to date as of" caption="When the accounts were last read" value={latest ? shortDay(FAMILY_TODAY) : ""} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={columns}
        rows={table}
        loading={loading}
        caption="Reports"
        /* A row opens its report: one of the app's beside the list, one the family made on its own page. */
        rowHref={(row) => (FAMILY_REPORTS.some((report) => report.id === row.id) ? besidePath("reports", row.id) : `${REPORTS_PATH}/${row.id}`)}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={size}
        onSizeChange={setSize}
        toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search reports" }} />}
      />
    </>
  );
}

export function FamilyReport({ id }: { id: string }) {
  const size = useTemplateDensity();
  const report = FAMILY_REPORTS.find((row) => row.id === id);
  const { records: months, error } = useAppRecords<MonthValues>("months");
  const { records: spending } = useAppRecords<MonthSpendingValues>("month-spending");
  const { records: holdings } = useAppRecords<HoldingValues>("holdings");
  if (!report) return <SavedReport id={id} />;
  const rows = [...(months ?? [])].map((row) => row.values).sort((a, b) => a.month.localeCompare(b.month));
  return (
    <>
      <PageHeader title={report.title} breadcrumbFromBar actions={<IconButton /* reach: control record.panel */ size={size} variant="tertiary" tone="neutral" icon="close_fullscreen" label="Show beside the list" href={minimizedPath(REPORTS_PATH, "reports", id)} />} />
      {error ? <Banner variant="error" title={error} /> : null}
      {id === "year-over-year" ? <YearOverYear months={rows} spending={(spending ?? []).map((row) => row.values)} loading={!months || !spending} /> : null}
      {id === "month-to-month" ? <MonthToMonth months={rows} loading={!months} /> : null}
      {id === "mortgage" ? <LoanReport kind="mortgage-payments" name="mortgage" more={{ href: MORTGAGE_PATH, label: "The house and every payment" }} /> : null}
      {id === "car-loan" ? <LoanReport kind="car-loan-payments" name={`loan on the ${CAR_LOAN.car}`} /> : null}
      {id === "investments" ? <Investments months={rows} holdings={(holdings ?? []).map((row) => ({ ...row.values, id: row.id }))} loading={!months || !holdings} /> : null}
    </>
  );
}

const labelOf = (rows: readonly { value: string; label: string }[], value: string) => rows.find((row) => row.value === value)?.label ?? value;

/* A report the family made (create-report): its settings are the record, and every figure is worked out here from the months on file. */
function SavedReport({ id }: { id: string }) {
  const size = useTemplateDensity();
  const { records: saved, error } = useAppRecords<SavedReportValues>("saved-reports");
  const { records: months } = useAppRecords<MonthValues>("months");
  const { records: spending } = useAppRecords<MonthSpendingValues>("month-spending");
  const found = saved?.find((row) => row.id === id);
  if (saved && !found) return <EmptyState size={size} icon="analytics" title="That report is not here" description="Pick one from Reports, or make a new one there." />;
  const loading = !found || !months || !spending;
  const report = found?.values;
  const all = (months ?? []).map((row) => row.values).sort((a, b) => a.month.localeCompare(b.month));
  const covered = report ? monthsIn(report.period, all.map((row) => row.month)) : [];
  const inPeriod = new Set(covered);
  const spent = (spending ?? []).map((row) => row.values).filter((row) => inPeriod.has(row.month) && (!report?.category || row.category === report.category));
  const byCategory = report?.shows === "spending-by-category" && !report.category;
  /* One row a bar or a point: a category's total over the period, or a month's figure. */
  const rows: { label: string; cents: number }[] = !report
    ? []
    : byCategory
      ? SPEND_CATEGORIES.map((category) => ({ label: category as string, cents: sum(spent.filter((row) => row.category === category).map((row) => toCents(row.amount))) })).filter((row) => row.cents !== 0).sort((a, b) => b.cents - a.cents)
      : covered.map((month) => {
          const of = all.find((row) => row.month === month)!;
          const cents = report.shows.startsWith("spending") ? (report.category ? sum(spent.filter((row) => row.month === month).map((row) => toCents(row.amount))) : toCents(of.spending)) : report.shows === "income" ? toCents(of.income) : report.shows === "kept" ? toCents(of.kept) : toCents(of.netWorth);
          return { label: monthName(month, covered.length > 12 || report.period === "all"), cents };
        });
  const total = sum(rows.map((row) => row.cents));
  const top = [...rows].sort((a, b) => b.cents - a.cents)[0];
  const what = report ? `${report.category ? `${report.category}: ` : ""}${labelOf(REPORT_SHOWS, report.shows)}` : "";
  const span = covered.length ? `${monthName(covered[0], true)}${covered.length > 1 ? ` to ${monthName(covered.at(-1)!, true)}` : ""}` : "";
  const worth = report?.shows === "net-worth";
  const chart = rows.map((row) => ({ label: row.label, value: row.cents / 100 }));
  return (
    <>
      <PageHeader
        title={report?.name ?? "Report"}
        breadcrumbFromBar
        actions={found ? <AppActionButton action="delete-report" records={[id]} label="Delete report" iconLeft="delete" size={size} variant="secondary" tone="neutral" /> : undefined}
      />
      {error ? <Banner variant="error" title={error} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label={worth ? "Latest" : "Total"} caption={worth ? `Net worth at the end of ${rows.at(-1)?.label ?? ""}` : what} value={cadRound(worth ? (rows.at(-1)?.cents ?? 0) : total)} loading={loading} />
        <FigureCard label={byCategory ? "Largest category" : "Highest month"} caption={top ? cadRound(top.cents) : ""} value={top?.label ?? ""} loading={loading} />
        <FigureCard label={byCategory ? "Categories" : "Months"} caption={span} value={String(rows.length)} loading={loading} />
        <FigureCard label={worth ? "Change" : "Average"} caption={worth ? "First month to last" : byCategory ? "A category" : "A month"} value={cadRound(worth ? (rows.at(-1)?.cents ?? 0) - (rows[0]?.cents ?? 0) : rows.length ? Math.round(total / rows.length) : 0)} loading={loading} />
      </FigureRow>
      <Panel bordered role="region" aria-label={what}>
        <CardHead title={what} note={report ? labelOf(REPORT_PERIODS, report.period) : ""} />
        {byCategory || rows.length < 3 ? (
          <BarChart bare height={300} loading={loading} data={chart} xKey="label" yKey="value" drawingLabel={`${what}, ${span}`} valueFormatter={dollars} yAxisFormatter={short} />
        ) : (
          <LineChart bare height={300} loading={loading} data={chart} series={[{ dataKey: "value", label: what }]} drawingLabel={`${what}, ${span}`} valueFormatter={dollars} yAxisFormatter={short} />
        )}
      </Panel>
      <Table
        caption={what}
        captionHidden
        frameless
        size={size}
        loading={loading}
        columns={[{ key: "label", header: byCategory ? "Category" : "Month", rowHeader: true }, { key: "amount", header: "Amount", align: "end" }, ...(worth ? [] : [{ key: "share", header: "Share of the total", align: "end" as const }])]}
        rows={rows.map((row) => ({ id: row.label, cells: { label: row.label, amount: cadRound(row.cents), share: total ? `${Math.round((row.cents / total) * 100)}%` : "" } }))}
      />
    </>
  );
}

const MEASURES = [
  { value: "spending", label: "Money out" },
  { value: "income", label: "Money in" },
  { value: "kept", label: "Kept" },
] as const;
type Measure = (typeof MEASURES)[number]["value"];

function YearOverYear({ months, spending, loading }: { months: MonthValues[]; spending: MonthSpendingValues[]; loading: boolean }) {
  const size = useTemplateDensity();
  const [measure, setMeasure] = useState<Measure>("spending");
  useAppControl({ id: "reports.measure", label: "Year over year: measure", does: "Which figure the Year over year chart compares month by month.", values: MEASURES.map(({ value }) => value), value: measure, valueLabel: (value) => MEASURES.find((row) => row.value === value)?.label ?? value, set: (next) => setMeasure(next as Measure) });
  const of = (year: number, key: "income" | "spending" | "kept") => sum(months.filter((row) => row.year === year).map((row) => toCents(row[key])));
  const closing = (year: number) => toCents(months.filter((row) => row.year === year).at(-1)?.netWorth ?? "0");
  const chart = Array.from({ length: 12 }, (_, index) => {
    const at = (year: number) => months.find((row) => row.month === `${year}-${String(index + 1).padStart(2, "0")}`);
    return { label: monthName(`2026-${String(index + 1).padStart(2, "0")}`), y2025: toCents(at(2025)?.[measure] ?? "0") / 100, y2026: toCents(at(2026)?.[measure] ?? "0") / 100 };
  });
  const byCategory = SPEND_CATEGORIES.map((category) => {
    const year = (which: number) => sum(spending.filter((row) => row.year === which && row.category === category).map((row) => toCents(row.amount)));
    return { category, before: year(2025), now: year(2026) };
  }).filter((row) => row.before || row.now);
  return (
    <>
      <FigureRow label="Key figures">
        <FigureCard label="Money in" caption="2026 to December 15, against 2025" value={cadRound(of(2026, "income"))} loading={loading} {...change(of(2026, "income"), of(2025, "income"), true)} />
        <FigureCard label="Money out" caption="2026 to December 15, against 2025" value={cadRound(of(2026, "spending"))} loading={loading} {...change(of(2026, "spending"), of(2025, "spending"), false)} />
        <FigureCard label="Kept" caption="Money in less money out" value={cadRound(of(2026, "kept"))} loading={loading} {...change(of(2026, "kept"), of(2025, "kept"), true)} />
        <FigureCard label="Net worth" caption="Today, against the end of 2025" value={cadRound(closing(2026))} loading={loading} {...change(closing(2026), closing(2025), true)} />
      </FigureRow>
      <Panel bordered role="region" aria-label="2026 against 2025, by month">
        <div className={styles.cardBar}>
          <CardHead title={`${MEASURES.find((row) => row.value === measure)!.label}, by month`} note="2026 against 2025" />
          <Dropdown /* reach: control reports.measure */ aria-label="Measure" className={dates.dates} size={size} options={[...MEASURES]} value={measure} onValueChange={(next) => setMeasure(next as Measure)} />
        </div>
        <StackedBarChart bare stacked={false} height={300} loading={loading} data={chart} series={[{ dataKey: "y2025", label: "2025" }, { dataKey: "y2026", label: "2026" }]} drawingLabel="2026 against 2025, by month" valueFormatter={dollars} yAxisFormatter={short} />
      </Panel>
      <Table
        caption="Spending by category, 2026 against 2025"
        captionHidden
        frameless
        size={size}
        loading={loading}
        columns={[{ key: "category", header: "Category", rowHeader: true }, { key: "before", header: "2025", align: "end" }, { key: "now", header: "2026", align: "end" }, { key: "moved", header: "Change", align: "end" }, { key: "share", header: "%", align: "end" }]}
        rows={[
          ...byCategory.map(({ category, before, now }) => ({ id: category, cells: { category, before: cadRound(before), now: cadRound(now), moved: <Amount round cents={now - before} />, share: change(now, before, false).delta ?? "" } })),
          { id: "total", variant: "total" as const, cells: { category: "All spending", before: cadRound(of(2025, "spending")), now: cadRound(of(2026, "spending")), moved: <Amount round cents={of(2026, "spending") - of(2025, "spending")} />, share: change(of(2026, "spending"), of(2025, "spending"), false).delta ?? "" } },
        ]}
      />
    </>
  );
}

function MonthToMonth({ months, loading }: { months: MonthValues[]; loading: boolean }) {
  const size = useTemplateDensity();
  const last = months.slice(-12);
  const [latest, before] = [last.at(-2), last.at(-3)];
  const chart = last.map((row) => ({ label: monthName(row.month), in: toCents(row.income) / 100, out: toCents(row.spending) / 100, worth: toCents(row.netWorth) / 100 }));
  const figure = (key: "income" | "spending" | "kept" | "netWorth", more: boolean) => (latest && before ? change(toCents(latest[key]), toCents(before[key]), more) : {});
  const named = latest ? monthName(latest.month, true) : "";
  return (
    <>
      <FigureRow label="Key figures">
        <FigureCard label="Money in" caption={`${named}, against the month before`} value={cadRound(toCents(latest?.income ?? "0"))} loading={loading} {...figure("income", true)} />
        <FigureCard label="Money out" caption={`${named}, against the month before`} value={cadRound(toCents(latest?.spending ?? "0"))} loading={loading} {...figure("spending", false)} />
        <FigureCard label="Kept" caption="Money in less money out" value={cadRound(toCents(latest?.kept ?? "0"))} loading={loading} {...figure("kept", true)} />
        <FigureCard label="Net worth" caption={`At the end of ${named}`} value={cadRound(toCents(latest?.netWorth ?? "0"))} loading={loading} {...figure("netWorth", true)} />
      </FigureRow>
      <Grid columns={2} minColumnWidth="22rem">
        <Panel bordered role="region" aria-label="Money in and out, by month">
          <CardHead title="Money in and out" note="Last 12 months" />
          <StackedBarChart bare stacked={false} height={280} loading={loading} data={chart} series={[{ dataKey: "in", label: "Money in" }, { dataKey: "out", label: "Money out" }]} drawingLabel="Money in and out, by month" valueFormatter={dollars} yAxisFormatter={short} />
        </Panel>
        <Panel bordered role="region" aria-label="Net worth at each month's end">
          <CardHead title="Net worth" note="At each month's end" />
          <LineChart bare height={280} loading={loading} data={chart} series={[{ dataKey: "worth", label: "Net worth" }]} drawingLabel="Net worth at each month's end" valueFormatter={dollars} yAxisFormatter={short} />
        </Panel>
      </Grid>
      <Table
        caption="The last twelve months"
        captionHidden
        frameless
        size={size}
        loading={loading}
        columns={[{ key: "month", header: "Month", rowHeader: true }, { key: "in", header: "Money in", align: "end" }, { key: "out", header: "Money out", align: "end" }, { key: "kept", header: "Kept", align: "end" }, { key: "worth", header: "Net worth", align: "end" }, { key: "moved", header: "Change", align: "end" }]}
        rows={[...last].reverse().map((row) => {
          const earlier = months[months.indexOf(row) - 1];
          return { id: row.month, cells: { month: `${monthName(row.month, true)}${row.partial ? ", so far" : ""}`, in: cadRound(toCents(row.income)), out: cadRound(toCents(row.spending)), kept: <Amount round cents={toCents(row.kept)} />, worth: cadRound(toCents(row.netWorth)), moved: earlier ? <Amount round cents={toCents(row.netWorth) - toCents(earlier.netWorth)} /> : "" } };
        })}
      />
    </>
  );
}

function Investments({ months, holdings, loading }: { months: MonthValues[]; holdings: (HoldingValues & { id: string })[]; loading: boolean }) {
  const size = useTemplateDensity();
  const { records: accounts } = useAppRecords<AccountValues>("accounts");
  /* A purchase is paid for from a Rift chequing or savings account this person controls. */
  const buyFrom = riftCash(accounts);
  const [value, cost] = [sum(holdings.map((row) => toCents(row.value))), sum(holdings.map((row) => toCents(row.cost)))];
  const funds = [...new Set(holdings.map((row) => row.fund))].map((fund) => ({ name: fund, value: sum(holdings.filter((row) => row.fund === fund).map((row) => toCents(row.value))) / 100 })).sort((a, b) => b.value - a.value);
  const yearAgo = months.at(-13);
  const chart = months.map((row) => ({ label: monthName(row.month, row.month.endsWith("-01")), invested: toCents(row.invested) / 100 }));
  return (
    <>
      <FigureRow label="Key figures">
        <FigureCard label="Value" caption="Every holding, at today's prices" value={cadRound(value)} loading={loading} />
        <FigureCard label="Cost" caption="What the units cost to buy" value={cadRound(cost)} loading={loading} />
        <FigureCard label="Gain" caption="Value less cost" value={cadRound(value - cost)} loading={loading} {...(cost ? { delta: `+${(((value - cost) / cost) * 100).toFixed(1)}%`, trend: "up" as const, better: true } : {})} />
        <FigureCard label="Against a year ago" caption="Invested balance, contributions included" value={cadRound(toCents(months.at(-1)?.invested ?? "0") - toCents(yearAgo?.invested ?? "0"))} loading={loading} {...(yearAgo ? change(toCents(months.at(-1)!.invested), toCents(yearAgo.invested), true) : {})} />
      </FigureRow>
      <Grid columns={2} minColumnWidth="22rem">
        <Panel bordered role="region" aria-label="Invested balance by month">
          <CardHead title="Invested" note="At each month's end, 2025 and 2026" />
          <LineChart bare height={280} loading={loading} data={chart} series={[{ dataKey: "invested", label: "Invested" }]} drawingLabel="Invested balance by month" valueFormatter={dollars} yAxisFormatter={short} />
        </Panel>
        <Panel bordered role="region" aria-label="Holdings by fund">
          <CardHead title="By fund" note="Share of today's value" />
          <PieChart bare height={280} innerRadius="60%" loading={loading} data={funds} valueFormatter={dollars} />
        </Panel>
      </Grid>
      {/* Buying and selling are the app's own actions, on what Rift itself holds: the Rift Invest TFSA. A holding at another brokerage is read here and traded there. */}
      <div className={styles.cardBar}>
        <CardHead title="Holdings" note="Buy into the Rift Invest TFSA; sell what it holds" />
        {buyFrom.length ? <AppActionButton action="buy-investment" records={[buyFrom[0].value]} recordChoice={{ label: "Pay from", options: buyFrom }} label="Buy" iconLeft="add" size={size} variant="primary" /> : null}
      </div>
      <Table
        caption="Holdings"
        captionHidden
        frameless
        size={size}
        loading={loading}
        columns={[{ key: "fund", header: "Fund", rowHeader: true }, { key: "account", header: "Account" }, { key: "units", header: "Units", align: "end" }, { key: "price", header: "Price", align: "end" }, { key: "value", header: "Value", align: "end" }, { key: "gain", header: "Gain", align: "end" }, { key: "sell", header: "", align: "end" }]}
        rows={[
          ...holdings.map((row, index) => ({ id: `${row.symbol}-${row.account}-${index}`, cells: { sell: row.account === INVEST_ACCOUNT ? <AppActionButton action="sell-investment" records={[row.id]} label="Sell" size="compact" /* density: compact by design, a button inside a table row */ variant="secondary" tone="neutral" /> : "", fund: `${row.fund} (${row.symbol})`, account: <AccountMarked account={row.account}>{row.accountName}</AccountMarked>, units: row.units.toLocaleString("en-CA"), price: cad(row.price), value: cadRound(toCents(row.value)), gain: <Amount round cents={toCents(row.gain)} /> } })),
          { id: "total", variant: "total" as const, cells: { sell: "", fund: "All holdings", account: "", units: "", price: "", value: cadRound(value), gain: <Amount round cents={value - cost} /> } },
        ]}
      />
    </>
  );
}

/** A loan year by year, from its schedule: what each year paid, how much of that was interest, and what was owed at its end. Years still to come run at today's rate. */
function LoanReport({ kind, name, more }: { kind: "mortgage-payments" | "car-loan-payments"; name: string; more?: { href: string; label: string } }) {
  const size = useTemplateDensity();
  const { records } = useAppRecords<MortgagePaymentValues>(kind);
  const loading = !records;
  const schedule = [...(records ?? [])].map((row) => row.values).sort((a, b) => a.number - b.number);
  const paid = schedule.filter((row) => row.status === "paid");
  const total = (rows: MortgagePaymentValues[], key: "payment" | "interest" | "principal" | "extra") => sum(rows.map((row) => toCents(row[key])));
  /* The year of the last payment made: the ledger's own today, never the clock's. */
  const thisYear = Number(paid.at(-1)?.date.slice(0, 4) ?? 0);
  const years = [...new Set(schedule.map((row) => row.year))].map((year) => {
    const own = schedule.filter((row) => row.year === year);
    return { year, count: own.length, paid: total(own, "payment") + total(own, "extra"), interest: total(own, "interest"), principal: total(own, "principal") + total(own, "extra"), extra: total(own, "extra"), owed: toCents(own.at(-1)!.balance), toCome: own.every((row) => row.status === "scheduled") };
  });
  const ends = schedule.at(-1)?.date;
  const written = (date?: string) => (date ? new Date(`${date}T00:00:00Z`).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }) : "");
  return (
    <>
      <FigureRow label="Key figures">
        <FigureCard label="Owed" caption={`On the ${name}, after ${paid.length} of ${schedule.length} payments`} value={cad((toCents(paid.at(-1)?.balance ?? "0") / 100).toFixed(2))} loading={loading} />
        <FigureCard label="Interest paid so far" caption={`Since ${written(schedule[0]?.date)}, to the cent`} value={cad((total(paid, "interest") / 100).toFixed(2))} loading={loading} />
        <FigureCard label={`Interest in ${thisYear}`} caption="Of the payments made this year" value={cad((total(paid.filter((row) => row.year === thisYear), "interest") / 100).toFixed(2))} loading={loading} />
        <FigureCard label="Interest still to come" caption={`At today's rate, to ${written(ends)}`} value={cad((total(schedule.filter((row) => row.status === "scheduled"), "interest") / 100).toFixed(2))} loading={loading} />
      </FigureRow>
      <Panel bordered role="region" aria-label="Interest and principal, by year">
        <div className={styles.cardBar}>
          <CardHead title="Interest and principal" note="What each year's payments are made of" />
          {more ? <Link href={more.href}>{more.label}</Link> : null}
        </div>
        <StackedBarChart bare height={300} loading={loading} data={years.map((row) => ({ label: String(row.year), interest: row.interest / 100, principal: row.principal / 100 }))} series={[{ dataKey: "interest", label: "Interest" }, { dataKey: "principal", label: "Principal" }]} drawingLabel="Interest and principal, by year" valueFormatter={dollars} yAxisFormatter={short} />
      </Panel>
      <Table
        caption="The loan, year by year"
        captionHidden
        frameless
        size={size}
        loading={loading}
        columns={[{ key: "year", header: "Year", rowHeader: true }, { key: "count", header: "Payments", align: "end" }, { key: "paid", header: "Paid", align: "end" }, { key: "interest", header: "Interest", align: "end" }, { key: "principal", header: "Principal", align: "end" }, { key: "owed", header: "Owed at year end", align: "end" }]}
        rows={[
          ...years.map((row) => ({ id: String(row.year), cells: { year: `${row.year}${row.toCome ? ", to come" : ""}`, count: String(row.count), paid: cad((row.paid / 100).toFixed(2)), interest: cad((row.interest / 100).toFixed(2)), principal: cad((row.principal / 100).toFixed(2)), owed: cad((row.owed / 100).toFixed(2)) } })),
          { id: "total", variant: "total" as const, cells: { year: "The whole loan", count: String(schedule.length), paid: cad(((total(schedule, "payment") + total(schedule, "extra")) / 100).toFixed(2)), interest: cad((total(schedule, "interest") / 100).toFixed(2)), principal: cad(((total(schedule, "principal") + total(schedule, "extra")) / 100).toFixed(2)), owed: cad("0.00") } },
        ]}
      />
    </>
  );
}
