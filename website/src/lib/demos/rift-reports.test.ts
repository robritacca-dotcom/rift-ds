import { describe, expect, it } from "vitest";
import { matchesDataTableFilter } from "rift-ds/components/DataTable/filters";
import { computeKpis } from "@/data/merchant-sales";
import { ledgerRows } from "@/data/order-ledger";
import { STATS_PERIODS } from "./periods";
import { layEdits } from "./rift-catalogue";
import { isSpending, moneyBehind } from "./rift-money";
import { accountSummary, storefrontSummary } from "./rollups";
import { GROUP_IDS, MEASURE_IDS, NONE, REPORT_DEFAULTS, REPORT_IDS, readReport, reportName, reportProblems, reportSettings, spreadMeasures, writeReport, type ReportKind } from "./report-settings";
import { cellText, reportCsv, reportText, runReport, type ReportResult } from "./rift-reports";

/*
 * The reports' promises: what a total says is what its lines add up to, every
 * figure agrees with the page that already shows it, a line opens exactly the
 * orders it counts, and nothing it is given can make it throw.
 */

const rows = ledgerRows();
const near = (a: number, b: number, within = 1) => expect(Math.abs(a - b), `${a} against ${b}`).toBeLessThanOrEqual(within);
const row = (report: ReportResult, id: string) => report.rows.find((each) => each.id === id)!;
const value = (report: ReportResult, id: string, column = "now") => row(report, id).values[column] as number;
const matching = (filters: NonNullable<ReportResult["rows"][number]["filters"]>) => rows.filter(({ values }) => filters.every((filter) => matchesDataTableFilter(filter, values[filter.column] as never)));

describe("the seeded reports", () => {
  it.each(REPORT_IDS)("%s has lines, a total, figures and a chart", (report) => {
    const result = runReport(rows, { report });
    expect(result.empty).toBe(false);
    expect(result.rows.some(({ kind }) => kind === "total")).toBe(true);
    expect(result.figures.length).toBeGreaterThanOrEqual(3);
    expect(result.figures.length).toBeLessThanOrEqual(4);
    expect(result.chart?.data.length).toBeGreaterThan(1);
    expect(new Set(result.rows.map(({ id }) => id)).size).toBe(result.rows.length);
    expect(reportText(result)).not.toMatch(/NaN|undefined|Infinity/);
  });

  it("works for every date and comparison", () => {
    for (const report of REPORT_IDS)
      for (const { id: dates } of STATS_PERIODS)
        for (const compare of ["none", "before", "year"]) {
          const text = reportText(runReport(rows, { report, dates, compare }));
          expect(text, `${report} ${dates} ${compare}`).not.toMatch(/NaN|undefined|Infinity/);
        }
  }, 30_000);
});

