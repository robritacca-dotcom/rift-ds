/**
 * The dates every figure of the Rift demo can cover: whole months of the order
 * ledger, each beside the months it is measured against. One list for the
 * pages' filters, the Dashboard's sections and the reports, so "last 3 months"
 * is the same days everywhere. Pure, and it imports nothing.
 */

/* The ledger's first month, which every span below counts from; the last of them is October 2026. */
export const LEDGER_START = [2024, 11] as const;
export const LEDGER_MONTHS = 24;
export const LEDGER_SPAN = ["2024-11-01", "2026-10-30"] as const;

/**
 * The dates a page's key stats, or a section of the Dashboard, can cover, October first as it opens. Each
 * is whole months of the ledger, `from` up to but not including `to`, beside as
 * many months it is measured against: the ones just before, or the same ones a
 * year earlier where the dates are a year's.
 */
export const STATS_PERIODS = [
  { id: "this-month", label: "This month", dates: "October 2026", against: "September", from: 23, to: 24, before: 22 },
  { id: "last-month", label: "Last month", dates: "September 2026", against: "August", from: 22, to: 23, before: 21 },
  { id: "3-months", label: "Last 3 months", dates: "August to October 2026", against: "May to July", from: 21, to: 24, before: 18 },
  { id: "6-months", label: "Last 6 months", dates: "May to October 2026", against: "November to April", from: 18, to: 24, before: 12 },
  { id: "this-year", label: "This year", dates: "January to October 2026", against: "the same months of 2025", from: 14, to: 24, before: 2 },
  { id: "12-months", label: "Last 12 months", dates: "November 2025 to October 2026", against: "the 12 months before", from: 12, to: 24, before: 0 },
] as const;
export type StatsPeriod = (typeof STATS_PERIODS)[number];
export type StatsPeriodId = StatsPeriod["id"];
/** The control the filter registers, which an assistant and an agent set and the server reads the dates from. */
export const STATS_PERIOD_CONTROL = "stats.dates";
/** The dates by their id; October for anything else. */
export const statsPeriod = (id: unknown): StatsPeriod => STATS_PERIODS.find((period) => period.id === id) ?? STATS_PERIODS[0];

export const monthAt = (index: number) => {
  const months = LEDGER_START[0] * 12 + LEDGER_START[1] - 1 + index;
  return `${Math.floor(months / 12)}-${String((months % 12) + 1).padStart(2, "0")}`;
};
export const monthsFrom = (from: number, to: number) => Array.from({ length: to - from }, (_, at) => monthAt(from + at));
const daysOf = (from: number, to: number) => [`${monthAt(from)}-01`, `${monthAt(to - 1)}-31`] as const;
/** The days a period covers, and those it is measured against, inclusive. */
export const nowOf = ({ from, to }: StatsPeriod) => daysOf(from, to);
export const beforeOf = ({ from, to, before }: StatsPeriod) => daysOf(before, before + to - from);
/** The first and last day a period covers, as a date column's between filter takes them. */
export const periodDays = nowOf;
export const isOneMonth = ({ from, to }: StatsPeriod) => to - from === 1;
/** What a card calls its dates: the month, or the filter's own words for more than one. */
export const periodName = (period: StatsPeriod) => (isOneMonth(period) ? period.dates.split(" ")[0] : period.label);
