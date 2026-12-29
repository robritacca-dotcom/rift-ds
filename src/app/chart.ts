/**
 * Charts on the fly: from a question about a table to a chart that can be
 * drawn. An assistant or an agent sends an ask (what to measure, by what, over
 * which rows, and optionally which kind of chart); `planChart` runs it over the
 * table's own rows and answers with a spec, which holds every number the chart
 * draws, or with what is wrong and what to ask instead. The model never writes
 * a data point, so a chart cannot show a figure the records do not hold.
 *
 * `CHART_KINDS` is the one list of the charts on offer, a row each: what it is
 * for, what it needs, and which library chart draws it (the card's renderer,
 * src/chat/AppChartDrawing.tsx, is typed to have one for every row). The
 * tool's description and schema, an agent's guide and the tests are all built
 * from it, so a kind added here reaches every one of them.
 *
 * It names no table: a table hands in its columns, its rows and how it
 * calculates (`ChartSource`). An app's records are handed in by
 * `entityChartSource` (chartSource.ts), so every app on rift-ds/app has
 * draw_chart with nothing written; a host with tables of its own builds a
 * source for each. Published as `rift-ds/app/chart`. No React.
 */

import type { DataTableFilter, DataTableRow } from '../components/DataTable/DataTable';
/* The table family's own filter model, read where DataTable reads it (the public helpers in DataTable/filters.ts wrap these). */
import { VALUELESS } from '../components/DataTable/filterModel';

const isValuelessOperator = (operator: DataTableFilter['operator']) => VALUELESS.has(operator);

type Filter = Omit<DataTableFilter, "id">;

/* ------------------------------------------------------------ the kinds */

/** What a chart needs of an ask, checked before anything is worked out. */
interface KindRule {
  /** What it shows best, written for a model. */
  use: string;
  /** What it is grouped by: a date (or a number, in order), any column, or nothing. */
  group: "ordered" | "any" | "none";
  /** How many measures it draws. */
  measures: readonly [min: number, max: number];
  /** Whether a second column may split it into series. */
  split?: boolean;
  /** Its parts add up to a whole, so it takes only a count or a sum. */
  whole?: boolean;
  /** The most groups it can show and stay readable. */
  most: number;
  /** The fewest groups it makes sense with. */
  least?: number;
}

export const CHART_KINDS = {
  line: { use: "a trend over time, one line per series; with compare_year, this period against the year before", group: "ordered", measures: [1, 4], split: true, most: 120, least: 2 },
  area: { use: "a trend over time whose size matters; split, the areas stack to the total", group: "ordered", measures: [1, 1], split: true, most: 120, least: 2 },
  bar: { use: "a ranking, a comparison of a few groups, or how a number is spread (group_by a number column)", group: "any", measures: [1, 1], most: 62 },
  "stacked-bar": { use: "groups or periods, each broken into its parts", group: "any", measures: [1, 1], split: true, whole: true, most: 62 },
  combo: { use: "two measures of different kinds over the same groups, such as an amount as bars and a rate as a line", group: "any", measures: [2, 2], most: 62, least: 2 },
  donut: { use: "shares of a whole, in a few parts", group: "any", measures: [1, 1], whole: true, most: 6, least: 2 },
  radial: { use: "one rate or figure for each of a few groups, as rings", group: "any", measures: [1, 1], most: 6 },
  treemap: { use: "shares of a whole, in many parts", group: "any", measures: [1, 1], whole: true, most: 24, least: 2 },
  radar: { use: "the shape of a few series over the same three to eight groups", group: "any", measures: [1, 4], split: true, most: 8, least: 3 },
  scatter: { use: "whether two measures move together, one point per group; split colours the points", group: "any", measures: [2, 2], split: true, most: 200, least: 3 },
  funnel: { use: "how many records reached each stage of a status column, in order", group: "any", measures: [1, 1], whole: true, most: 8, least: 2 },
  calendar: { use: "activity day by day over up to a year", group: "ordered", measures: [1, 1], whole: true, most: 371 },
  gauge: { use: "one percentage on a dial", group: "none", measures: [1, 1], most: 1 },
} as const satisfies Record<string, KindRule>;

export type ChartKind = keyof typeof CHART_KINDS;
export const CHART_KIND_IDS = Object.keys(CHART_KINDS) as ChartKind[];

export const CHART_INTERVALS = ["day", "week", "month", "quarter", "year"] as const;
export type ChartInterval = (typeof CHART_INTERVALS)[number];
/** Not a stretch of time but a day of the week: every Monday together, and so on, for a pattern within the week. */
export const WEEKDAY = "weekday";

/* ------------------------------------------------------- the ask, the spec */

export interface ChartMeasure {
  metric: string;
  column: string | null;
  /** With sum: what the total is a percentage of, as refunds over net revenue. */
  over?: string | null;
}

/** What a chart is asked for. Every field but `measures` may be left out. */
export interface ChartAsk {
  /** Null picks the one that suits the ask. */
  kind?: ChartKind | null;
  title?: string | null;
  measures: ChartMeasure[];
  group_by?: string | null;
  interval?: ChartInterval | typeof WEEKDAY | null;
  split_by?: string | null;
  compare_year?: boolean | null;
  /** Each period adds to the ones before it. */
  running?: boolean | null;
  filters?: Filter[] | null;
  search?: string | null;
  limit?: number | null;
}

/** How a value is written: a number, money or a percentage. */
export interface ChartFormat {
  style: "number" | "currency" | "percent";
  digits: number;
  currency?: string;
  locale?: string;
}

export interface ChartSeries {
  /** The key its values sit under in each row of `data`. */
  key: string;
  label: string;
  format: ChartFormat;
  /** Drawn dashed: the year before, beside this one. */
  dashed?: boolean;
}

/** A chart, ready to draw. It survives JSON, so it is also the card's data and what an agent is given. */
export interface ChartSpec {
  kind: ChartKind;
  title: string;
  /** What was measured, over when and which rows: written from the ask as it ran, never by a model. */
  subtitle: string;
  /** One row per group, under `label`, with a value for each series; a scatter's rows also carry their `split`. */
  data: Record<string, string | number | null>[];
  series: ChartSeries[];
  /** The groups' own name: the column they come from. */
  groupLabel: string;
  /** Its groups are in order of size, not of time or number, so a bar chart may lay them on their side. */
  ranked: boolean;
  /** Only the largest groups are drawn, so the smallest of them is not the smallest there is. */
  cut?: boolean;
  /** Each point adds to the ones before it. */
  running?: boolean;
  /** The rows behind it, for the table to show. */
  rows: { table: string; noun: string; filters: Filter[]; search: string; count: number };
}