describe("profit and loss", () => {
  const report = runReport(rows, { report: "profit-and-loss", dates: "3-months" });

  it("adds up, line by line and month by month", () => {
    for (const column of report.columns.filter(({ format }) => format === "money").map(({ key }) => key)) {
      const at = (id: string) => value(report, id, column);
      near(at("gross") + at("discounts") + at("refunds"), at("net"), 0.02);
      near(at("net") + at("cost"), at("profit"), 0.02);
      near(report.rows.filter(({ id }) => id.startsWith("spent-")).reduce((sum, { values }) => sum + (values[column] as number), 0), at("operating"), 0.02);
      near(at("profit") + at("fees") + at("shipping") + at("operating"), at("left"), 0.02);
    }
    for (const { id, values } of report.rows) near(report.columns.filter(({ key }) => key.startsWith("20")).reduce((sum, { key }) => sum + (values[key] as number), 0), values.now as number, 0.05), expect(id).toBeTruthy();
  });

  it("agrees with the Dashboard's net revenue, before refunds, and the accounts' spending", () => {
    const month = runReport(rows, { report: "profit-and-loss", dates: "this-month" });
    const revenue = computeKpis(rows).find(({ label }) => label === "Net revenue")!.value;
    expect(revenue).toContain(((value(month, "net") - value(month, "refunds")) / 1e6).toFixed(1));
    /* Everything the Accounts section says went out, less what the statement counts from the orders and what comes after profit. */
    const out = Number(accountSummary(rows, STATS_PERIODS[0]).spent.value.replace(/[$,]/g, ""));
    const connected = accountSummary(rows).accounts.map(({ name }) => name);
    const elsewhere = moneyBehind(rows).movements.filter((one) => isSpending(one) && one.date.startsWith("2026-10") && connected.includes(one.account) && ["Stock", "Shipping", "Refund", "Taxes"].includes(one.category)).reduce((sum, { amount }) => sum - amount, 0);
    const spent = out - elsewhere;
    near(-value(month, "operating"), spent, 1);
  });

  it("stops before the running costs once it is filtered, and says so", () => {
    const furniture = runReport(rows, { report: "profit-and-loss", category: "Furniture" });
    expect(row(furniture, "operating")).toBeUndefined();
    expect(row(furniture, "left").label).toBe("Left after fees and shipping");
    expect(furniture.notes.join(" ")).toContain("whole business");
  });
});

describe("receivables aging", () => {
  it("splits what is owed without losing any, and calls nothing overdue current", () => {
    const report = runReport(rows, { report: "receivables-aging" });
    const total = row(report, "total").values;
    near(["current", "to-30", "to-60", "to-90", "over-90"].reduce((sum, key) => sum + (total[key] as number), 0), total.owed as number, 0.05);
    near(report.rows.filter(({ kind, id }) => kind === "line" && id !== "share").reduce((sum, { values }) => sum + (values.owed as number), 0), total.owed as number, 1);
    const unpaid = rows.filter(({ values }) => ["Pending", "Overdue", "Failed"].includes(String(values.payment)) && values.status !== "Cancelled");
    near(unpaid.reduce((sum, { values }) => sum + Number(values.netRevenue), 0), total.owed as number, 1);
    const late = report.figures.find(({ label }) => label === "Past due")!.value!;
    expect(late).toBeGreaterThanOrEqual(unpaid.filter(({ values }) => values.payment === "Overdue").reduce((sum, { values }) => sum + Number(values.netRevenue), 0) - 1);
  });

  it("moves with a customer's terms and an order paid back", () => {
    const report = runReport(rows, { report: "receivables-aging" });
    const customer = report.rows.find(({ values }) => (values.current as number) > 0)!;
    const sooner = runReport(layEdits([...rows], { [customer.id]: { terms: "Due on receipt" } }), { report: "receivables-aging" });
    expect(row(sooner, customer.id).values.current as number).toBeLessThanOrEqual(customer.values.current as number);
    near(row(sooner, "total").values.owed as number, row(report, "total").values.owed as number, 0.05);
  });
});

