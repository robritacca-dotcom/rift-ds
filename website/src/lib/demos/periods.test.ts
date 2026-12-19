import { describe, expect, it } from "vitest";
import { daysOf, inPeriod } from "../../../../src/cli/templates/blocks/components/blocks/periods";

describe("the periods the activity log filters by", () => {
  it.each([
    ["today", "2026-12-19", "2026-12-19", "2026-12-19"],
    ["yesterday", "2026-12-19", "2026-12-18", "2026-12-18"],
    ["this-week", "2026-12-19", "2026-12-14", "2026-12-19"],
    ["last-week", "2026-12-19", "2026-12-07", "2026-12-13"],
    ["this-month", "2026-12-19", "2026-12-01", "2026-12-19"],
    ["last-month", "2026-12-19", "2026-11-01", "2026-11-30"],
    /* A Monday starts its week, a Sunday ends it, and a year turns over. */
    ["this-week", "2026-12-14", "2026-12-14", "2026-12-14"],
    ["this-week", "2026-12-20", "2026-12-14", "2026-12-20"],
    ["last-week", "2027-01-01", "2026-12-21", "2026-12-27"],
    ["last-month", "2027-01-31", "2026-12-01", "2026-12-31"],
    ["last-month", "2028-03-31", "2028-02-01", "2028-02-29"],
  ] as const)("%s from %s", (period, today, from, to) => {
    expect(daysOf(period, today)).toEqual({ from, to });
    expect(inPeriod(from, period, today) && inPeriod(to, period, today)).toBe(true);
  });
});