/** `total` is one adding measure over every row it covers, the ones past a top ten included, and the year before's when it is compared. `includes` says what a count holds that money would leave out, for the words beside the chart. */
export type ChartPlan = { spec: ChartSpec; notes: string[]; total: { now: number; yearBefore?: number } | null; includes?: string } | { error: string };

/** What a table hands in to be charted. */
export interface ChartSource {
  /** The table's id. */
  table: string;
  /** What one row is, plural. */
  noun: string;
  columns: readonly { key: string; header: string; type?: string; options?: readonly { value: string; label?: string }[]; format?: { currency?: string; fractionDigits?: number; locale?: string } }[];
  /** The rows some filters and a search leave. */
  match: (filters: Filter[], search?: string | null) => DataTableRow[];
  /** What is wrong with some filters, if anything. */
  problems: (filters: Filter[]) => string[];
  /** One measure over some rows, or null when there is nothing to work out. */
  calculate: (measure: ChartMeasure, rows: DataTableRow[]) => number | null;
  /** The metrics it can calculate, `rate` apart, which is worked out here. */
  metrics: readonly string[];
  /** The day the records run to, as YYYY-MM-DD, so a period still under way is said to be. */
  today?: string;
  /** The table's own rules for its charts (its row in the tables' registry). */
  rules?: ChartRules;
}

/** What a table's row may say of its charts, so every chart of it keeps the rules its page keeps. */
export interface ChartRules {
  /** Rows its money leaves out (cancelled orders, say), unless the ask is about that column itself. */
  leaveOut?: { measures: readonly string[]; column: string; values: readonly string[]; note: string; included: string };
  /** What a yes or no column's rate is a share of, when not every row has its answer yet (an order not delivered is neither on time nor late). */
  rates?: { of: string; column: string; values: readonly string[]; note: string };
  /** What a column left empty is called, where that means something (an order bought on no storefront is a direct sale). */
  blanks?: Readonly<Record<string, string>>;
  /** The stages of a status column in order, and which stage any other status had reached, for a funnel. */
  stages?: { column: string; order: readonly string[]; reached?: Readonly<Record<string, string>> };
}

/* --------------------------------------------------------------- helpers */

const RATE = "rate";
const MAX_SPLITS = 5;
const RANKED = 10;
const BINS = 10;
/** A ranking this little longer than its top ten is drawn whole: leaving out one or two hides more than it saves. */
const SLACK = 2;
const OTHER = "Other";
const NONE = "None";
const LOCALE = "en-US";
const DAY_MS = 86_400_000;
const MAX_TITLE = 80;
/** The longest run of buckets each interval draws before the next one up reads better. */
const MOST_BUCKETS: Record<ChartInterval, number> = { day: 92, week: 80, month: 60, quarter: 40, year: 40 };

const utc = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
const isoOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value);
const written = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", ...options }).format(utc(iso));

/** The first day of the bucket a date falls in. */
function bucketOf(iso: string, interval: ChartInterval): string {
  const day = iso.slice(0, 10);
  if (interval === "day") return day;
  if (interval === "year") return `${day.slice(0, 4)}-01-01`;
  if (interval === "month") return `${day.slice(0, 7)}-01`;
  if (interval === "quarter") return `${day.slice(0, 4)}-${String(Math.floor((Number(day.slice(5, 7)) - 1) / 3) * 3 + 1).padStart(2, "0")}-01`;
  const ms = utc(day);
  return isoOf(ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY_MS);
}

function nextBucket(start: string, interval: ChartInterval): string {
  if (interval === "day") return isoOf(utc(start) + DAY_MS);
  if (interval === "week") return isoOf(utc(start) + 7 * DAY_MS);
  const date = new Date(utc(start));
  date.setUTCMonth(date.getUTCMonth() + { month: 1, quarter: 3, year: 12 }[interval]);
  return isoOf(date.getTime());
}

/** Every bucket from the first date to the last, the empty ones included, so a gap in the records is a gap in the chart. */
function bucketsBetween(from: string, to: string, interval: ChartInterval): string[] {
  const buckets: string[] = [];
  for (let at = bucketOf(from, interval); at <= to && buckets.length <= 1000; at = nextBucket(at, interval)) buckets.push(at);
  return buckets;
}

