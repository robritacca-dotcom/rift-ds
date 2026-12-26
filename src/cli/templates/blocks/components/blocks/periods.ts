/**
 * The plain periods the activity log's Date filter offers and its list is grouped by.
 * Weeks start on Monday, and a period still running ends
 * today. Dates are plain days, YYYY-MM-DD, in whatever zone `today` is.
 */


const DAY_MS = 86_400_000;

/** A date some days on, or back. */
export const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** The Monday of a day's week. */
const mondayOf = (day: string) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

export const PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this-week', label: 'This week' },
  { value: 'last-week', label: 'Last week' },
  { value: 'this-month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
] as const;

export type Period = (typeof PERIODS)[number]['value'];

/** A period's first and last day, counted from today. */
export function daysOf(period: Period, today: string): { from: string; to: string } {
  const monday = mondayOf(today);
  const first = `${today.slice(0, 7)}-01`;
  const lastMonthEnd = addDays(first, -1);
  switch (period) {
    case 'today':
      return { from: today, to: today };
    case 'yesterday':
      return { from: addDays(today, -1), to: addDays(today, -1) };
    case 'this-week':
      return { from: monday, to: today };
    case 'last-week':
      return { from: addDays(monday, -7), to: addDays(monday, -1) };
    case 'this-month':
      return { from: first, to: today };
    case 'last-month':
      return { from: `${lastMonthEnd.slice(0, 7)}-01`, to: lastMonthEnd };
  }
}

/** The group a day is listed under: the first period it falls in, so each day has one, and before those its month (YYYY-MM). */
export const groupOf = (day: string, today: string): Period | string => PERIODS.find(({ value }) => inPeriod(day, value, today))?.value ?? day.slice(0, 7);

export const inPeriod = (day: string, period: Period, today: string) => {
  const { from, to } = daysOf(period, today);
  return day >= from && day <= to;
};
