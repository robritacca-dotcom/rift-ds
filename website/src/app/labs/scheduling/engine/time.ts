/**
 * Wall-clock time for the scheduling lab. Every time is a local wall time,
 * written `YYYY-MM-DDTHH:mm` (a day alone is `YYYY-MM-DD`), and the engine
 * does its arithmetic on a *stamp*: whole minutes since 1970-01-01T00:00 on
 * the wall clock. A stamp is worked out through Date.UTC, so it never sees
 * the device's time zone or a clock change: a calendar's hour row is an hour
 * on the wall, and a day is always 1440 minutes, whatever the zone does that
 * night. The view's zone is the host's business; the engine only lays out.
 *
 * No React, no DOM: everything here is a pure function, tested in
 * time.test.ts beside it.
 */

/** Minutes in a wall-clock day. */
export const DAY_MINUTES = 1440;

/** Minutes since 1970-01-01T00:00 on the wall clock. */
export type Stamp = number;

/** A wall-clock day, `YYYY-MM-DD`. */
export type DayString = string;

/** A wall-clock moment, `YYYY-MM-DDTHH:mm`. */
export type StampString = string;

/** A stretch of time, end exclusive. */
export interface Interval {
  start: Stamp;
  end: Stamp;
}

const STAMP_RE = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/;
const CLOCK_RE = /^(\d{1,2}):(\d{2})$/;

const pad = (n: number) => String(n).padStart(2, "0");

/** Days since the epoch for a calendar date, or null when the date does not exist (Feb 30). */
function epochDay(year: number, month: number, day: number): number | null {
  const ms = Date.UTC(year, month - 1, day);
  const back = new Date(ms);
  if (back.getUTCFullYear() !== year || back.getUTCMonth() !== month - 1 || back.getUTCDate() !== day) {
    return null;
  }
  return Math.round(ms / 86_400_000);
}

/** `HH:mm` as minutes after midnight, or null. `24:00` is allowed, as the end of a day. */
export function clockMinutes(clock: string | undefined): number | null {
  const match = clock ? CLOCK_RE.exec(clock) : null;
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (m > 59 || h > 24 || (h === 24 && m > 0)) return null;
  return h * 60 + m;
}

/** A day or a moment as a stamp, or null when it is not one. A bare day is its midnight. */
export function toStamp(text: string | undefined): Stamp | null {
  const match = text ? STAMP_RE.exec(text) : null;
  if (!match) return null;
  const day = epochDay(Number(match[1]), Number(match[2]), Number(match[3]));
  if (day === null) return null;
  if (match[4] === undefined) return day * DAY_MINUTES;
  const minutes = clockMinutes(`${match[4]}:${match[5]}`);
  return minutes === null ? null : day * DAY_MINUTES + minutes;
}

