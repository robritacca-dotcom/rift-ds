/**
 * What a report of the Rift demo is: a set of picked settings, never a set of
 * numbers. It says which report, over which dates, against what, and for one
 * built by hand which measures by which groups; rift-reports.ts works the
 * figures out from the records each time it opens, so a saved report never goes
 * stale and no assistant can write a figure into one.
 *
 * Every setting is a closed choice (REPORT_FIELDS), so the page's filters, the
 * New report form, Rift AI's build_report, an agent and a saved report all fill
 * in the same definition, checked by the same validator. A report's name is
 * written from its settings (`reportName`) until someone types one: that name
 * (`REPORT_NAME`) is the one thing a demo's store keeps in a person's own
 * words, so it is one short line, holds no link and no markup, and is handed to
 * a model as data. /privacy says it is kept. Pure, client-safe, and it reads no ledger.
 */

import { demoById } from "@/data/demos";
import { CATEGORIES, REGIONS, SEGMENTS, STOREFRONTS } from "@/data/order-ledger";
import { validateParams, type ParamSpec } from "./engine/params";
import { STATS_PERIODS, statsPeriod } from "./periods";

type Values = Record<string, unknown>;

/** A choice that leaves a setting out. */
export const NONE = "none";
/** A filter that leaves every record in. */
export const EVERY = "all";
/** What is sold without a storefront, as a report's filter and its line name it. */
export const DIRECT = "Direct sales";

/* ------------------------------------------------------------ measures and groups */

export type MeasureFormat = "count" | "money" | "percent" | "days";
export interface MeasureWords {
  label: string;
  format: MeasureFormat;
  /** The direction that is good news; neither for a figure that is only a level. */
  good: "up" | "down" | "neither";
  /** How it is worked out, for a model and the page's notes. */
  about: string;
}

/** Every measure a report can show. What each adds up is rift-reports.ts's. */
export const MEASURES = {
  orders: { label: "Orders", format: "count", good: "up", about: "orders placed, cancelled ones left out" },
  units: { label: "Units", format: "count", good: "up", about: "units on those orders" },
  "gross-sales": { label: "Gross sales", format: "money", good: "up", about: "what was sold at list price, before discounts and refunds" },
  discounts: { label: "Discounts", format: "money", good: "down", about: "what discounts took off the list price" },
  refunds: { label: "Refunds", format: "money", good: "down", about: "what was given back on those orders" },
  "net-sales": { label: "Net sales", format: "money", good: "up", about: "gross sales less discounts and refunds" },
  cost: { label: "Cost of goods", format: "money", good: "neither", about: "what the goods sold cost; a refunded order's go back to the supplier, so they cost nothing" },
  "gross-profit": { label: "Gross profit", format: "money", good: "up", about: "net sales less the cost of goods" },
  margin: { label: "Margin", format: "percent", good: "up", about: "gross profit as a share of net sales" },
  "average-order": { label: "Average order", format: "money", good: "up", about: "net sales over orders" },
  "return-rate": { label: "Return rate", format: "percent", good: "down", about: "finished orders that came back, as a share of finished orders" },
  returns: { label: "Returned orders", format: "count", good: "down", about: "orders that came back" },
  "returned-value": { label: "Returned value", format: "money", good: "down", about: "what the returned orders had sold for" },
  fees: { label: "Storefront fees", format: "money", good: "down", about: "what the storefronts take of each sale at their fee; a refund does not bring it back" },
  "after-fees": { label: "Left after fees", format: "money", good: "up", about: "net sales less storefront fees" },
  "on-time": { label: "On time", format: "percent", good: "up", about: "finished orders that arrived by the promised day, as a share of finished orders" },
  "days-to-ship": { label: "Days to ship", format: "days", good: "down", about: "average days from order to dispatch" },
  "days-late": { label: "Days late", format: "days", good: "down", about: "average days late, over the orders that ran late" },
  "late-orders": { label: "Late orders", format: "count", good: "down", about: "orders that ran past the promised day" },
  shipping: { label: "Shipping cost", format: "money", good: "down", about: "what the couriers charge for those orders" },
} as const satisfies Record<string, MeasureWords>;
export type MeasureId = keyof typeof MEASURES;
export const MEASURE_IDS = Object.keys(MEASURES) as MeasureId[];

