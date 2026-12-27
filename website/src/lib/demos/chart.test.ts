/**
 * Charts on the fly (src/app/chart.ts), over the demos' own tables: every kind
 * has an ask that draws it, every figure on a chart is the one the query tools
 * give for the same rows, every table can be charted, and an ask a kind cannot
 * draw is refused with what to ask instead.
 */
import { describe, expect, it } from "vitest";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { MODEL_TABLE_IDS, modelTable } from "@/lib/model-tables";
import { chartToolSchema, withLedgerEdits } from "@/lib/order-ledger-tools";
import { orderFigures } from "./rollups";
import { CHART_ASK_KEYS, CHART_KIND_IDS, CHART_KINDS, CHART_TOOL_DESCRIPTION, chartFacts, type ChartAsk, type ChartKind } from "./engine/chart";

const year = { column: "placedOn", operator: "between", value: ["2025-11-01", "2026-10-31"] } as never;
const october = { column: "placedOn", operator: "between", value: ["2026-10-01", "2026-10-31"] } as never;
const revenue = { metric: "sum", column: "netRevenue" };
const count = { metric: "count", column: null };
const margin = { metric: "margin_rate", column: null };

const chart = (ask: Partial<ChartAsk>, table: (typeof MODEL_TABLE_IDS)[number] = "orders") => modelTable(table).tools.chart(table, { measures: [revenue], ...ask });
const drawn = (ask: Partial<ChartAsk>, table?: (typeof MODEL_TABLE_IDS)[number]) => {
  const plan = chart(ask, table);
  if ("error" in plan) throw new Error(plan.error);
  return plan;
};
const refused = (ask: Partial<ChartAsk>) => {
  const plan = chart(ask);
  return "error" in plan ? plan.error : `drawn as ${plan.spec.kind}`;
};

/* An ask for each kind: a kind added without one fails to compile. */
const EXAMPLES: Record<ChartKind, Partial<ChartAsk>> = {
  line: { group_by: "placedOn", filters: [year] },
  area: { group_by: "placedOn", split_by: "channel", filters: [year] },
  bar: { group_by: "customer", filters: [year] },
  "stacked-bar": { group_by: "region", split_by: "segment", filters: [year] },
  combo: { measures: [revenue, margin], group_by: "category", filters: [year] },
  donut: { group_by: "segment", filters: [year] },
  radial: { measures: [{ metric: "rate", column: "onTime" }], group_by: "segment", filters: [year] },
  treemap: { group_by: "product", filters: [year] },
  radar: { measures: [margin], group_by: "region", split_by: "segment", filters: [year] },
  scatter: { measures: [revenue, margin], group_by: "customer", split_by: "segment", filters: [year] },
  funnel: { measures: [count], group_by: "status", filters: [october] },
  calendar: { measures: [count], group_by: "placedOn" },
  gauge: { measures: [{ metric: "rate", column: "onTime" }], filters: [october] },
};