function bucketLabel(start: string, interval: ChartInterval, oneYear: boolean): string {
  if (interval === "year") return start.slice(0, 4);
  if (interval === "quarter") return `Q${Math.floor(Number(start.slice(5, 7)) / 3) + 1} ${start.slice(0, 4)}`;
  if (interval === "month") return written(start, oneYear ? { month: "short" } : { month: "short", year: "numeric" });
  return written(start, oneYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}

/** A year earlier, on the same day; February 29 falls back to the 28th. */
const yearBefore = (iso: string) => {
  const year = String(Number(iso.slice(0, 4)) - 1);
  return iso.slice(5, 10) === "02-29" ? `${year}-02-28` : `${year}${iso.slice(4, 10)}`;
};

const round = (value: number | null) => (value === null || !Number.isFinite(value) ? null : Math.round(value * 100) / 100);

/** A bin width people count in: 1, 2 or 5 times a power of ten. */
function niceStep(span: number): number {
  const raw = span / BINS || 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  return power * (raw / power <= 1 ? 1 : raw / power <= 2 ? 2 : raw / power <= 5 ? 5 : 10);
}

const METRIC_WORDS: Record<string, string> = { sum: "", avg: "Average", min: "Lowest", max: "Highest", p50: "Median", p90: "90th percentile", p95: "95th percentile", p99: "99th percentile" };
const lower = (word: string) => (/^[A-Z][a-z]/.test(word) ? word[0].toLowerCase() + word.slice(1) : word);
const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

/* --------------------------------------------------------------- the plan */

type Group = { label: string; rows: DataTableRow[] };

/**
 * The chart an ask makes over a table, or what stops it. Every rule a kind
 * has is checked here and nowhere else, whoever asks (Rift AI's draw_chart, an
 * agent's demo_query), and an error says what to ask instead.
 */
export function planChart(source: ChartSource, ask: ChartAsk): ChartPlan {
  const columns = new Map(source.columns.map((column) => [column.key, column]));
  const header = (key: string) => columns.get(key)?.header ?? key;
  /* The table's own rule about what its money counts, asked for by hand, is that rule: said once, in its own words. */
  const leaveOut = source.rules?.leaveOut;
  const isLeaveOut = (filter: Filter) =>
    leaveOut !== undefined &&
    filter.column === leaveOut.column &&
    ["isNoneOf", "isNot"].includes(filter.operator) &&
    [filter.value].flat().length === leaveOut.values.length &&
    [filter.value].flat().every((value) => leaveOut.values.includes(String(value)));
  const asked = ask.filters ?? [];
  const filters = asked.filter((filter) => !isLeaveOut(filter));
  const saidLeaveOut = filters.length < asked.length;
  const measures = ask.measures ?? [];
  const notes: string[] = [];

  /* What it names must be there. */
  if (!measures.length) return { error: "Give at least one measure." };
  if (ask.kind && !(ask.kind in CHART_KINDS)) return { error: `No chart ${ask.kind}. The kinds are ${CHART_KIND_IDS.join(", ")}.` };
  if (ask.interval && ask.interval !== WEEKDAY && !CHART_INTERVALS.includes(ask.interval)) return { error: `interval is one of ${[...CHART_INTERVALS, WEEKDAY].join(", ")}.` };
  for (const key of [ask.group_by, ask.split_by]) if (key && !columns.has(key)) return { error: `The ${source.noun} table has no column ${key}.` };
  if (ask.split_by && ask.split_by === ask.group_by) return { error: "split_by must be a different column from group_by." };
  const filterProblems = source.problems(filters);
  if (filterProblems.length) return { error: filterProblems.join(" ") };
  for (const { metric, column, over } of measures) {
    if (over) {
      const bad = [column, over].find((key) => !key || !["number", "currency", "duration"].includes(columns.get(key)?.type ?? ""));
      if (metric !== "sum" || bad !== undefined) return { error: `over makes one total a percentage of another: use metric sum with two columns that hold amounts${bad && columns.has(bad) ? `, and ${header(bad)} is not one` : ""}.` };
    }
    if (metric !== RATE && !source.metrics.includes(metric)) return { error: `No metric ${metric}. The metrics are ${[...source.metrics, RATE].join(", ")}.` };
    if (metric === "count" || metric === "margin_rate") continue;
    if (!column) return { error: `${metric} needs a column.` };
    const type = columns.get(column)?.type;
    if (!columns.has(column)) return { error: `The ${source.noun} table has no column ${column}.` };
    if (metric === RATE ? type !== "checkbox" : !["number", "currency", "progress", "duration"].includes(type ?? "")) return { error: metric === RATE ? `rate needs a yes or no column, and ${header(column)} is not one.` : `${header(column)} is not a number, so it has no ${metric}. Use count.` };
  }

  /* Money keeps the page's own rule about which rows it counts, unless the ask is about that column. */
  const leaves = saidLeaveOut || Boolean(
    leaveOut && ask.group_by !== leaveOut.column && ask.split_by !== leaveOut.column && !filters.some((filter) => filter.column === leaveOut.column) && measures.some(({ metric, column, over }) => leaveOut.measures.includes(column ?? metric) || (over ? leaveOut.measures.includes(over) : false)),
  );
  /* A rate is a share of the rows that have an answer. Drawn alone, those are the rows behind the chart too. */
  const rates = source.rules?.rates;
  const isRated = ({ metric, column }: ChartMeasure) => rates !== undefined && metric === RATE && column === rates.of;
  /* So is a split by that column: a row with no answer yet belongs to neither side. */
  const answered = rates !== undefined && (measures.every(isRated) || ask.group_by === rates.of || ask.split_by === rates.of);
  let ran: Filter[] = [
    ...filters,
    ...(leaves ? [{ column: leaveOut!.column, operator: "isNoneOf", value: [...leaveOut!.values] } as Filter] : []),
    ...(answered ? [{ column: rates!.column, operator: "isAnyOf", value: [...rates!.values] } as Filter] : []),
  ];

  /* How a measure is written, and what it is called. */
  const formatOf = ({ metric, column, over }: ChartMeasure): ChartFormat => {
    const col = column ? columns.get(column) : undefined;
    if (over || metric === RATE || metric === "margin_rate" || col?.type === "progress" || (metric !== "count" && col?.header.endsWith("%"))) return { style: "percent", digits: 1 };
    if (metric === "count") return { style: "number", digits: 0 };
    if (col?.type === "currency") return { style: "currency", currency: col.format?.currency ?? "USD", digits: metric === "sum" ? 0 : (col.format?.fractionDigits ?? 2), locale: col.format?.locale };
    return { style: "number", digits: metric === "sum" && col?.type !== "duration" ? (col?.format?.fractionDigits ?? 0) : 1 };
  };
  const nameOf = ({ metric, column, over }: ChartMeasure): string => {
    if (over) return `${header(column!)} as % of ${lower(header(over))}`;
    if (metric === "count") return capital(source.noun);
    if (metric === "margin_rate") return "Margin %";
    if (metric === RATE) return `${header(column!)} %`;
    const name = columns.get(column!)?.type === "duration" ? "Hours" : header(column!);
    return METRIC_WORDS[metric] ? `${METRIC_WORDS[metric]} ${lower(name)}` : name;
  };
  const valueOf = (measure: ChartMeasure, rows: DataTableRow[]): number | null => {
    if (measure.metric === RATE) {
      const known = rows.filter((row) => typeof row.values[measure.column!] === "boolean" && (!isRated(measure) || rates!.values.includes(String(row.values[rates!.column]))));
      return known.length ? round((known.filter((row) => row.values[measure.column!] === true).length / known.length) * 100) : null;
    }
    if (measure.over) {
      const [part, whole] = [measure.column!, measure.over].map((column) => source.calculate({ metric: "sum", column }, rows));
      return whole ? round(((part ?? 0) / whole) * 100) : null;
    }
    const value = source.calculate(measure, rows);
    /* Time is kept in minutes and read in hours. */
    return round(value !== null && measure.metric !== "count" && columns.get(measure.column ?? "")?.type === "duration" ? value / 60 : value);
  };
  const adds = ({ metric, over }: ChartMeasure) => !over && (metric === "count" || metric === "sum");
  const formats = measures.map(formatOf);
  const sameUnit = formats.every((format) => format.style === formats[0].style);
  const groupColumn = ask.group_by ? columns.get(ask.group_by)! : null;
  const ordered = groupColumn ? groupColumn.type === "date" || ["number", "currency", "progress", "duration"].includes(groupColumn.type ?? "") : false;
  const dated = groupColumn?.type === "date";
  const weekly = dated && ask.interval === WEEKDAY;

  /* The kind: the one asked for, or the one that suits. */
  const kind: ChartKind =
    ask.kind ??
    (!groupColumn
      ? "gauge"
      : measures.length === 2 && !sameUnit
        ? "combo"
        : dated && !weekly
          ? "line"
          : ask.split_by
            ? adds(measures[0])
              ? "stacked-bar"
              : "radar"
            : "bar");
  const rule: KindRule = CHART_KINDS[kind];

  /* What the kind needs. */
  if (kind === "gauge") {
    if (groupColumn) return { error: "A gauge shows one figure: leave out group_by, or use radial for one rate per group." };
    if (formats[0].style !== "percent") return { error: "A gauge needs a percentage (margin_rate, rate, a sum over another, or the average of a % column). For a single other figure, say it in words: it needs no chart." };
  } else if (!groupColumn) return { error: `A ${kind} chart needs group_by. For a single figure, say it in words: it needs no chart.` };
  if (measures.length < rule.measures[0] || measures.length > rule.measures[1]) {
    const [min, max] = rule.measures;
    return { error: `A ${kind} chart takes ${min === max ? min : `${min} to ${max}`} measure${max === 1 ? "" : "s"}. ${measures.length === 2 ? "For two measures, use combo, or scatter for one point per group." : "Leave some out, or draw them one at a time."}` };
  }
  if (rule.group === "ordered" && !ordered) return { error: `A ${kind} chart runs along dates or numbers, and ${groupColumn!.header} is neither. Use bar.` };
  if (kind === "calendar" && !dated) return { error: "A calendar needs a date column in group_by." };
  if (ask.split_by && !rule.split) return { error: `A ${kind} chart cannot be split. Use ${adds(measures[0]) ? "stacked-bar" : dated ? "line" : "radar"} for the split, or leave out split_by.` };
  if (ask.split_by && measures.length > 1 && kind !== "scatter") return { error: "Split one measure, or draw several measures with no split, not both." };
  if (kind === "stacked-bar" && !ask.split_by) return { error: "A stacked bar needs split_by. With no split, use bar." };
  if ((rule.whole || (kind === "area" && ask.split_by)) && !adds(measures[0])) return { error: `A ${kind} chart's parts add up to a whole, and ${lower(nameOf(measures[0]))} does not add up. Use ${dated ? "line" : ask.split_by ? "radar" : "bar"}.` };
  if (measures.length > 1 && !sameUnit && kind !== "combo" && kind !== "scatter") return { error: `${measures.map(nameOf).join(" and ")} are in different units, so one axis cannot show them. Use combo for two.` };
  if (ask.compare_year && (kind !== "line" || !dated || ask.split_by || measures.length > 1)) return { error: "compare_year draws one measure over dates as a line, with no split." };

  if (weekly && (kind === "calendar" || ask.compare_year)) return { error: "A weekday chart puts every Monday together, and so on: use bar, with no compare_year." };
  if (ask.running && (!dated || weekly || !["line", "area"].includes(kind) || !measures.every(adds))) return { error: "running adds up a count or a sum over dates: use line or area, with a date in group_by." };

  let matched = source.match(ran, ask.search);
  if (!matched.length) return { error: `No ${source.noun} match, so there is nothing to draw. Say so, or ask with other filters.` };

  /* The groups. */
  const key = ask.group_by ?? "";
  const text = (column: string, raw: unknown) => (raw == null || raw === "" ? (source.rules?.blanks?.[column] ?? NONE) : typeof raw === "boolean" ? (raw ? "Yes" : "No") : (columns.get(column)?.options?.find((option) => option.value === raw)?.label ?? String(raw)));
  const groupBy = (rows: DataTableRow[], column: string): Map<string, DataTableRow[]> => {
    const groups = new Map<string, DataTableRow[]>();
    for (const row of rows) {
      const raw = row.values[column];
      for (const value of Array.isArray(raw) ? (raw.length ? raw : [null]) : [raw]) {
        const label = text(column, value);
        const list = groups.get(label);
        if (list) list.push(row);
        else groups.set(label, [row]);
      }
    }
    return groups;
  };
  const optionOrder = (column: string) => new Map((columns.get(column)?.options ?? []).map((option, index) => [option.label ?? option.value, index]));

  let groups: Group[] = [];
  let earlier: Group[] | null = null;
  let cut = false;
  let interval: ChartInterval | typeof WEEKDAY | null = null;
  let span: [string, string] | null = null;

  if (kind === "gauge") groups = [{ label: nameOf(measures[0]), rows: matched }];
  else if (weekly) {
    const known = matched.filter((row) => isDate(row.values[key]));
    if (!known.length) return { error: `None of these ${source.noun} has a ${lower(header(key))} date.` };
    interval = WEEKDAY;
    /* Monday first: January 1, 2024 was one. */
    groups = Array.from({ length: 7 }, (_, day) => ({ label: written(`2024-01-0${day + 1}`, { weekday: "short" }), rows: known.filter((row) => new Date(utc(String(row.values[key]))).getUTCDay() === (day + 1) % 7) }));
  } else if (dated) {
    const rowsWithDate = matched.filter((row) => isDate(row.values[key]));
    if (!rowsWithDate.length) return { error: `None of these ${source.noun} has a ${lower(header(key))} date.` };
    const [first, to] = rowsWithDate.reduce(([low, high], row) => [String(row.values[key]) < low ? String(row.values[key]).slice(0, 10) : low, String(row.values[key]) > high ? String(row.values[key]).slice(0, 10) : high], ["9999", "0000"]);
    let from = first;
    /* A comparison, or a calendar, with no dates asked for covers the last twelve months. */
    const bounded = filters.some((filter) => filter.column === key);
    if (!bounded && kind === "calendar") from = [from, isoOf(utc(yearBefore(to)) + DAY_MS)].sort()[1];
    /* Whole months, this one included, so no sliver of a month opens the chart. */
    const twelveMonths = nextBucket(`${yearBefore(to).slice(0, 7)}-01`, "month");
    if (!bounded && ask.compare_year) from = [from, twelveMonths].sort()[1];
    /* Dates that name both years mean the later one, since the earlier is drawn beside it. */
    if (bounded && ask.compare_year && utc(to) - utc(from) > 370 * DAY_MS) {
      const later = `${Number(from.slice(0, 4)) + 1}${from.slice(4)}`;
      from = later > twelveMonths ? later : twelveMonths;
    }
    if (kind === "calendar" && utc(to) - utc(from) > 370 * DAY_MS) from = isoOf(utc(to) - 370 * DAY_MS);
    span = [from, to];
    /* The rows behind the chart are the ones it draws. */
    if (from > first) {
      ran = [...ran, { column: key, operator: "between", value: [from, to] } as Filter];
      matched = rowsWithDate.filter((row) => String(row.values[key]).slice(0, 10) >= from);
    }
    const days = (utc(to) - utc(from)) / DAY_MS;
    let step: ChartInterval = kind === "calendar" ? "day" : ((ask.interval as ChartInterval | null | undefined) ?? (days <= 31 ? "day" : days <= 120 ? "week" : days <= 1100 ? "month" : "quarter"));
    if (kind !== "calendar") while (step !== "year" && bucketsBetween(from, to, step).length > Math.min(MOST_BUCKETS[step], rule.most)) step = CHART_INTERVALS[CHART_INTERVALS.indexOf(step) + 1];
    if (ask.interval && step !== ask.interval && kind !== "calendar") notes.push(`That is too many ${ask.interval}s to read, so it is drawn by ${step}.`);
    interval = step;
    const starts = bucketsBetween(from, to, step);
    const byBucket = (rows: DataTableRow[], shift: (iso: string) => string = (iso) => iso) => {
      const map = new Map<string, DataTableRow[]>();
      for (const row of rows) {
        const at = bucketOf(shift(String(row.values[key])), step);
        const list = map.get(at);
        if (list) list.push(row);
        else map.set(at, [row]);
      }
      return map;
    };
    const oneYear = starts.length <= 1 || (step === "month" ? starts.length <= 12 : days <= 366 && step !== "quarter");
    const labels = starts.map((start) => (kind === "calendar" ? start : bucketLabel(start, step, oneYear)));
    const inSpan = rowsWithDate.filter((row) => String(row.values[key]).slice(0, 10) >= from);
    const now = byBucket(inSpan);
    groups = starts.map((start, index) => ({ label: labels[index], rows: now.get(start) ?? [] }));
    if (ask.compare_year) {
      const [beforeFrom, beforeTo] = [yearBefore(from), yearBefore(to)];
      const then = source.match(ran.filter((filter) => filter.column !== key), ask.search).filter((row) => isDate(row.values[key]) && String(row.values[key]).slice(0, 10) >= beforeFrom && String(row.values[key]).slice(0, 10) <= beforeTo);
      if (!then.length) return { error: "There are no records a year before that to compare with. Draw it without compare_year." };
      /* The same days a year on: weeks are matched by their place, since their dates move. */
      const forward = (iso: string) => `${Number(iso.slice(0, 4)) + 1}${iso.slice(4, 10) === "-02-29" ? "-02-28" : iso.slice(4, 10)}`;
      const before = byBucket(then, forward);
      earlier = starts.map((start, index) => ({ label: labels[index], rows: before.get(start) ?? [] }));
    }
    if (source.today && kind !== "calendar" && step !== "day" && nextBucket(starts.at(-1)!, step) > isoOf(utc(source.today) + DAY_MS) && to.slice(0, 7) === source.today.slice(0, 7)) notes.push(`${labels.at(-1)} is still under way, so its figure is to date.`);
  } else if (ordered) {
    const values = matched.map((row) => row.values[key]).filter((value): value is number => typeof value === "number");
    if (!values.length) return { error: `None of these ${source.noun} has a ${lower(header(key))}.` };
    const distinct = [...new Set(values)].sort((a, b) => a - b);
    if (distinct.length <= 15) groups = distinct.map((value) => ({ label: String(value), rows: matched.filter((row) => row.values[key] === value) }));
    else {
      const [low, high] = [distinct[0], distinct.at(-1)!];
      /* A few far larger than the rest would leave everything else in one bar, so the last range is open. */
      const usual = [...values].sort((a, b) => a - b)[Math.floor(values.length * 0.95)];
      const long = usual > low && high - low > 2.5 * (usual - low);
      const step = niceStep((long ? usual : high) - low);
      const first = Math.floor(low / step) * step;
      const last = Math.floor(((long ? usual : high) - first) / step) + (long ? 1 : 0);
      const compact = new Intl.NumberFormat(LOCALE, { notation: "compact", maximumFractionDigits: 1 });
      const bins = new Map<number, DataTableRow[]>();
      for (const row of matched) {
        const value = row.values[key];
        if (typeof value !== "number") continue;
        const at = Math.min(Math.floor((value - first) / step), last);
        const bin = bins.get(at);
        if (bin) bin.push(row);
        else bins.set(at, [row]);
      }
      groups = Array.from({ length: last + 1 }, (_, at) => ({ label: long && at === last ? `${compact.format(first + at * step)} and over` : `${compact.format(first + at * step)} to ${compact.format(first + (at + 1) * step)}`, rows: bins.get(at) ?? [] }));
    }
  } else if (kind === "funnel") {
    const stages = source.rules?.stages;
    if (!stages || stages.column !== key) return { error: stages ? `A funnel runs over ${header(stages.column)}. Use bar for ${header(key)}.` : `The ${source.noun} table has no stages to run a funnel over. Use bar.` };
    const place = (row: DataTableRow) => {
      const value = String(row.values[key]);
      return stages.order.indexOf(stages.reached?.[value] ?? value);
    };
    groups = stages.order.map((stage, index) => ({ label: text(key, stage), rows: matched.filter((row) => place(row) >= index) }));
    const never = matched.filter((row) => place(row) < 0);
    if (never.length) notes.push(`${never.length.toLocaleString(LOCALE)} ${source.noun} reached no stage and are left out: ${[...new Set(never.map((row) => text(key, row.values[key])))].join(", ")}.`);
  } else {
    groups = [...groupBy(matched, key)].map(([label, rows]) => ({ label, rows }));
    /* A radar keeps its columns' own order; everything else reads largest first. */
    const order = optionOrder(key);
    if (kind === "radar" && order.size) groups.sort((a, b) => (order.get(a.label) ?? 99) - (order.get(b.label) ?? 99));
    else groups.sort((a, b) => (valueOf(measures[0], b.rows) ?? -Infinity) - (valueOf(measures[0], a.rows) ?? -Infinity));
    const keep = ask.limit && ask.limit > 0 ? Math.floor(ask.limit) : null;
    const ranks = kind === "bar" || kind === "stacked-bar" || kind === "combo";
    const most = Math.min(keep ?? (ranks ? RANKED : rule.most), rule.most);
    if (groups.length > most + (ranks && !keep ? SLACK : 0)) {
      const all = groups.length;
      if (rule.whole && kind !== "stacked-bar") {
        /* A whole keeps every part: the small ones are one part together. */
        const rest = groups.slice(most - 1).filter((group) => group.label !== OTHER);
        groups = [...groups.slice(0, most - 1), { label: `${OTHER} (${rest.length})`, rows: rest.flatMap((group) => group.rows) }];
      } else {
        groups = groups.slice(0, most);
        cut = true;
        notes.push(`Only the top ${most} of ${all.toLocaleString(LOCALE)} by ${lower(nameOf(measures[0]))} are drawn: call none of them the lowest.`);
      }
    }
  }
  if (rule.least && groups.length < rule.least) return { error: `That leaves ${groups.length} group${groups.length === 1 ? "" : "s"}, too few for a ${kind} chart. ${groups.length === 1 ? "Widen the filters, or say the figure in words." : "Use bar."}` };

  /* The series, and a value for each in every group. */
  let series: ChartSeries[];
  let data: ChartSpec["data"];
  if (ask.split_by && kind !== "scatter") {
    const parts = [...groupBy(groups.flatMap((group) => group.rows), ask.split_by)].sort((a, b) => (adds(measures[0]) ? (valueOf(measures[0], b[1]) ?? 0) - (valueOf(measures[0], a[1]) ?? 0) : b[1].length - a[1].length));
    const kept = parts.length > MAX_SPLITS + 1 ? parts.slice(0, MAX_SPLITS) : parts;
    const names = kept.map(([label]) => label);
    const order = optionOrder(ask.split_by);
    if (order.size) names.sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99));
    const more = parts.length - kept.length;
    if (more) notes.push(adds(measures[0]) ? `The ${more} smallest are together as ${OTHER}.` : `The ${MAX_SPLITS} with the most ${source.noun}, of ${parts.length}.`);
    const drawn = more && adds(measures[0]) ? [...names, OTHER] : names;
    series = drawn.map((label, index) => ({ key: `s${index}`, label, format: formats[0] }));
    data = groups.map((group) => {
      const inGroup = groupBy(group.rows, ask.split_by!);
      return {
        label: group.label,
        ...Object.fromEntries(drawn.map((label, index) => [`s${index}`, valueOf(measures[0], label === OTHER && more ? [...inGroup].filter(([name]) => !names.includes(name)).flatMap(([, rows]) => rows) : (inGroup.get(label) ?? [])) ?? (adds(measures[0]) ? 0 : null)])),
      };
    });
  } else {
    series = measures.map((measure, index) => ({ key: `s${index}`, label: nameOf(measure), format: formats[index] }));
    data = groups.map((group) => ({ label: group.label, ...Object.fromEntries(measures.map((measure, index) => [`s${index}`, valueOf(measure, group.rows) ?? (adds(measure) ? 0 : null)])) }));
    if (ask.split_by) data = data.map((row, index) => ({ ...row, split: text(ask.split_by!, groups[index].rows[0]?.values[ask.split_by!]) }));
    if (earlier) {
      series = [{ ...series[0], label: "This year" }, { key: "s1", label: "Year before", format: formats[0], dashed: true }];
      data = data.map((row, index) => ({ ...row, s1: valueOf(measures[0], earlier![index].rows) ?? (adds(measures[0]) ? 0 : null) }));
    }
  }
  if (ask.running)
    for (const { key: at } of series) {
      let sum = 0;
      data = data.map((row) => ({ ...row, [at]: round((sum += Number(row[at] ?? 0))) }));
    }
  /* A point with half its place, or a ring with no figure, cannot be drawn. */
  if (kind === "scatter" || kind === "radial" || kind === "bar") data = data.filter((row) => series.every(({ key: at }) => row[at] !== null));
  if (kind === "scatter" && new Set(data.map((row) => row.split)).size > MAX_SPLITS + 2) return { error: `${header(ask.split_by!)} has too many values to colour points by. Leave out split_by.` };
  if (!data.length || data.every((row) => series.every(({ key: at }) => row[at] === null))) return { error: "There is no figure to draw there. Ask with other filters." };
  if ((kind === "donut" || kind === "treemap") && data.some((row) => Number(row.s0) < 0)) return { error: `Some of it is negative, which a ${kind} cannot show. Use bar.` };
  if (rule.whole && data.every((row) => series.every(({ key: at }) => !row[at]))) return { error: "It adds up to nothing, so there is nothing to draw. Say that in words." };

  /* What ran, in words: never the model's. */
  const dateColumn = dated ? key : source.columns.find((column) => column.type === "date")?.key;
  /* Narrowed by another date (promised, beside placed), the days these rows happen to span are left out, since they read as the ones asked for; days that were asked for say which date they are. */
  const twoDates = filters.some((filter) => filter.column !== dateColumn && source.columns.some((column) => column.key === filter.column && column.type === "date"));
  if (!span && dateColumn && (!twoDates || filters.some((filter) => filter.column === dateColumn))) {
    const dates = matched.map((row) => row.values[dateColumn]).filter(isDate).map((date) => date.slice(0, 10)).sort();
    if (dates.length) span = [dates[0], dates.at(-1)!];
  }
  const period = span && `${twoDates ? `${header(dateColumn!)} ` : ""}${periodWords(span)}`;
  const measured = measures.map(nameOf).map((name, index) => (index ? lower(name) : name)).join(" and ") + (ask.running ? ", running total" : "");
  const narrowed = filters.filter((filter) => filter.column !== dateColumn).map((filter) => filterWords(filter, header(filter.column), (value) => text(filter.column, value)));
  if (ask.search?.trim()) narrowed.push(`matching “${ask.search.trim()}”`);
  const by = groupColumn ? ` by ${interval ?? lower(groupColumn.header)}` : "";
  const title = ask.title?.trim().slice(0, MAX_TITLE) || `${measured}${by}${ask.split_by ? ` and ${lower(header(ask.split_by))}` : ""}`;
  const subtitle = [measured, period, ...narrowed, leaves ? leaveOut!.note : null, answered || measures.some(isRated) ? rates!.note : null].filter(Boolean).join(" · ");

  return {
    spec: { kind, title, subtitle, data, series, groupLabel: groupColumn?.header ?? "", ranked: !ordered && kind !== "gauge" && kind !== "funnel", ...(cut ? { cut } : {}), ...(ask.running ? { running: true } : {}), rows: { table: source.table, noun: source.noun, filters: ran, search: ask.search?.trim() ?? "", count: matched.length } },
    notes,
    total:
      measures.length === 1 && adds(measures[0]) && kind !== "funnel"
        ? { now: valueOf(measures[0], dated ? groups.flatMap((group) => group.rows) : matched) ?? 0, ...(earlier ? { yearBefore: valueOf(measures[0], earlier.flatMap((group) => group.rows)) ?? 0 } : {}) }
        : null,
    ...(leaveOut && !leaves && !filters.some((filter) => filter.column === leaveOut.column) && !answered ? { includes: leaveOut.included } : {}),
  };
}