/** What a report can be grouped by, by the order column that holds it. */
export const GROUPS = {
  product: { label: "Product", many: "products", column: "product" },
  category: { label: "Category", many: "categories", column: "category" },
  storefront: { label: "Storefront", many: "storefronts", column: "storefront" },
  customer: { label: "Customer", many: "customers", column: "customer" },
  segment: { label: "Segment", many: "segments", column: "segment" },
  region: { label: "Region", many: "regions", column: "region" },
  country: { label: "Country", many: "countries", column: "country" },
  channel: { label: "Channel", many: "channels", column: "channel" },
  carrier: { label: "Carrier", many: "carriers", column: "carrier" },
  warehouse: { label: "Warehouse", many: "warehouses", column: "warehouse" },
  "sales-rep": { label: "Sales rep", many: "sales reps", column: "salesRep" },
  month: { label: "Month", many: "months", column: "placedOn" },
} as const satisfies Record<string, { label: string; many: string; column: string }>;
export type GroupId = keyof typeof GROUPS;
export const GROUP_IDS = Object.keys(GROUPS) as GroupId[];

/* ------------------------------------------------------------ the settings */

const choices = (rows: Readonly<Record<string, { label: string }>>) => Object.entries(rows).map(([value, { label }]) => ({ value, label }));
const named = (values: readonly string[]) => values.map((value) => ({ value, label: value }));
const nothing = { value: NONE, label: "None" };
const every = (label: string) => ({ value: EVERY, label, exclusive: true });
/* A filter: one or more of its choices, or every one. */
const filterField = (label: string, description: string, all: string, values: readonly string[]) => ({ kind: "choice", multiple: true, label, description, options: [every(all), ...named(values)], optional: true }) as const;

/** The kinds of report: the six that come with the demo, and one built from measures and groups. */
export const REPORT_IDS = ["profit-and-loss", "receivables-aging", "sales-by-product", "sales-by-storefront", "returns", "delivery-performance"] as const;
export type SeededReportId = (typeof REPORT_IDS)[number];
export const CUSTOM = "custom";
export type ReportKind = SeededReportId | typeof CUSTOM;

const page = (id: SeededReportId) => demoById("rift")!.pages.find(({ id: page }) => page === "reports")!.children!.find((child) => child.id === id)!;
/** A seeded report's name and what it answers, from its page in the demo's registry. */
export const reportWords = (id: SeededReportId) => ({ title: page(id).title, about: page(id).description, group: page(id).railGroup!, path: page(id).path });

export const COMPARISONS = [
  { value: NONE, label: "No comparison" },
  { value: "before", label: "The dates before" },
  { value: "year", label: "The year before" },
] as const;

const measureField = (label: string, description: string) => ({ kind: "choice", label, description, options: [nothing, ...choices(MEASURES)], optional: true }) as const;