describe("grouped reports", () => {
  it("keeps the storefronts' own figures: revenue less refunds, and the same fees", () => {
    const report = runReport(rows, { report: "sales-by-storefront", dates: "this-month" });
    const summary = storefrontSummary(rows, STATS_PERIODS[0]);
    const fees = report.rows.filter(({ kind }) => kind === "line").reduce((sum, { values }) => sum + (values.fees as number), 0);
    near(fees, summary.each.reduce((sum, one) => sum + one.fees, 0), 5);
    expect(row(report, "direct-sales").values.fees).toBe(0);
  });

  it("adds every group up to the same total, whatever it is grouped by", () => {
    const totals = GROUP_IDS.map((group) => runReport(rows, { group, measure: "net-sales" }));
    for (const report of totals) {
      near(report.rows.filter(({ kind }) => kind !== "total").reduce((sum, { values }) => sum + (values["net-sales"] as number), 0), row(report, "total").values["net-sales"] as number, 1);
      near(row(report, "total").values["net-sales"] as number, row(totals[0], "total").values["net-sales"] as number, 1);
    }
  });

  it("never averages a rate: a heading's margin is its orders' own", () => {
    const report = runReport(rows, { report: "sales-by-product", dates: "this-month" });
    const heading = report.rows.find(({ kind }) => kind === "heading")!;
    const orders = matching(heading.filters!).filter(({ values }) => values.payment !== "Refunded");
    const net = orders.reduce((sum, { values }) => sum + Number(values.netRevenue), 0);
    near(heading.values.margin as number, ((net - orders.reduce((sum, { values }) => sum + Number(values.cost), 0)) / net) * 100, 0.01);
  });

  it("opens exactly the orders a line counts", () => {
    for (const settings of [{ report: "sales-by-storefront" }, { group: "storefront", measure: "orders", storefront: ["TikTok Shop", "Instagram"] }, { group: "category", measure: "orders", storefront: ["eBay", "Direct sales"] }, { group: "month", measure: "orders", product: ["Work boots", "Hi-vis vest"] }, { group: "month", then: "region", measure: "orders", storefront: "Direct sales" }, { group: "customer", measure: "orders", segment: "Enterprise" }]) {
      const report = runReport(rows, { ...settings });
      const column = "orders";
      for (const line of report.rows.filter(({ filters }) => filters).slice(0, 12)) expect(matching(line.filters!).length, line.label).toBe(line.values[column]);
    }
  });

  it("lines a comparison by month up by its place", () => {
    const report = runReport(rows, { group: "month", measure: "orders", dates: "3-months", compare: "year" });
    expect(report.rows.filter(({ kind }) => kind === "line").map(({ label }) => label)).toEqual(["Aug 2026", "Sep 2026", "Oct 2026"]);
    expect(value(report, "2026-10", "before")).toBe(rows.filter(({ values }) => String(values.placedOn).startsWith("2025-10") && values.status !== "Cancelled").length);
  });

  it("holds every measure by every group", () => {
    for (const measure of MEASURE_IDS) for (const group of GROUP_IDS) expect(reportText(runReport(rows, { measure, group, dates: "this-month", compare: "before" })), `${measure} by ${group}`).not.toMatch(/NaN|undefined|Infinity/);
  }, 60_000);

  it("says so when nothing matches", () => {
    const cancelled = rows.map((each) => ({ ...each, values: { ...each.values, status: "Cancelled" } }));
    for (const report of [...REPORT_IDS, "custom"] as const) {
      const result = runReport(cancelled, { report });
      expect(result.empty).toBe(true);
      expect(result.chart).toBeNull();
      expect(reportText(result)).toContain("nothing in it");
    }
  });
});