/** A span of days as people say it: whole months by month, anything shorter by day. */
function periodWords([from, to]: [string, string]): string {
  const long = utc(to) - utc(from) > 45 * DAY_MS;
  if (from === to) return written(from, { month: "short", day: "numeric", year: "numeric" });
  if (long) return `${written(from, { month: "short", year: "numeric" })} to ${written(to, { month: "short", year: "numeric" })}`;
  return `${written(from, { month: "short", day: "numeric" })} to ${written(to, { month: "short", day: "numeric", year: "numeric" })}`;
}

const OPERATOR_WORDS: Partial<Record<DataTableFilter["operator"], string>> = { isNot: "not", neq: "not", isNoneOf: "not", hasNoneOf: "without", notContains: "without", gt: "over", gte: "at least", lt: "under", lte: "at most", before: "before", after: "after", contains: "with", startsWith: "starting", endsWith: "ending", isEmpty: "empty", isNotEmpty: "not empty", isChecked: "yes", isNotChecked: "no" };

/** A filter as a few words on a subtitle: "Segment Enterprise", "Status not Cancelled". A whole number of four digits or fewer is written plain, so a year reads "Year 2026". */
function filterWords(filter: Filter, header: string, label: (value: unknown) => string): string {
  const word = OPERATOR_WORDS[filter.operator];
  const values = isValuelessOperator(filter.operator) ? [] : Array.isArray(filter.value) ? filter.value : [filter.value];
  const said = filter.operator === "between" ? (values.length === 2 && values.every(isDate) ? periodWords([String(values[0]).slice(0, 10), String(values[1]).slice(0, 10)]) : values.map(String).join(" to ")) : values.length > 3 ? `${values.length} chosen` : values.map((value) => (typeof value === "number" ? (Number.isInteger(value) && Math.abs(value) < 10_000 ? String(value) : value.toLocaleString(LOCALE)) : label(value))).join(" or ");
  return [header, word, said].filter(Boolean).join(" ");
}