/** Every setting a report has. The form, the page's filters, Rift AI's tool, an agent's and the saved record all read this list. */
export const REPORT_FIELDS = {
  report: { kind: "choice", label: "Report", description: "Which report it is: one that comes with the demo, whose lines are fixed, or custom, built from group, then and the measures.", options: [...REPORT_IDS.map((id) => ({ value: id as string, label: page(id).title })), { value: CUSTOM, label: "Custom" }], optional: true },
  measure: { kind: "choice", label: "Measure", description: "A custom report's first measure: it is charted, compared and sorted by.", options: choices(MEASURES), optional: true },
  measure2: measureField("Second measure", "A custom report's second measure, or none."),
  measure3: measureField("Third measure", "A custom report's third measure, or none."),
  measure4: measureField("Fourth measure", "A custom report's fourth measure, or none."),
  group: { kind: "choice", label: "Group by", description: "What each line of a custom report is.", options: choices(GROUPS), optional: true },
  then: { kind: "choice", label: "Then by", description: "What each line is broken into, or none. Reports by month then something else read down the months.", options: [nothing, ...choices(GROUPS)], optional: true },
  dates: { kind: "choice", label: "Dates", description: "The dates the orders were placed in. A receivables report is as of today, whatever this says.", options: STATS_PERIODS.map(({ id, label }) => ({ value: id as string, label })), optional: true },
  compare: { kind: "choice", label: "Compare with", description: "none, the dates just before (before), or the same dates a year earlier (year).", options: COMPARISONS, optional: true },
  storefront: filterField("Storefront", `Only what was bought on these storefronts, one or several, or ${DIRECT} for orders by phone, partner and field.`, "Every storefront", [...STOREFRONTS, DIRECT]),
  category: filterField("Category", "Only these product categories, one or several.", "Every category", Object.keys(CATEGORIES)),
  product: filterField("Product", "Only these products, one or several.", "Every product", Object.values(CATEGORIES).flatMap(({ products }) => products)),
  region: filterField("Region", "Only orders shipped to these regions, one or several.", "Every region", Object.keys(REGIONS)),
  segment: filterField("Segment", "Only these kinds of customer, one or several.", "Every segment", SEGMENTS),
  chart: { kind: "choice", label: "Chart", description: "Whether a chart is drawn over the table.", options: [{ value: "shown", label: "Shown" }, { value: "hidden", label: "Hidden" }], optional: true },
  naming: { kind: "choice", label: "Suggested name", description: "How a report nobody has named is named from its settings: short, or with its dates.", options: [{ value: "short", label: "Short" }, { value: "dated", label: "With its dates" }], optional: true },
} as const satisfies ParamSpec;

