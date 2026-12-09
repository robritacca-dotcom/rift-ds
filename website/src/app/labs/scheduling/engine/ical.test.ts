/**
 * The iCalendar reader's tests, on the fictional sample feed. Run with the
 * engine's tests:
 *   npx vitest run --config website/src/app/labs/scheduling/engine/vitest.config.mjs
 */

import { describe, expect, it } from "vitest";
import { feedUrlFrom, parseICalendar } from "./ical";
import { SAMPLE_FEED } from "./sample-feed";

const parse = () =>
  parseICalendar(SAMPLE_FEED, {
    calendarId: "feed",
    displayZone: "America/New_York",
    from: Date.UTC(2026, 10, 1),
    to: Date.UTC(2027, 1, 1),
  });

const titled = (title: string) => parse().events.filter((e) => e.title === title);

describe("parseICalendar", () => {
  it("names the calendar from X-WR-CALNAME", () => {
    expect(parse().name).toBe("Sample feed");
  });

  it("expands a weekly rule in its own zone and shows it in the display zone", () => {
    const sync = titled("Weekly sync, west coast");
    // Nov 3 to Jan 26 inside the window: 13 Tuesdays, less the moved one and the excluded one.
    expect(sync).toHaveLength(11);
    // 9 AM in Los Angeles is noon in New York, before and after the November DST change.
    expect(sync[0].start).toBe("2026-11-03T12:00");
    expect(sync.find((e) => e.start.startsWith("2026-12-08"))?.start).toBe("2026-12-08T12:00");
    expect(sync.some((e) => e.start.startsWith("2026-12-29"))).toBe(false);
    expect(sync[0].location).toBe("Video call");
  });

  it("replaces an overridden occurrence with its moved copy", () => {
    const moved = titled("Weekly sync (moved)");
    expect(moved).toHaveLength(1);
    expect(moved[0].start).toBe("2026-12-16T14:00");
    expect(moved[0].location).toBe("Video call");
  });

  it("reads a monthly last-Friday rule in a Windows zone name", () => {
    const retro = titled("Monthly retro").map((e) => e.start);
    expect(retro).toEqual(["2026-11-27T16:00", "2026-12-25T16:00", "2027-01-29T16:00"]);
  });

  it("converts a UTC time to the display zone", () => {
    expect(titled("Dentist")[0]).toMatchObject({ start: "2026-12-09T15:00", end: "2026-12-09T16:00", location: "12 Harbour St, Suite 3" });
  });

  it("keeps an all-day event's days, with an inclusive last day", () => {
    expect(titled("Team offsite")[0]).toMatchObject({ allDay: true, start: "2026-12-16", end: "2026-12-18" });
  });

  it("marks a tentative event and drops a cancelled one", () => {
    expect(titled("Hold: vendor demo")[0].tentative).toBe(true);
    expect(titled("Cancelled review")).toHaveLength(0);
  });

  it("unfolds lines, stops at COUNT, reads DURATION and strips HTML", () => {
    const focus = titled("Focus block: a long title that the feed folds onto a second line");
    expect(focus).toHaveLength(5);
    expect(focus[4]).toMatchObject({ start: "2026-12-11T08:00", end: "2026-12-11T09:00" });
    expect(focus[0].description).toBe("No meetings.\n\nPhone on silent & door shut.");
  });

  it("keeps only what overlaps the window", () => {
    const narrow = parseICalendar(SAMPLE_FEED, {
      calendarId: "feed",
      displayZone: "America/New_York",
      from: Date.UTC(2026, 11, 7),
      to: Date.UTC(2026, 11, 14),
    });
    expect(narrow.events.every((e) => e.start >= "2026-12-07" && e.start < "2026-12-14")).toBe(true);
  });
});

describe("feedUrlFrom", () => {
  it("reads a Google share link as the calendar's public feed", () => {
    const cid = btoa("someone@example.com");
    expect(feedUrlFrom(`https://calendar.google.com/calendar/u/0?cid=${cid}`)).toBe(
      "https://calendar.google.com/calendar/ical/someone%40example.com/public/basic.ics",
    );
  });

  it("turns webcal into https and an Outlook HTML link into its ICS", () => {
    expect(feedUrlFrom("webcal://example.com/cal.ics")).toBe("https://example.com/cal.ics");
    expect(feedUrlFrom("https://outlook.office365.com/owa/calendar/abc/def/calendar.html")).toBe(
      "https://outlook.office365.com/owa/calendar/abc/def/calendar.ics",
    );
  });

  it("refuses what cannot be a feed", () => {
    expect(feedUrlFrom("http://example.com/cal.ics")).toBeNull();
    expect(feedUrlFrom("not a link")).toBeNull();
  });
});