/* ----------------------------------------------------- values, in words */

/** What a press on a chart's way to its rows says, in the reader's words. The home page's recording has its reply saved under them. */
export const showRowsSays = (noun: string) => `Show me the ${noun} behind that chart`;

/** A value written in full, as a tooltip or a reply says it. */
export function chartValue(value: number, format: ChartFormat, compact = false): string {
  const locale = format.locale ?? LOCALE;
  const digits = compact ? { notation: "compact" as const, maximumFractionDigits: 1 } : { maximumFractionDigits: format.digits, minimumFractionDigits: format.style === "currency" ? format.digits : 0 };
  if (format.style === "percent") return `${new Intl.NumberFormat(locale, { maximumFractionDigits: compact ? 0 : format.digits }).format(value)}%`;
  if (format.style === "currency") return new Intl.NumberFormat(locale, { style: "currency", currency: format.currency ?? "USD", currencyDisplay: "narrowSymbol", ...digits }).format(value);
  return new Intl.NumberFormat(locale, digits).format(value);
}

/* ------------------------------------------------------------- for a model */

/** The most points a reply is told; a longer chart gives its ends and extremes. */
const MAX_TOLD = 40;

/**
 * A planned chart as a model reads it: what was drawn, its figures as they are
 * written on it, and what was left out, so the words beside a chart match it.
 */