describe("a chart drawn on the fly", () => {
  it.each(CHART_KIND_IDS)("%s draws, within what it can show, and survives JSON", (kind) => {
    const plan = drawn({ kind, ...EXAMPLES[kind] });
    expect(plan.spec.kind).toBe(kind);
    expect(plan.spec.data.length).toBeGreaterThan(0);
    expect(plan.spec.data.length).toBeLessThanOrEqual(CHART_KINDS[kind].most);
    for (const row of plan.spec.data) for (const { key } of plan.spec.series) expect(row).toHaveProperty(key);
    expect(new Set(plan.spec.data.map((row) => row.label)).size).toBe(plan.spec.data.length);
    expect(JSON.parse(JSON.stringify(plan.spec))).toEqual(plan.spec);
    expect(chartFacts(plan).drawn).toBe(kind);
  });

  it.each(MODEL_TABLE_IDS)("%s can be charted by one of its own columns", (id) => {
    const column = modelTable(id).columns.find((col) => "groupable" in col && col.groupable) ?? modelTable(id).columns[0];
    const plan = drawn({ measures: [count], group_by: column.key }, id);
    expect(plan.spec.rows.table).toBe(id);
    expect(plan.spec.rows.count).toBeGreaterThan(0);
  });

  it("agrees with the query tools, bar for bar", () => {
    const filters = [october, { column: "status", operator: "isNoneOf", value: ["Cancelled"] } as never];
    const { spec } = drawn({ kind: "bar", group_by: "category", filters });
    const asked = modelTable("orders").tools.queryData({ filters, group_by: "category", metric: "sum", metric_column: "netRevenue", order: "desc", limit: 10 }) as { results: { group: string; value: number }[] };
    expect(spec.data).toEqual(asked.results.map(({ group, value }) => ({ label: group, s0: value })));
  });

  it("never passes off one date's days as another's", () => {
    const promised = { column: "promisedOn", operator: "between", value: ["2026-10-30", "2026-11-02"] } as never;
    const promisedOnly = drawn({ measures: [count], group_by: "risk", filters: [promised] }).spec.subtitle;
    expect(promisedOnly).toContain("Oct 30 to Nov 2, 2026");
    expect(promisedOnly.match(/2026/g)).toHaveLength(1);
    const placed = modelTable("orders").columns.find((column) => column.key === "placedOn")!.header;
    expect(drawn({ measures: [count], group_by: "risk", filters: [october, promised] }).spec.subtitle).toContain(`· ${placed} Oct`);
    expect(drawn({ measures: [count], group_by: "risk", filters: [october] }).spec.subtitle).toMatch(/^Orders · Oct/);
  });

  it("keeps the page's rule: money leaves out cancelled orders and says so, unless the ask is about status", () => {
    const { spec, total } = drawn({ group_by: "category", filters: [october] });
    expect(spec.subtitle).toContain("Cancelled orders left out");
    expect(spec.rows.filters).toContainEqual(expect.objectContaining({ column: "status", operator: "isNoneOf" }));
    /* October's net revenue, as the page's band gives it. */
    expect(total!.now / 1e6).toBeCloseTo(32.7, 1);
    expect(drawn({ measures: [count], group_by: "category", filters: [october] }).spec.subtitle).not.toContain("Cancelled");
    expect(drawn({ group_by: "status", filters: [october] }).spec.data.map((row) => row.label)).toContain("Cancelled");
  });

  it("says that rule once when the ask spells it out", () => {
    const { spec } = drawn({ group_by: "category", filters: [october, { column: "status", operator: "isNoneOf", value: ["Cancelled"] } as never] });
    expect(spec).toEqual(drawn({ group_by: "category", filters: [october] }).spec);
  });

  it("compares the last twelve whole months when no period is named", () => {
    const { spec } = drawn({ kind: "line", group_by: "placedOn", compare_year: true });
    expect(spec.data.map((row) => row.label).slice(0, 2)).toEqual(["Nov", "Dec"]);
    expect(spec.data).toHaveLength(12);
  });

  it("compares the later year when the dates asked for name both", () => {
    const between = (from: string) => ({ column: "placedOn", operator: "between", value: [from, "2026-10-30"] }) as never;
    const ask = { kind: "line" as const, group_by: "placedOn", interval: "month" as const, compare_year: true };
    const [both, one] = ["2025-01-01", "2026-01-01"].map((from) => drawn({ ...ask, filters: [between(from)] }));
    expect(both.spec.data).toEqual(one.spec.data);
    expect(both.spec.rows.count).toBe(one.spec.rows.count);
  });

  it("follows the visit's changes", () => {
    const ask = { measures: [count], group_by: "status", filters: [october] };
    const placed = (plan: ReturnType<typeof drawn>) => Number(plan.spec.data.find((row) => row.label === "Placed")?.s0);
    const row = modelTable("orders").tools.matchingRows([october, { column: "status", operator: "isAnyOf", value: ["Placed"] } as never])[0];
    const before = placed(drawn(ask));
    expect(withLedgerEdits({ [row.id]: { status: "Cancelled" } }, () => placed(drawn(ask)))).toBe(before - 1);
  });

  it("picks the kind that suits when none is named", () => {
    expect(drawn({ group_by: "placedOn", filters: [year] }).spec.kind).toBe("line");
    expect(drawn({ group_by: "customer" }).spec.kind).toBe("bar");
    expect(drawn({ group_by: "region", split_by: "segment" }).spec.kind).toBe("stacked-bar");
    expect(drawn({ measures: [revenue, margin], group_by: "category" }).spec.kind).toBe("combo");
    expect(drawn({ measures: [margin] }).spec.kind).toBe("gauge");
  });

  it("draws time in order, with an empty period kept as a gap at nothing", () => {
    const { spec } = drawn({ kind: "line", measures: [count], group_by: "placedOn", interval: "month", filters: [year] });
    expect(spec.data.map((row) => row.label)).toEqual(["Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"]);
    const large = { column: "netRevenue", operator: "gt", value: 150000 } as never;
    const sparse = drawn({ kind: "line", measures: [count], group_by: "placedOn", interval: "day", filters: [october, large] }).spec.data;
    expect(sparse.some((row) => row.s0 === 0)).toBe(true);
  });

  it("coarsens an interval too fine to read, and says so", () => {
    const plan = drawn({ kind: "line", group_by: "placedOn", interval: "day" });
    expect(plan.spec.data.length).toBeLessThanOrEqual(120);
    expect(plan.notes.join(" ")).toContain("too many days");
  });

  it("compares a period with the same one a year before", () => {
    const { spec, total } = drawn({ kind: "line", group_by: "placedOn", interval: "month", compare_year: true, filters: [year] });
    expect(spec.series.map((series) => Boolean(series.dashed))).toEqual([false, true]);
    /* The ledger ends on October 30, so the year before does too: like for like. */
    const before = drawn({ kind: "line", group_by: "placedOn", interval: "month", filters: [{ column: "placedOn", operator: "between", value: ["2024-11-01", "2025-10-30"] } as never] });
    expect(spec.data.map((row) => row.s1)).toEqual(before.spec.data.map((row) => row.s0));
    expect(total!.yearBefore).toBe(before.total!.now);
  });

  it("keeps a whole whole: the small parts are one, and every slice adds up to the total", () => {
    const { spec, total } = drawn({ kind: "donut", group_by: "product", filters: [october] });
    expect(spec.data.at(-1)!.label).toMatch(/^Other \(\d+\)$/);
    expect(spec.data.reduce((sum, row) => sum + Number(row.s0), 0)).toBeCloseTo(total!.now, 0);
    const split = drawn({ kind: "stacked-bar", group_by: "region", split_by: "product", filters: [october] });
    expect(split.spec.series.at(-1)!.label).toBe("Other");
    expect(split.spec.data.reduce((sum, row) => sum + split.spec.series.reduce((part, { key }) => part + Number(row[key]), 0), 0)).toBeCloseTo(split.total!.now, 0);
  });

  it("puts a spread of numbers in even ranges, in order", () => {
    const { spec } = drawn({ kind: "bar", measures: [count], group_by: "netRevenue", filters: [october] });
    expect(spec.data.length).toBeLessThanOrEqual(12);
    expect(spec.data[0].label).toMatch(/ to /);
    expect(spec.data.reduce((sum, row) => sum + Number(row.s0), 0)).toBe(spec.rows.count);
  });

  it("gives a few far larger numbers one open range, so the rest are not all in one bar", () => {
    const { data, rows } = drawn({ kind: "bar", measures: [count], group_by: "netRevenue" }).spec;
    expect(data.at(-1)!.label).toMatch(/and over$/);
    expect(Number(data[0].s0)).toBeLessThan(rows.count * 0.75);
    expect(data.reduce((sum, row) => sum + Number(row.s0), 0)).toBe(rows.count);
  });

  it("puts the days of the week together, and adds up a running total", () => {
    const week = drawn({ measures: [count], group_by: "placedOn", interval: "weekday" });
    expect(week.spec.kind).toBe("bar");
    expect(week.spec.data.map((row) => row.label)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(week.spec.data.reduce((sum, row) => sum + Number(row.s0), 0)).toBe(week.spec.rows.count);
    const mondays = modelTable("orders").rows().filter((row) => new Date(`${row.values.placedOn}T00:00:00Z`).getUTCDay() === 1).length;
    expect(week.spec.data[0].s0).toBe(mondays);
    const running = drawn({ kind: "area", group_by: "placedOn", running: true, filters: [year] });
    expect(Number(running.spec.data.at(-1)!.s0)).toBeCloseTo(running.total!.now, 0);
    expect(running.spec.subtitle).toContain("running total");
    expect(chartFacts(running)).toHaveProperty("rose_most");
    expect(refused({ measures: [margin], group_by: "placedOn", running: true })).toMatch(/count or a sum/);
    expect(refused({ kind: "calendar", measures: [count], group_by: "placedOn", interval: "weekday" })).toMatch(/use bar/);
  });

  it("tells a model which series is ahead, and where it is not", () => {
    const customers = ["Zenith Systems International", "Massive Systems Ltd"];
    const plan = drawn({ kind: "line", group_by: "placedOn", interval: "month", split_by: "customer", filters: [{ column: "customer", operator: "isAnyOf", value: customers } as never] });
    const [one, other] = plan.spec.series.map(({ key }) => plan.spec.data.filter((row) => Number(row[key]) > Number(row[key === "s0" ? "s1" : "s0"])));
    const said = chartFacts(plan).ahead!.join("; ");
    expect(one.length + other.length).toBe(plan.spec.data.length);
    for (const led of [one, other]) if (led.length) expect(said).toContain(led.length === plan.spec.data.length ? `all ${led.length}` : `${led.length} of ${plan.spec.data.length}`);
    expect(said).toContain("(Oct 2025)");
  });

  it("draws one amount as a share of another, each group by its own totals", () => {
    const { spec } = drawn({ measures: [{ metric: "sum", column: "refund", over: "netRevenue" }], group_by: "placedOn", interval: "month", filters: [year] });
    const amounts = drawn({ kind: "line", measures: [{ metric: "sum", column: "refund" }, revenue], group_by: "placedOn", interval: "month", filters: [year] }).spec;
    spec.data.forEach((row, index) => expect(Number(row.s0)).toBeCloseTo((Number(amounts.data[index].s0) / Number(amounts.data[index].s1)) * 100, 1));
    expect(spec.series[0].format.style).toBe("percent");
    expect(spec.subtitle).toContain("Refund as % of net revenue");
    expect(refused({ kind: "donut", measures: [{ metric: "sum", column: "refund", over: "netRevenue" }], group_by: "region" })).toMatch(/does not add up/);
    expect(refused({ measures: [{ metric: "sum", column: "refund", over: "region" }], group_by: "region" })).toMatch(/Region is not one/);
  });

  it("tells a model which stack is tallest and shortest by the whole of it", () => {
    const ask = { group_by: "placedOn", interval: "weekday" as const, filters: [year] };
    const facts: Record<string, unknown> = chartFacts(drawn({ ...ask, kind: "stacked-bar", split_by: "channel" }));
    const whole: Record<string, unknown> = chartFacts(drawn(ask));
    for (const end of ["highest", "lowest"] as const) expect(String(facts[end]).split(":")[0]).toBe(String(whole[end]).split(":")[0]);
  });

  it("gives an on-time rate of finished orders only, as the Orders page does", () => {
    const { spec } = drawn({ kind: "gauge", ...EXAMPLES.gauge });
    const page = orderFigures(modelTable("orders").rows()).find((figure) => figure.label === "On-time delivery")!;
    expect(`${Number(spec.data[0].s0).toFixed(1)}%`).toBe(page.value);
    expect(spec.subtitle).toContain("Finished orders only");
    const finished = modelTable("orders").tools.matchingRows([october, { column: "status", operator: "isAnyOf", value: ["Delivered", "Returned"] } as never]).length;
    expect(spec.rows.count).toBe(finished);
    /* Orders split by it are the same ones: an order on its way is not a late one. */
    const sides = drawn({ measures: [count], group_by: "onTime", filters: [october] }).spec;
    expect(sides.data.reduce((sum, row) => sum + Number(row.s0), 0)).toBe(finished);
    expect(sides.subtitle).toContain("Finished orders only");
  });

  it("counts the rows it draws, and says when cancelled orders are among them", () => {
    const days = drawn({ kind: "calendar", ...EXAMPLES.calendar });
    expect(days.spec.rows.count).toBe(days.total!.now);
    expect(modelTable("orders").tools.matchingRows(days.spec.rows.filters as never)).toHaveLength(days.spec.rows.count);
    expect(chartFacts(days).counted).toContain("Cancelled orders are counted too");
    expect(chartFacts(drawn({ group_by: "category" })).counted).not.toContain("Cancelled");
  });

  it("runs a funnel that only narrows", () => {
    const values = drawn({ kind: "funnel", ...EXAMPLES.funnel }).spec.data.map((row) => Number(row.s0));
    expect(values).toEqual([...values].sort((a, b) => b - a));
  });

  it("refuses what a kind cannot draw, with what to ask instead", () => {
    expect(refused({ kind: "donut", measures: [margin], group_by: "segment" })).toMatch(/does not add up.*Use bar/);
    expect(refused({ kind: "line", group_by: "customer" })).toMatch(/Use bar/);
    expect(refused({ kind: "gauge", measures: [revenue] })).toMatch(/needs a percentage/);
    expect(refused({ kind: "line", measures: [revenue, margin], group_by: "placedOn" })).toMatch(/combo/);
    expect(refused({ group_by: "nope" })).toMatch(/no column nope/);
    expect(refused({ measures: [{ metric: "sum", column: "segment" }], group_by: "region" })).toMatch(/not a number/);
    expect(refused({ group_by: "category", filters: [{ column: "placedOn", operator: "after", value: LEDGER_TODAY.slice(0, 3) + "9-01-01" } as never] })).toMatch(/nothing to draw/);
    expect(refused({ group_by: "category", filters: [{ column: "nope", operator: "is", value: "x" } as never] })).toMatch(/Unknown column/);
  });

  it("tells the model every kind, and asks for every field the plan reads", () => {
    for (const kind of CHART_KIND_IDS) expect(CHART_TOOL_DESCRIPTION).toContain(`${kind}: `);
    const schema = chartToolSchema(["orders"]);
    expect(Object.keys(schema.properties)).toEqual(["table", ...CHART_ASK_KEYS]);
    expect(schema.required).toEqual(Object.keys(schema.properties));
  });
});