/** A stamp as `YYYY-MM-DDTHH:mm`. */
export function formatStamp(stamp: Stamp): StampString {
  const day = Math.floor(stamp / DAY_MINUTES);
  const minutes = stamp - day * DAY_MINUTES;
  return `${dayString(day * DAY_MINUTES)}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** The day a stamp falls on, `YYYY-MM-DD`. */
export function dayString(stamp: Stamp): DayString {
  const date = new Date(Math.floor(stamp / DAY_MINUTES) * 86_400_000);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Midnight of the day a stamp falls on. */
export const startOfDay = (stamp: Stamp): Stamp => Math.floor(stamp / DAY_MINUTES) * DAY_MINUTES;

/** Minutes after midnight of a stamp, 0 to 1439. */
export const minuteOfDay = (stamp: Stamp): number => stamp - startOfDay(stamp);

/** The weekday of a stamp, 0 (Sunday) to 6. 1970-01-01 was a Thursday. */
export const weekdayOf = (stamp: Stamp): number => (Math.floor(stamp / DAY_MINUTES) + 4) % 7;

/** A day moved by whole days. Throws on a day that is not one, since a lab fixture with a typo should fail loudly. */
export function addDays(day: DayString, count: number): DayString {
  const stamp = toStamp(day);
  if (stamp === null) throw new Error(`Not a day: ${day}`);
  return dayString(stamp + count * DAY_MINUTES);
}

/** Whole days from `a` to `b` (negative when `b` is earlier). */
export function daysBetween(a: DayString, b: DayString): number {
  const sa = toStamp(a);
  const sb = toStamp(b);
  if (sa === null || sb === null) throw new Error(`Not a day: ${sa === null ? a : b}`);
  return Math.round((sb - sa) / DAY_MINUTES);
}

/** `count` consecutive days from `start`. */
export const daysFrom = (start: DayString, count: number): DayString[] =>
  Array.from({ length: Math.max(0, count) }, (_, i) => addDays(start, i));

/** The first day of the week holding `day`, with weeks starting on `weekStartsOn` (0 Sunday to 6). */
export function weekStart(day: DayString, weekStartsOn: number): DayString {
  const stamp = toStamp(day);
  if (stamp === null) throw new Error(`Not a day: ${day}`);
  return addDays(day, -((weekdayOf(stamp) - weekStartsOn + 7) % 7));
}

/** The seven days of the week holding `day`. */
export const weekOf = (day: DayString, weekStartsOn: number): DayString[] =>
  daysFrom(weekStart(day, weekStartsOn), 7);

/** Whether two intervals share any minute. Touching end to start is not overlap. */
export const overlaps = (a: Interval, b: Interval): boolean => a.start < b.end && b.start < a.end;

/** An interval cut to a window, or null when nothing of it falls inside. */
export function clip(interval: Interval, window: Interval): Interval | null {
  const start = Math.max(interval.start, window.start);
  const end = Math.min(interval.end, window.end);
  return start < end ? { start, end } : null;
}

/** The share of a window a stamp sits at, 0 to 1, clamped: what places a bar or a now rule along an axis. */
export const fractionOf = (stamp: Stamp, window: Interval): number =>
  window.end <= window.start ? 0 : Math.min(1, Math.max(0, (stamp - window.start) / (window.end - window.start)));

/** Every interval cut to a window, the ones outside it dropped. */
export const clipAll = (intervals: Interval[], window: Interval): Interval[] =>
  intervals.map((i) => clip(i, window)).filter((i): i is Interval => i !== null);

/** One day's piece of an interval that may run over several, and which of its ends are cut. */
export interface DaySegment extends Interval {
  day: DayString;
  /** The interval started on an earlier day. */
  continuesBefore: boolean;
  /** The interval runs on past this day. */
  continuesAfter: boolean;
}

/**
 * An interval split at midnights into one segment per day it touches, among
 * `days` when given. An interval ending exactly at midnight does not touch
 * the next day.
 */
export function segmentsByDay(interval: Interval, days?: DayString[]): DaySegment[] {
  const out: DaySegment[] = [];
  const wanted = days ? new Set(days) : null;
  for (let dayStart = startOfDay(interval.start); dayStart < interval.end; dayStart += DAY_MINUTES) {
    const day = dayString(dayStart);
    if (wanted && !wanted.has(day)) continue;
    const piece = clip(interval, { start: dayStart, end: dayStart + DAY_MINUTES });
    if (!piece) continue;
    out.push({
      ...piece,
      day,
      continuesBefore: interval.start < dayStart,
      continuesAfter: interval.end > dayStart + DAY_MINUTES,
    });
  }
  return out;
}

/** Busy intervals merged into the fewest that cover the same minutes, sorted. Touching intervals join. */
export function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = intervals.filter((i) => i.end > i.start).sort((a, b) => a.start - b.start);
  const out: Interval[] = [];
  for (const next of sorted) {
    const last = out[out.length - 1];
    if (last && next.start <= last.end) last.end = Math.max(last.end, next.end);
    else out.push({ ...next });
  }
  return out;
}

/** The parts of `window` that no interval in `busy` covers. */
export function gaps(busy: Interval[], window: Interval): Interval[] {
  const out: Interval[] = [];
  let cursor = window.start;
  for (const b of mergeIntervals(busy)) {
    if (b.end <= cursor) continue;
    if (b.start >= window.end) break;
    if (b.start > cursor) out.push({ start: cursor, end: Math.min(b.start, window.end) });
    cursor = Math.max(cursor, b.end);
  }
  if (cursor < window.end) out.push({ start: cursor, end: window.end });
  return out;
}

/** A stamp snapped to the nearest step (15 minutes by default), for drags and clicks on a grid. */
export const snap = (stamp: Stamp, step = 15, mode: "round" | "floor" | "ceil" = "round"): Stamp =>
  Math[mode](stamp / step) * step;

/** The first day of the month holding `day`. */
export const monthStart = (day: DayString): DayString => `${day.slice(0, 7)}-01`;

/** The day `count` months on, kept on its day of the month where the month has it, else on the month's last day. */
export function addMonths(day: DayString, count: number): DayString {
  const [y, m, d] = day.split("-").map(Number);
  const index = y * 12 + (m - 1) + count;
  const year = Math.floor(index / 12);
  const month = index - year * 12;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return `${String(year).padStart(4, "0")}-${String(month + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

/** The whole weeks that cover the month holding `day`: four to six rows of seven days, with the neighbouring months' days at either end. */
export function monthWeeks(day: DayString, weekStartsOn: number): DayString[][] {
  const first = monthStart(day);
  const next = addMonths(first, 1);
  const weeks: DayString[][] = [];
  for (let start = weekStart(first, weekStartsOn); start < next; start = addDays(start, 7)) {
    weeks.push(daysFrom(start, 7));
  }
  return weeks;
}

/** True when two days fall in the same month. */
export const sameMonth = (a: DayString, b: DayString): boolean => a.slice(0, 7) === b.slice(0, 7);