export function chartFacts({ spec, notes, total, includes }: Extract<ChartPlan, { spec: ChartSpec }>) {
  /* Stacked parts are read by what they add up to, not by the first of them. */
  const stacked = spec.kind === "stacked-bar" || (spec.kind === "area" && spec.series.length > 1);
  const size = (row: ChartSpec["data"][number]) => (stacked ? spec.series.reduce((sum, series) => sum + Number(row[series.key] ?? 0), 0) : Number(row[spec.series[0].key]));
  const said = (row: ChartSpec["data"][number]) => `${row.label}: ${spec.series.map((series) => `${spec.series.length > 1 ? `${series.label} ` : ""}${row[series.key] === null ? "none" : chartValue(Number(row[series.key]), series.format)}`).join(", ")}${stacked ? `, ${chartValue(size(row), spec.series[0].format)} in all` : ""}`;
  const first = spec.series[0];
  const ranked = [...spec.data].filter((row) => row[first.key] !== null).sort((a, b) => size(b) - size(a));
  /* A running total is always highest at its end: what tells is where it rose most. */
  const rises = spec.running ? spec.data.map((row, index) => ({ label: row.label, by: size(row) - (index ? size(spec.data[index - 1]) : 0) })).sort((a, b) => b.by - a.by) : [];
  /* Which line or side is ahead, group by group, so a reply never has to work out an "always". */
  const sided = !stacked && spec.series.length > 1 && spec.kind !== "scatter" && spec.series.every(({ format }) => format.style === first.format.style);
  const ahead = !sided
    ? null
    : spec.series.flatMap(({ key, label }) => {
        const led = spec.data.filter((row) => row[key] !== null && spec.series.every((other) => other.key === key || row[other.key] === null || Number(row[key]) > Number(row[other.key])));
        return led.length ? [`${label} in ${led.length === spec.data.length ? `all ${led.length}` : `${led.length} of ${spec.data.length}${led.length <= 3 ? ` (${led.map((row) => row.label).join(", ")})` : ""}`}`] : [];
      });
  return {
    drawn: spec.kind,
    title: spec.title,
    covers: spec.subtitle,
    counted: `${spec.rows.count.toLocaleString(LOCALE)} ${spec.rows.noun}${includes ? `. ${includes}` : ""}`,
    drawn_groups: spec.data.length,
    ...(spec.data.length <= MAX_TOLD ? { points: spec.data.map(said) } : { points_count: spec.data.length, first: said(spec.data[0]), last: said(spec.data.at(-1)!) }),
    ...(rises.length ? { rose_most: `${rises[0].label}, by ${chartValue(rises[0].by, first.format)}` } : ranked.length > 1 ? { highest: said(ranked[0]), ...(spec.cut ? {} : { lowest: said(ranked.at(-1)!) }) } : {}),
    ...(ahead?.length ? { ahead } : {}),
    ...(total ? { total: chartValue(total.now, first.format) } : {}),
    ...(total?.yearBefore !== undefined ? { total_year_before: chartValue(total.yearBefore, first.format) } : {}),
    ...(notes.length ? { notes } : {}),
  };
}