describe("a report's settings", () => {
  it("come back from the line that writes them", () => {
    for (const given of [...REPORT_IDS.map((report) => ({ report })), { measure: "units", group: "region", then: "month", storefront: ["eBay", "Direct sales"], dates: "12-months", naming: "dated" }, { measure: "net-sales" }, {}]) {
      const settings = reportSettings(given);
      expect(readReport(writeReport(settings))).toEqual({ settings });
    }
  });

  it("refuses what is not a choice, and a fixed report's lines", () => {
    expect(reportProblems({ measure: "ebitda" })).toHaveLength(1);
    expect(reportProblems({ report: "profit-and-loss", group: "region" })).toHaveLength(1);
    expect(reportProblems({ report: "receivables-aging", dates: "this-month" })).toHaveLength(1);
    expect(reportProblems({ colour: "red" })).toHaveLength(1);
    expect(reportProblems({ report: "returns", dates: "this-year", category: "Apparel" })).toEqual([]);
    expect(readReport("nonsense")).toHaveProperty("problems");
    /* A name goes last and may hold what separates the settings; one that is not a name is refused. */
    const named = reportSettings({ group: "region", measure: "net-sales" });
    expect(readReport(writeReport(named, "Q4; net=gross & naming=x"))).toEqual({ settings: named, name: "Q4; net=gross & naming=x" });
    expect(readReport("report=returns; name=<b>x</b>")).toHaveProperty("problems");
    expect(readReport("name=Board pack")).toHaveProperty("problems");
    expect(readReport("")).toHaveProperty("problems");
  });

  it("name what they narrow to, and their dates only when asked", () => {
    expect(reportName(reportSettings({ report: "sales-by-product", category: "Furniture" }))).toBe("Sales by product, Furniture");
    expect(reportName(reportSettings({ measure: "net-sales", group: "region", then: "month", storefront: "eBay", naming: "dated" }))).toBe("Net sales by region and month, eBay, last 3 months");
  });

  it("take several of a filter, and hold only those", () => {
    const settings = reportSettings({ group: "storefront", measure: "net-sales", storefront: ["Instagram", "TikTok Shop"] });
    expect(settings.storefront).toEqual(["TikTok Shop", "Instagram"]);
    expect(reportName(settings)).toBe("Net sales by storefront, TikTok Shop and Instagram");
    expect(runReport(rows, settings).rows.filter(({ kind }) => kind === "line").map(({ label }) => label).sort()).toEqual(["Instagram", "TikTok Shop"]);
    /* One value, or a line of them, reads the same: what an older save or a control holds. */
    expect(reportSettings({ storefront: "TikTok Shop, Instagram" }).storefront).toEqual(settings.storefront);
    expect(reportSettings({ storefront: "eBay" }).storefront).toEqual(["eBay"]);
    expect(reportName(reportSettings({ report: "returns", category: ["Apparel", "Software", "Grocery", "Industrial"] }))).toBe("Returns, 4 categories");
    expect(reportProblems({ storefront: ["Etsy"] })).toHaveLength(1);
    expect(reportProblems({ storefront: ["all", "eBay"] })).toHaveLength(1);
  });

  it("drop what makes no sense together", () => {
    expect(reportSettings({ group: "region", then: "region" }).then).toBe(NONE);
    expect(reportSettings({ report: "receivables-aging", compare: "year" }).compare).toBe(NONE);
    expect(reportSettings({ report: "bogus", measure: 4, dates: "never" })).toEqual(REPORT_DEFAULTS["custom" as ReportKind]);
  });
});

describe("a report as a file and as words", () => {
  it("writes numbers a spreadsheet can add, and nothing it would run", () => {
    const csv = reportCsv(runReport(rows, { report: "profit-and-loss" }));
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe("Profit and loss");
    expect(lines.find((line) => line.startsWith("Gross sales"))).toMatch(/^Gross sales(,-?\d+(\.\d+)?)+$/);
    expect(lines.some((line) => /^[=+@]/.test(line))).toBe(false);
  });

  it("writes a cell as a person reads it", () => {
    expect(cellText(-1234.5, "money")).toBe("−$1,235");
    expect(cellText(-0.2, "money")).toBe("$0");
    expect(cellText(12.34, "change")).toBe("+12.3%");
    expect(cellText(null, "percent")).toBe("–");
  });
});

describe("a report as its settings", () => {
  it("spreads a list of measures over the four places, once each, and clears the rest", () => {
    expect(spreadMeasures({ measures: ["margin", "margin", "orders"], group: "region" })).toEqual({ group: "region", measure: "margin", measure2: "orders", measure3: NONE, measure4: NONE });
    expect(spreadMeasures({ group: "region" })).toEqual({ group: "region" });
    expect(spreadMeasures({ measures: [] })).toEqual({});
  });

  it("reads back what it writes, within what a control's value may be", () => {
    for (const report of [...REPORT_IDS, "custom"] as const) {
      const line = writeReport(reportSettings({ report }));
      expect(readReport(line)).toEqual({ settings: reportSettings({ report }) });
      expect(line.length).toBeLessThanOrEqual(400);
    }
  });
});