/** The most characters a report's name holds: a line of the sub nav, or a crumb. */
export const REPORT_NAME_MAX = 60;
/** A saved report's name, when a person gives it one. Kept apart from the settings, which are all picked. */
export const REPORT_NAME = {
  kind: "text",
  label: "Name",
  description: `The name to give it, exactly as the person said it, up to ${REPORT_NAME_MAX} characters. Leave it out unless they named it: it is then named from its settings.`,
  maxLength: REPORT_NAME_MAX,
  singleLine: true,
  check: (text: string) =>
    /[<>[\]{}`|\\]/.test(text) ? "cannot hold < > [ ] { } ` | or \\" : /:\/\/|\bwww\.|\S@\S+\.\S/i.test(text) ? "cannot hold a link or an email address" : /[\p{L}\p{N}]/u.test(text) ? null : "needs a letter or a number",
  optional: true,
} as const satisfies ParamSpec[string];

export type ReportField = keyof typeof REPORT_FIELDS;
export const REPORT_FIELD_IDS = Object.keys(REPORT_FIELDS) as ReportField[];

export interface ReportSettings {
  report: ReportKind;
  measure: MeasureId;
  measure2: MeasureId | typeof NONE;
  measure3: MeasureId | typeof NONE;
  measure4: MeasureId | typeof NONE;
  group: GroupId;
  then: GroupId | typeof NONE;
  dates: string;
  compare: "none" | "before" | "year";
  storefront: string[];
  category: string[];
  product: string[];
  region: string[];
  segment: string[];
  chart: "shown" | "hidden";
  naming: "short" | "dated";
}

/** The filters, which narrow the orders any report counts. */
export const REPORT_FILTERS = ["storefront", "category", "product", "region", "segment"] as const satisfies readonly ReportField[];
export type ReportFilter = (typeof REPORT_FILTERS)[number];
/** What only a custom report takes: a seeded one's lines are its own. */
export const REPORT_SHAPE = ["measure", "measure2", "measure3", "measure4", "group", "then"] as const satisfies readonly ReportField[];
/** The reports whose lines are a statement of their own, not groups of orders. */
const STATEMENTS: readonly ReportKind[] = ["profit-and-loss", "receivables-aging"];
export const isStatement = (report: ReportKind) => STATEMENTS.includes(report);
/** A report of what is owed now: no dates, and nothing to compare it with. */
export const isAsOfToday = (report: ReportKind) => report === "receivables-aging";

const base: ReportSettings = { report: CUSTOM, measure: "net-sales", measure2: "gross-profit", measure3: "margin", measure4: NONE, group: "category", then: NONE, dates: "3-months", compare: "before", storefront: [EVERY], category: [EVERY], product: [EVERY], region: [EVERY], segment: [EVERY], chart: "shown", naming: "short" };

/** How each report opens. */
export const REPORT_DEFAULTS: Readonly<Record<ReportKind, ReportSettings>> = {
  "profit-and-loss": { ...base, report: "profit-and-loss", dates: "6-months", compare: NONE },
  "receivables-aging": { ...base, report: "receivables-aging", compare: NONE },
  "sales-by-product": { ...base, report: "sales-by-product", group: "category", then: "product", measure: "net-sales", measure2: "units", measure3: "margin", measure4: "return-rate" },
  "sales-by-storefront": { ...base, report: "sales-by-storefront", group: "storefront", measure: "net-sales", measure2: "orders", measure3: "fees", measure4: "after-fees" },
  returns: { ...base, report: "returns", group: "category", then: "product", measure: "return-rate", measure2: "returns", measure3: "returned-value", measure4: NONE },
  "delivery-performance": { ...base, report: "delivery-performance", group: "carrier", then: "warehouse", measure: "on-time", measure2: "days-to-ship", measure3: "late-orders", measure4: "days-late" },
  custom: base,
};

const optionsOf = (field: ReportField) => REPORT_FIELDS[field].options as readonly { value: string; label: string }[];
const isFilter = (field: ReportField): field is ReportFilter => (REPORT_FILTERS as readonly ReportField[]).includes(field);
/** Whether a filter leaves every record in. */
export const leavesAll = (picked: readonly string[]) => picked.includes(EVERY);
/** A filter's picks from a list or a line of them, each once and in its choices' order, or null when one is no choice of its. */
function picksOf(field: ReportField, given: unknown): string[] | null {
  const list = (Array.isArray(given) ? given : typeof given === "string" ? given.split(",") : []).map((each) => String(each).trim()).filter(Boolean);
  const picked = optionsOf(field).map(({ value }) => value).filter((value) => list.includes(value));
  return picked.length && picked.length === new Set(list).size && !(leavesAll(picked) && picked.length > 1) ? picked : null;
}
/** A setting's value, when it is one of its choices. */
const read = (field: ReportField, value: unknown): string | string[] | null => (isFilter(field) ? picksOf(field, value) : optionsOf(field).some((option) => option.value === value) ? (value as string) : null);
const fits = (field: ReportField, value: unknown): value is string => read(field, value) !== null;
const listed = (labels: readonly string[]) => labels.join(", ").replace(/, ([^,]*)$/, " and $1");
/** A setting's value as a person reads it. */
export const settingLabel = (field: ReportField, value: unknown): string => (Array.isArray(value) ? listed(value.map((each) => settingLabel(field, each))) : (optionsOf(field).find((option) => option.value === value)?.label ?? String(value)));
/** Whether two readings of a setting are the same. */
export const sameSetting = (a: ReportSettings[ReportField], b: ReportSettings[ReportField]) => String(a) === String(b);

/** Settings made whole: what was given over how its report opens, each held to its own choices, and what the report does not take put back. */
export function reportSettings(given: Values = {}): ReportSettings {
  const report = (fits("report", given.report) ? given.report : CUSTOM) as ReportKind;
  const start = REPORT_DEFAULTS[report];
  const whole = { ...start } as Values;
  for (const field of REPORT_FIELD_IDS) if (field !== "report") whole[field] = read(field, given[field]) ?? start[field];
  if (report !== CUSTOM) for (const field of REPORT_SHAPE) whole[field] = start[field];
  if (isAsOfToday(report)) Object.assign(whole, { dates: start.dates, compare: NONE });
  /* A custom report asked for one measure has that one, not the opening ones beside it. */
  if (report === CUSTOM && fits("measure", given.measure)) for (const field of ["measure2", "measure3", "measure4"] as const) if (!fits(field, given[field])) whole[field] = NONE;
  if (whole.then === whole.group) whole.then = NONE;
  return whole as unknown as ReportSettings;
}

/** The measures a report shows, each once, in order. */
export const measuresOf = (settings: ReportSettings): MeasureId[] =>
  [...new Set([settings.measure, settings.measure2, settings.measure3, settings.measure4])].filter((id): id is MeasureId => id !== NONE);

/** What is wrong with settings an assistant or an agent sent, in words; empty when they make a report. */
export function reportProblems(given: Values): string[] {
  const problems = Object.entries(given).flatMap(([name, value]) => {
    if (value === undefined || value === null) return [];
    if (!(name in REPORT_FIELDS)) return [`There is no ${name} setting. The settings are ${REPORT_FIELD_IDS.join(", ")}.`];
    const field = name as ReportField;
    return fits(field, value) ? [] : [`${field} cannot be ${JSON.stringify(value)}. It is ${isFilter(field) ? "one or more" : "one"} of ${optionsOf(field).map((option) => option.value).join(", ")}.`];
  });
  const report = given.report;
  if (fits("report", report) && report !== CUSTOM) {
    const shaped = REPORT_SHAPE.filter((field) => given[field] !== undefined && given[field] !== null && given[field] !== REPORT_DEFAULTS[report as ReportKind][field]);
    if (shaped.length) problems.push(`${settingLabel("report", report)} has lines of its own, so ${shaped.join(", ")} cannot change on it. For other lines, leave report as custom.`);
    if (isAsOfToday(report as ReportKind) && ["dates", "compare"].some((field) => given[field] !== undefined && given[field] !== null && given[field] !== NONE)) problems.push("Receivables aging is as of today, so it takes no dates and no comparison.");
  }
  return problems;
}

/** The settings a caller gave, with its `measures` list spread over the measure fields: a model and an agent name them in one list. */
export function spreadMeasures(given: Values): Values {
  const { measures, ...rest } = given;
  if (!Array.isArray(measures) || !measures.length) return rest;
  const [first, ...others] = [...new Set(measures)];
  return { ...rest, measure: first, measure2: others[0] ?? NONE, measure3: others[1] ?? NONE, measure4: others[2] ?? NONE };
}

/* ------------------------------------------------------------ words */

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const filtersIn = (settings: ReportSettings) => REPORT_FILTERS.filter((field) => !leavesAll(settings[field]));

/* The most of a filter's picks a name spells out; past it, how many there are. */
const NAMED_PICKS = 3;
/** The filters in force, as a person reads them. */
export const filterLabels = (settings: ReportSettings) => filtersIn(settings).map((field) => ({ field, label: settings[field].length > NAMED_PICKS ? `${settings[field].length} ${GROUPS[field].many}` : settingLabel(field, settings[field]) }));

/** What a report is before its filters and dates: "Profit and loss", "Net sales by region and month". */
export function reportTitle(settings: ReportSettings): string {
  if (settings.report !== CUSTOM) return reportWords(settings.report).title;
  return `${MEASURES[settings.measure].label} by ${GROUPS[settings.group].label.toLowerCase()}${settings.then === NONE ? "" : ` and ${GROUPS[settings.then].label.toLowerCase()}`}`;
}

/** A report's name, written from what it is: its filters always, its dates when it is named with them. */
export function reportName(settings: ReportSettings): string {
  const parts = [reportTitle(settings), ...filterLabels(settings).map(({ label }) => label)];
  if (settings.naming === "dated") parts.push(isAsOfToday(settings.report) ? "today" : lower(statsPeriod(settings.dates).label));
  return parts.join(", ");
}

/** What it answers, in a line. */
export function reportAbout(settings: ReportSettings): string {
  if (settings.report !== CUSTOM) return reportWords(settings.report).about;
  const measures = measuresOf(settings).map((id) => lower(MEASURES[id].label));
  return `${measures.join(", ").replace(/, ([^,]*)$/, " and $1").replace(/^./, (letter) => letter.toUpperCase())}, by ${GROUPS[settings.group].label.toLowerCase()}${settings.then === NONE ? "" : `, then by ${GROUPS[settings.then].label.toLowerCase()}`}.`;
}

/** A report's settings as facts, for the card and the record of a save. */
export function reportFacts(settings: ReportSettings): [string, string][] {
  return [
    ["Report", settingLabel("report", settings.report)],
    ...(settings.report === CUSTOM
      ? ([["Measures", measuresOf(settings).map((id) => MEASURES[id].label).join(", ")], ["Grouped by", `${GROUPS[settings.group].label}${settings.then === NONE ? "" : `, then ${GROUPS[settings.then].label.toLowerCase()}`}`]] as [string, string][])
      : []),
    ...(isAsOfToday(settings.report) ? ([["Dates", "As of today"]] as [string, string][]) : ([["Dates", statsPeriod(settings.dates).label], ["Compared with", settings.compare === NONE ? "Nothing" : settingLabel("compare", settings.compare)]] as [string, string][])),
    ...filtersIn(settings).map((field): [string, string] => [REPORT_FIELDS[field].label, settingLabel(field, settings[field])]),
  ];
}

/* ------------------------------------------------------------ saved reports and addresses */

/** The most reports that can be saved at once. */
export const SAVED_REPORTS = 12;
/** What anyone is told when every place is taken. */
export const NO_ROOM = `${SAVED_REPORTS} reports are saved, which is the most there can be. Delete one first.`;
const SAVED = "saved-report-";
export const SAVED_IDS: readonly string[] = Array.from({ length: SAVED_REPORTS }, (_, at) => `${SAVED}${at + 1}`);
export const isSavedId = (id: unknown): id is string => typeof id === "string" && SAVED_IDS.includes(id);
/** What a place for a report is called while nothing is saved in it. */
export const UNSAVED_NAME = "New report";
/** The address of a report that is not saved: the one just built. */
export const DRAFT = "new";

export const REPORTS_PATH = "/demo/reports";
export const reportPath = (id: string) => `${REPORTS_PATH}/${id}`;
/** The report an address opens: a seeded one, a saved one or the draft; null for any other page. */
export function reportAt(path: string): string | null {
  const id = path.startsWith(`${REPORTS_PATH}/`) ? path.slice(REPORTS_PATH.length + 1) : "";
  return id === DRAFT || isSavedId(id) || (REPORT_IDS as readonly string[]).includes(id) ? id : null;
}

/** A report in one line of text, for the control that opens one: `report=custom; group=region; measure=net-sales`. Only what differs from how it opens is written, and the name a person gave it comes last, since a name can hold anything but markup. */
export function writeReport(settings: ReportSettings, name?: string | null): string {
  const start = REPORT_DEFAULTS[settings.report];
  return [`report=${settings.report}`, ...REPORT_FIELD_IDS.filter((field) => field !== "report" && (!sameSetting(settings[field], start[field]) || (settings.report === CUSTOM && field.startsWith("measure")))).map((field) => `${field}=${settings[field]}`), ...(name ? [`name=${name}`] : [])].join("; ");
}

/** That line read back: the settings, with the name it was given, or what is wrong with it. */
export function readReport(line: string): { settings: ReportSettings; name?: string } | { problems: string[] } {
  const given: Values = {};
  const [, text = "", typed] = /^([\s\S]*?)(?:(?:^|;)\s*name=([\s\S]*))?$/.exec(line) ?? [];
  const called = validateParams({ name: REPORT_NAME }, { name: typed });
  if (!called.ok) return { problems: called.problems };
  for (const part of text.split(";").map((each) => each.trim()).filter(Boolean)) {
    const at = part.indexOf("=");
    if (at < 1) return { problems: [`"${part}" is not a setting. Write name=value, separated by semicolons.`] };
    given[part.slice(0, at).trim()] = part.slice(at + 1).trim();
  }
  if (!Object.keys(given).length) return { problems: ["Name the report's settings, such as report=profit-and-loss."] };
  const problems = reportProblems(given);
  return problems.length ? { problems } : { settings: reportSettings(given), ...(called.params.name ? { name: String(called.params.name) } : {}) };
}