const kindLines = CHART_KIND_IDS.map((id) => `${id}: ${CHART_KINDS[id].use}`).join("; ");

/** What draw_chart does, for a model: built from the kinds, so a new one needs no words here. */
export const CHART_TOOL_DESCRIPTION =
  "Draws a chart in the reply from the records, worked out here from what you ask for, and returns its figures. You choose what to measure and by what; you never supply a value. " +
  `Use it when asked to chart, graph, plot, draw or show something as a picture, or to change a chart you just drew (send the whole ask again with the change). Kinds: ${kindLines}. ` +
  "Leave kind null unless the reader named one or the shape clearly needs another: the best fit is picked. An error says what to ask instead: fix the ask and call it again.";

/** When to draw and how to speak of it, for an assistant's prompt. It names no table, so every app's assistant is told the same. */
export const CHARTS_PROMPT = `Drawing charts:
- Call draw_chart when asked for a chart, graph, plot or picture of the records, or to show a trend or a breakdown over time. A plain question for a figure is answered in words, and a request to filter, sort or find rows is a table's own controls', or find_records'.
- Asked for a chart, draw it, even when a page already shows one like it.
- One chart per reply unless they ask for more. Name a kind only when they do or the shape clearly needs one; when the kind they named cannot show it, the tool says why: draw the nearest one that can and say so.
- A chart covers the period they name. With none named, a trend covers the last twelve whole months, this one included, and anything else the period they are looking at. The table's other filters come along only when they mean what the table shows ("chart these").
- Leave out what the table never counts in its money (cancelled or voided records) to the tool: it does it and says so on the chart, so add no filter for it.
- To compare how often something happens between groups, chart its rate, not its count: groups differ in size.
- For a pattern within the week, group by the date with interval weekday; only for a cumulative or running total, set running; for one amount as a share of another, give the measure's over.
- A chart reads one table. When what they compare sits in two, draw one of each, over the same dates. Two customers, regions or anything else from one column go on one chart: filter to them and split by that column.
- To change the chart you just drew ("by week", "as bars", "only wholesale"), call it again with the whole ask and that change.
- The chart is drawn above your words, with its title, its period and every value on it. Say in one or two sentences what it shows: the takeaway, with one or two figures, each copied from the chart's own result and never from another query. Give the highest, lowest, first, last, total or who is ahead as the result states them; never a range for part of the chart, or an every, never or only, that it does not state. Say something was left out only when covers says so. Never list its points, never describe how it looks, and never say you cannot draw. When the result has notes, say the one that changes how it reads.`;

