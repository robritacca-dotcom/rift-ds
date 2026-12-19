/**
 * The plain periods a log is filtered by (the Activity page's Date filter).
 * Weeks start on Monday, as the timesheet's do, and a period still running ends
 * today. Dates are YYYY-MM-DD in UTC, as every studio record is dated.
 */

import { addDays, mondayOf } from "@/data/studio-ledger";

export const PERIODS = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "this-week", label: "This week" },
  { value: "last-week", label: "Last week" },
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
] as const;

export type Period = (typeof PERIODS)[number]["value"];

/** A period's first and last day, counted from today. */
export function daysOf(period: Period, today: string): { from: string; to: string } {
  const monday = mondayOf(today);
  const first = `${today.slice(0, 7)}-01`;
  const lastMonthEnd = addDays(first, -1);
  switch (period) {
    case "today":
      return { from: today, to: today };
    case "yesterday":
      return { from: addDays(today, -1), to: addDays(today, -1) };
    case "this-week":
      return { from: monday, to: today };
    case "last-week":
      return { from: addDays(monday, -7), to: addDays(monday, -1) };
    case "this-month":
      return { from: first, to: today };
    case "last-month":
      return { from: `${lastMonthEnd.slice(0, 7)}-01`, to: lastMonthEnd };
  }
}

export const inPeriod = (day: string, period: Period, today: string) => {
  const { from, to } = daysOf(period, today);
  return day >= from && day <= to;
};
