/**
 * The scheduling engine's tests: time, the overlap layout, the model and
 * free and busy. They run in the `unit` Vitest project with the rest of
 * src/, so `npm run test` and CI take them.
 */

import { describe, expect, it } from "vitest";
import { commonFree, busyFor, workingFor } from "./availability";
import { scheduleFormat } from "./format";
import { layoutLanes } from "./lanes";
import { busyDays, resolveEvents, type ScheduleCalendar, type SchedulePerson } from "./model";
import {
  DAY_MINUTES,
  addDays,
  clockMinutes,
  daysBetween,
  formatStamp,
  gaps,
  mergeIntervals,
  segmentsByDay,
  snap,
  toStamp,
  weekOf,
  weekdayOf,
  addMonths,
  monthWeeks,
} from "./time";

const s = (text: string) => {
  const stamp = toStamp(text);
  if (stamp === null) throw new Error(text);
  return stamp;
};

describe("time", () => {
  it("round-trips stamps and rejects dates that do not exist", () => {
    expect(formatStamp(s("2026-12-08T09:30"))).toBe("2026-12-08T09:30");
    expect(toStamp("2026-02-30")).toBeNull();
    expect(toStamp("2026-12-08T25:00")).toBeNull();
    expect(toStamp("not a day")).toBeNull();
  });

  it("is blind to clock changes: a day is always 1440 minutes", () => {
    // 2026-03-08 is a spring-forward night in North America.
    expect(s("2026-03-09") - s("2026-03-08")).toBe(DAY_MINUTES);
  });

  it("reads clocks, with 24:00 as the end of a day", () => {
    expect(clockMinutes("9:05")).toBe(545);
    expect(clockMinutes("24:00")).toBe(1440);
    expect(clockMinutes("24:01")).toBeNull();
  });

  it("does day arithmetic across months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(daysBetween("2026-12-24", "2027-01-01")).toBe(8);
    expect(weekdayOf(s("2026-12-08"))).toBe(2); // a Tuesday
  });

  it("finds the week from a Sunday or a Monday start", () => {
    expect(weekOf("2026-12-08", 0)[0]).toBe("2026-12-06");
    expect(weekOf("2026-12-08", 1)[0]).toBe("2026-12-07");
    expect(weekOf("2026-12-06", 1)[6]).toBe("2026-12-06");
  });

  it("splits an interval at midnight, and an end at midnight touches no next day", () => {
    const segs = segmentsByDay({ start: s("2026-12-09T22:00"), end: s("2026-12-10T01:00") });
    expect(segs.map((x) => [x.day, x.continuesBefore, x.continuesAfter])).toEqual([
      ["2026-12-09", false, true],
      ["2026-12-10", true, false],
    ]);
    expect(segmentsByDay({ start: s("2026-12-09T22:00"), end: s("2026-12-10") })).toHaveLength(1);
  });

  it("merges busy time and finds the gaps", () => {
    const busy = [
      { start: 60, end: 120 },
      { start: 100, end: 150 },
      { start: 150, end: 180 },
      { start: 300, end: 360 },
    ];
    expect(mergeIntervals(busy)).toEqual([
      { start: 60, end: 180 },
      { start: 300, end: 360 },
    ]);
    expect(gaps(busy, { start: 0, end: 400 })).toEqual([
      { start: 0, end: 60 },
      { start: 180, end: 300 },
      { start: 360, end: 400 },
    ]);
  });

  it("snaps to a step", () => {
    expect(snap(s("2026-12-08T09:07"))).toBe(s("2026-12-08T09:00"));
    expect(snap(s("2026-12-08T09:08"))).toBe(s("2026-12-08T09:15"));
    expect(snap(s("2026-12-08T09:01"), 15, "ceil")).toBe(s("2026-12-08T09:15"));
  });
});

