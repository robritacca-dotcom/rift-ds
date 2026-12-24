/**
 * The Rift demo's calendar (rift-calendar.ts): its deliveries are the orders
 * themselves, day by day, its money ahead follows the accounts' own patterns
 * and is marked expected, a change to a record moves it, and a plan is refused
 * for the reasons the page, Rift AI and an agent all give.
 */
import { describe, expect, it } from "vitest";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { matchingRows, withLedgerEdits, currentRows } from "@/lib/order-ledger-tools";
import { calendarBetween, calendarDates, calendarOf, calendarText, plansOn } from "./rift-calendar";
import { placeProblem } from "./rift-catalogue";
import { CALENDAR_END, PLAN_SEEDS, calendarShown, dayAfter } from "./rift-plans";

const rows = currentRows();
const ahead = calendarBetween(rows, dayAfter(LEDGER_TODAY, 1), CALENDAR_END);

describe("the calendar", () => {
  it("knows the days each view shows", () => {
    expect(calendarShown("day", "2026-11-04")).toEqual({ from: "2026-11-04", to: "2026-11-04" });
    expect(calendarShown("week", "2026-11-04")).toEqual({ from: "2026-11-01", to: "2026-11-07" });
    expect(calendarShown("week", "2026-11-01")).toEqual({ from: "2026-11-01", to: "2026-11-07" });
    expect(calendarShown("month", "2026-11-04")).toEqual({ from: "2026-11-01", to: "2026-11-30" });
  });

  it("counts the orders the Orders table shows for the same day", () => {
    const [from, to] = [LEDGER_TODAY, dayAfter(LEDGER_TODAY, 7)];
    for (const { date, deliveries, owed } of calendarBetween(rows, from, to).days) {
      const shown = matchingRows([{ column: "promisedOn", operator: "between", value: [date, date] }, { column: "status", operator: "isNoneOf", value: ["Cancelled"] }] as never, "");
      expect(deliveries?.due ?? 0).toBe(shown.length);
      if (owed) expect(matchingRows([{ column: "orderId", operator: "isAnyOf", value: owed.orders }] as never, "")).toHaveLength(owed.payments);
    }
  });

  it("marks what is worked out ahead as expected, and nothing already paid", () => {
    expect(ahead.costs).toBeGreaterThan(0);
    expect(ahead.days.flatMap(({ costs }) => costs).every(({ expected }) => expected)).toBe(true);
    expect(ahead.days.every(({ payouts }) => !payouts || payouts.expected)).toBe(true);
    expect(calendarBetween(rows, "2026-09-01", "2026-09-30").days.flatMap(({ costs }) => costs).some(({ expected }) => expected)).toBe(false);
  });

  it("follows a change to a storefront", () => {
    const paused = withLedgerEdits({ shopify: { status: "Paused" } }, () => calendarBetween(currentRows(), "2026-12-01", "2026-12-31"));
    expect(paused.payouts).toBeLessThan(calendarBetween(rows, "2026-12-01", "2026-12-31").payouts);
    expect(paused.days.flatMap(({ payouts }) => payouts?.each ?? []).some(({ name }) => name === "Shopify")).toBe(false);
  });

  it("opens with its plans and reads them out", () => {
    expect(plansOn(rows)).toHaveLength(PLAN_SEEDS.length);
    expect(calendarText(rows, "2026-11-04", "2026-11-04")).toContain("Follow-up with Wonka Supply Co");
    expect(calendarOf(rows)).toBe(calendarOf(rows));
  });

  it("refuses dates it can't read", () => {
    expect(calendarDates({ from: "next week" })).toHaveProperty("problem");
    expect(calendarDates({ from: "2026-11-09", to: "2026-11-02" })).toHaveProperty("problem");
    expect(calendarDates({ from: "2028-01-01" })).toHaveProperty("problem");
    expect(calendarDates({ from: "2026-11-02" })).toEqual({ from: "2026-11-02", to: "2026-11-02" });
  });

  it("refuses a plan about the wrong kind of record, or one already there", () => {
    expect(placeProblem("add-plan", { kind: "restock", about: "wonka-supply-co", date: "2026-11-10" })).toMatch(/of a product/);
    expect(placeProblem("add-plan", { kind: "follow-up", about: "wonka-supply-co", date: "2026-11-04", days: 1 })).toMatch(/already on the calendar/);
    expect(placeProblem("add-plan", { kind: "follow-up", about: "wonka-supply-co", date: "2026-11-05", days: 1 })).toBeNull();
  });
});
