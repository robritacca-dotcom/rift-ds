/**
 * The words a schedule writes, in the resolved locale: hour labels on an
 * axis, an event's time range, a day header, a view's title. Every format is
 * built from a stamp through Date.UTC and read back in UTC, so the device's
 * zone never shifts a wall time. Intl's narrow and thin spaces become plain
 * ones (as `plainSpaces` does in the library), so a label never wraps or
 * measures differently between browsers.
 */

import { DAY_MINUTES, type Stamp } from "./time";

const plain = (text: string) => text.replace(/[\u202F\u2009\u00A0]/g, " ");
const asDate = (stamp: Stamp) => new Date(stamp * 60_000);

export interface ScheduleFormat {
  /** An axis label: "9 AM", "21". */
  hour: (stamp: Stamp) => string;
  /** A clock time: "9:30 AM", "9 AM". */
  time: (stamp: Stamp) => string;
  /** A time range on one day, or across days: "9 – 9:45 AM". */
  range: (start: Stamp, end: Stamp) => string;
  /** A one-letter weekday, for a mini month's header: "T". */
  weekdayNarrow: (stamp: Stamp) => string;
  /** A year: "2026". */
  year: (stamp: Stamp) => string;
  /** A short month: "Dec". */
  monthShort: (stamp: Stamp) => string;
  /** A short weekday: "Tue". */
  weekdayShort: (stamp: Stamp) => string;
  /** A day number: "8". */
  dayNumber: (stamp: Stamp) => string;
  /** A day in full, for a spoken name: "Tuesday, December 8, 2026". */
  dayFull: (stamp: Stamp) => string;
  /** A short date: "Dec 8". */
  dayShort: (stamp: Stamp) => string;
  /** A month and year: "December 2026". */
  month: (stamp: Stamp) => string;
  /** A title for a run of days: "Dec 6 – 12, 2026", or "December 8, 2026" for one. */
  span: (start: Stamp, endExclusive: Stamp) => string;
}

/** Every format a view needs, built once per locale. */
export function scheduleFormat(locale: string): ScheduleFormat {
  const utc = { timeZone: "UTC" } as const;
  const hour = new Intl.DateTimeFormat(locale, { ...utc, hour: "numeric" });
  const time = new Intl.DateTimeFormat(locale, { ...utc, hour: "numeric", minute: "2-digit" });
  const timeOrHour = (stamp: Stamp) => (stamp % 60 === 0 ? hour : time);
  const cycle = time.resolvedOptions().hourCycle;
  const twelveHour = cycle === "h11" || cycle === "h12";
  const weekdayNarrow = new Intl.DateTimeFormat(locale, { ...utc, weekday: "narrow" });
  const year = new Intl.DateTimeFormat(locale, { ...utc, year: "numeric" });
  const monthShort = new Intl.DateTimeFormat(locale, { ...utc, month: "short" });
  const weekdayShort = new Intl.DateTimeFormat(locale, { ...utc, weekday: "short" });
  const dayNumber = new Intl.DateTimeFormat(locale, { ...utc, day: "numeric" });
  const dayFull = new Intl.DateTimeFormat(locale, {
    ...utc,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const dayShort = new Intl.DateTimeFormat(locale, { ...utc, month: "short", day: "numeric" });
  const month = new Intl.DateTimeFormat(locale, { ...utc, month: "long", year: "numeric" });
  const spanDays = new Intl.DateTimeFormat(locale, { ...utc, month: "short", day: "numeric", year: "numeric" });
  const oneDay = new Intl.DateTimeFormat(locale, { ...utc, month: "long", day: "numeric", year: "numeric" });

  return {
    hour: (s) => plain(hour.format(asDate(s))),
    // A whole hour drops its ":00" on a 12-hour clock, the rule ranges follow.
    time: (s) => plain((twelveHour ? timeOrHour(s) : time).format(asDate(s))),
    range: (start, end) => {
      /* Written one end at a time, so every range on screen follows one
         rule: on a 12-hour clock a whole hour drops its ":00" at either end
         ("11 – 11:30 AM", "11 AM – 7 PM"), and the day period is written
         once when both ends share it. A 24-hour clock always writes the
         minutes ("21:00 – 22:30"). A range past midnight is still clock
         times ("10 PM – 1 AM"): the day is already on screen. */
      const parts = (stamp: Stamp) => (twelveHour ? timeOrHour(stamp) : time).formatToParts(asDate(stamp));
      const a = parts(start);
      const b = parts(end);
      const period = (p: Intl.DateTimeFormatPart[]) => p.find((x) => x.type === "dayPeriod")?.value;
      let head = a;
      if (twelveHour && period(a) !== undefined && period(a) === period(b)) {
        const at = a.findIndex((x) => x.type === "dayPeriod");
        // Drop the period and the space before or after it.
        head = a.filter((_, i) => i !== at && !(a[i].type === "literal" && (i === at - 1 || i === at + 1) && !a[i].value.trim()));
      }
      const join = (p: Intl.DateTimeFormatPart[]) => plain(p.map((x) => x.value).join("")).trim();
      return `${join(head)} – ${join(b)}`;
    },
    weekdayNarrow: (s) => plain(weekdayNarrow.format(asDate(s))),
    year: (s) => plain(year.format(asDate(s))),
    monthShort: (s) => plain(monthShort.format(asDate(s))),
    weekdayShort: (s) => plain(weekdayShort.format(asDate(s))),
    dayNumber: (s) => plain(dayNumber.format(asDate(s))),
    dayFull: (s) => plain(dayFull.format(asDate(s))),
    dayShort: (s) => plain(dayShort.format(asDate(s))),
    month: (s) => plain(month.format(asDate(s))),
    span: (start, endExclusive) => {
      const last = endExclusive - DAY_MINUTES;
      if (last <= start) return plain(oneDay.format(asDate(start)));
      return plain(spanDays.formatRange(asDate(start), asDate(last)));
    },
  };
}