describe("lanes", () => {
  const at = (id: string, from: string, to: string) => ({
    id,
    start: s(`2026-12-09T${from}`),
    end: s(`2026-12-09T${to}`),
  });

  it("keeps a lone event full width beside a busy cluster", () => {
    const { placements, maxLanes } = layoutLanes([
      at("a", "10:00", "11:30"),
      at("b", "10:30", "12:00"),
      at("late", "15:00", "15:30"),
    ]);
    expect(maxLanes).toBe(2);
    expect(placements.get("late")).toMatchObject({ lane: 0, span: 1, lanes: 1 });
    expect(placements.get("a")!.cluster).not.toBe(placements.get("late")!.cluster);
  });

  it("chains overlap through a middle event into one cluster", () => {
    // a overlaps b, b overlaps c, a and c do not touch: still one cluster of two lanes.
    const { placements } = layoutLanes([
      at("a", "09:00", "10:00"),
      at("b", "09:30", "11:00"),
      at("c", "10:30", "11:30"),
    ]);
    expect(placements.get("a")).toMatchObject({ lane: 0, lanes: 2 });
    expect(placements.get("b")).toMatchObject({ lane: 1, lanes: 2 });
    expect(placements.get("c")).toMatchObject({ lane: 0, lanes: 2 });
  });

  it("lets a short event span the lanes a long one leaves free", () => {
    // Three lanes at 10:30; by 11:45 only lane 0's long event remains.
    const { placements } = layoutLanes([
      at("long", "10:00", "13:00"),
      at("x", "10:15", "11:00"),
      at("y", "10:30", "11:30"),
      at("late", "11:45", "12:15"),
    ]);
    expect(placements.get("long")).toMatchObject({ lane: 0, span: 1, lanes: 3 });
    expect(placements.get("late")).toMatchObject({ lane: 1, span: 2, lanes: 3 });
  });

  it("treats touching events as apart", () => {
    const { maxLanes } = layoutLanes([at("a", "09:00", "10:00"), at("b", "10:00", "11:00")]);
    expect(maxLanes).toBe(1);
  });
});

describe("model and availability", () => {
  const calendars: ScheduleCalendar[] = [
    { id: "ana", label: "Ana", color: "mint", ownerId: "ana" },
    { id: "team", label: "Team", color: "cobalt" },
  ];
  const ana: SchedulePerson = { id: "ana", name: "Ana", workingHours: { start: "09:00", end: "17:00" } };
  const ben: SchedulePerson = { id: "ben", name: "Ben", workingHours: { start: "10:00", end: "18:00" } };
  const events = resolveEvents(
    [
      { id: "own", title: "Focus", start: "2026-12-08T09:00", end: "2026-12-08T11:00", calendarId: "ana" },
      { id: "sync", title: "Sync", start: "2026-12-08T13:00", end: "2026-12-08T14:00", calendarId: "team", guests: [{ personId: "ana", response: "yes" }, { personId: "ben", response: "yes" }] },
      { id: "skip", title: "Declined", start: "2026-12-08T15:00", end: "2026-12-08T16:00", calendarId: "team", guests: [{ personId: "ben", response: "no" }] },
      { id: "hold", title: "Hold", start: "2026-12-08T16:00", end: "2026-12-08T17:00", calendarId: "ana", tentative: true },
      { id: "party", title: "Party", start: "2026-12-08", end: "2026-12-08", allDay: true, calendarId: "ana" },
      { id: "bad", title: "Backwards", start: "2026-12-08T10:00", end: "2026-12-08T09:00", calendarId: "ana" },
    ],
    calendars,
  );
  const day = { start: s("2026-12-08"), end: s("2026-12-09") };

  it("resolves colours, all-day ends and drops bad events", () => {
    expect(events.map((e) => e.event.id)).not.toContain("bad");
    const party = events.find((e) => e.event.id === "party")!;
    expect(party.end - party.start).toBe(DAY_MINUTES);
    expect(party.spansDays).toBe(true);
    expect(events.find((e) => e.event.id === "own")!.color).toBe("mint");
  });

  it("counts owned and accepted events as busy, never declined, tentative or all-day ones", () => {
    expect(busyFor(ana, events, calendars, day)).toEqual([
      { start: s("2026-12-08T09:00"), end: s("2026-12-08T11:00") },
      { start: s("2026-12-08T13:00"), end: s("2026-12-08T14:00") },
    ]);
    expect(busyFor(ben, events, calendars, day)).toHaveLength(1);
  });

  it("works Monday to Friday unless a person says otherwise", () => {
    const weekend = { start: s("2026-12-12"), end: s("2026-12-14") };
    expect(workingFor(ben, weekend)).toEqual([]);
    expect(workingFor({ ...ben, workingDays: [6] }, weekend)).toEqual([
      { start: s("2026-12-12T10:00"), end: s("2026-12-12T18:00") },
    ]);
  });

  it("finds where both are working and free", () => {
    expect(workingFor(ben, day)).toEqual([{ start: s("2026-12-08T10:00"), end: s("2026-12-08T18:00") }]);
    expect(commonFree([ana, ben], events, calendars, day).map((g) => [formatStamp(g.start), formatStamp(g.end)])).toEqual([
      ["2026-12-08T11:00", "2026-12-08T13:00"],
      ["2026-12-08T14:00", "2026-12-08T17:00"],
    ]);
  });
});