/** The same for an agent, in its guide: it draws nothing itself, so it is told how to get the figures and how to put one in front of the person. */
export const AGENT_CHARTS =
  "For a chart, give demo_query a chart: it returns a planned one (kind, title, series and every point) from the records, by the same rules the page's assistant draws with, for you to draw or describe. " +
  "To draw one on the person's page, ask the page's assistant for it in words through demo_show's chat.message control. ";

/** The ask as JSON schema, less the table, which each caller names its own way. Columns are plain text: planChart holds each to the table's own. */
export const chartAskSchema = (filters: object, metrics: readonly string[]) => ({
  kind: { anyOf: [{ type: "string", enum: CHART_KIND_IDS }, { type: "null" }], description: "The kind of chart, or null for the best fit" },
  title: { type: "string", description: "A short plain title in sentence case, such as Net revenue by month. No period (the chart writes its own), no figures and no conclusions" },
  measures: {
    type: "array",
    description: "What to measure: usually one; two for combo and scatter (x, then y)",
    items: {
      type: "object",
      additionalProperties: false,
      required: ["metric", "column"],
      properties: {
        metric: { type: "string", enum: [...metrics, RATE], description: "rate is the share of rows where a yes or no column is yes" },
        column: { anyOf: [{ type: "string" }, { type: "null" }], description: "The column key it reads; null for count, and for a metric that reads no column of its own" },
        over: { anyOf: [{ type: "string" }, { type: "null" }], description: "With metric sum only: a second amount column the total is a percentage of, such as fees over the total for fees as a share of it; otherwise null" },
      },
    },
  },
  group_by: { anyOf: [{ type: "string" }, { type: "null" }], description: "The column key along the axis, one point, bar or slice per value; a date column for a trend; null only for a gauge" },
  interval: { anyOf: [{ type: "string", enum: [...CHART_INTERVALS, WEEKDAY] }, { type: "null" }], description: "For a date in group_by; null picks one that suits the span. weekday puts every Monday together, and so on, to compare the days of the week" },
  split_by: { anyOf: [{ type: "string" }, { type: "null" }], description: "A second column key, one series per value; null for one series" },
  compare_year: { type: "boolean", description: "True to draw the same period a year before beside it, on a line over dates" },
  running: { type: "boolean", description: "True only when they ask for a cumulative or running total: each period adds to the ones before it, on a line or area over dates. False for each period on its own, compared with last year included" },
  filters,
  search: { anyOf: [{ type: "string" }, { type: "null" }] },
  limit: { anyOf: [{ type: "integer" }, { type: "null" }], description: "How many groups to keep, largest first, when the reader says (top 5); null otherwise" },
});
export const CHART_ASK_KEYS = ["kind", "title", "measures", "group_by", "interval", "split_by", "compare_year", "running", "filters", "search", "limit"] as const;