describe("format", () => {
  const f = scheduleFormat("en-US");
  it("writes wall times whatever the device's zone", () => {
    expect(f.time(s("2026-12-08T09:30"))).toBe("9:30 AM");
    expect(f.hour(s("2026-12-08T21:00"))).toBe("9 PM");
    expect(f.range(s("2026-12-08T09:00"), s("2026-12-08T09:45"))).toBe("9 – 9:45 AM");
    expect(f.range(s("2026-12-08T09:00"), s("2026-12-08T10:00"))).toBe("9 – 10 AM");
    expect(f.range(s("2026-12-09T22:00"), s("2026-12-10T01:00"))).toBe("10 PM – 1 AM");
    expect(f.range(s("2026-12-09T22:00"), s("2026-12-10"))).toBe("10 PM – 12 AM");
    expect(f.span(s("2026-12-06"), s("2026-12-13"))).toBe("Dec 6 – 12, 2026");
    expect(f.span(s("2026-12-08"), s("2026-12-09"))).toBe("December 8, 2026");
  });
  it("follows the locale", () => {
    expect(scheduleFormat("de-DE").time(s("2026-12-08T21:30"))).toBe("21:30");
    expect(scheduleFormat("de-DE").range(s("2026-12-08T21:00"), s("2026-12-08T22:30"))).toBe("21:00 – 22:30");
    expect(f.range(s("2026-12-08T11:00"), s("2026-12-08T19:00"))).toBe("11 AM – 7 PM");
    expect(f.range(s("2026-12-08T11:30"), s("2026-12-08T13:00"))).toBe("11:30 AM – 1 PM");
  });
});

describe("months", () => {
  it("keeps the day of the month where the month has it", () => {
    expect(addMonths("2026-12-08", 1)).toBe("2027-01-08");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-03-15", -12)).toBe("2025-03-15");
  });
  it("covers a month with whole weeks", () => {
    const dec = monthWeeks("2026-12-08", 0);
    expect(dec).toHaveLength(5);
    expect(dec[0][0]).toBe("2026-11-29");
    expect(dec[4][6]).toBe("2027-01-02");
    expect(monthWeeks("2026-02-10", 0)).toHaveLength(4);
    expect(monthWeeks("2026-08-10", 0)).toHaveLength(6);
  });
});

describe("busyDays", () => {
  it("marks every day an event touches, and not the day an event ends at midnight", () => {
    const at = (s: string) => toStamp(s)!;
    const days = busyDays([
      { start: at("2026-03-02T09:00"), end: at("2026-03-02T10:00") },
      { start: at("2026-03-04T22:00"), end: at("2026-03-05T01:00") },
      { start: at("2026-03-09"), end: at("2026-03-11") },
    ]);
    expect([...days].sort()).toEqual(["2026-03-02", "2026-03-04", "2026-03-05", "2026-03-09", "2026-03-10"]);
  });
});
