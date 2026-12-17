/**
 * A duration as whole minutes: read from what a person types into a time
 * cell, and written back in a form that needs no words, so it reads the same
 * in every language. Server-safe, like the rest of rift-ds/format.
 *
 * Read: `"1:30"` (hours and minutes), `"1.5"` or `"1,5"` (hours, in either
 * decimal mark), `"1.5h"`, `"2h"`, `"90m"`, `"90min"`, `"1h 30m"` and
 * `"1h30"`. Units are matched in English letters only (h, m, min), the
 * common shorthand in time sheets; anything else is not a duration.
 * Written: `"1:30"`, or decimal hours in the locale (`"1.5"`, `"1,5"`).
 */

import { DEFAULT_LOCALE } from '../behaviors/locale';

/** The longest duration read, in minutes: a week. A cell past it is a typo, not a week of work. */
export const MAX_DURATION_MINUTES = 7 * 24 * 60;

const CLOCK = /^(\d{1,3}):([0-5]\d)$/;
const HOURS = /^(\d+(?:[.,]\d+)?|[.,]\d+)\s*(?:h|hr|hrs|hours?)?$/i;
const MINUTES = /^(\d+)\s*(?:m|min|mins|minutes?)$/i;
const BOTH = /^(\d+)\s*(?:h|hr|hrs|hours?)\s*(\d+)\s*(?:m|min|mins|minutes?)?$/i;

/** Reads a typed duration as whole minutes, rounding to the nearest minute; `null` when it is not one, is negative, or runs past {@link MAX_DURATION_MINUTES}. Empty text is `null`. */
export function parseDuration(input: string | null | undefined): number | null {
  const text = (input ?? '').trim();
  if (!text) return null;
  let minutes: number | null = null;
  let m: RegExpExecArray | null;
  if ((m = CLOCK.exec(text))) minutes = Number(m[1]) * 60 + Number(m[2]);
  else if ((m = BOTH.exec(text))) minutes = Number(m[1]) * 60 + Number(m[2]);
  else if ((m = MINUTES.exec(text))) minutes = Number(m[1]);
  else if ((m = HOURS.exec(text))) minutes = Math.round(Number(m[1].replace(',', '.')) * 60);
  if (minutes === null || !Number.isFinite(minutes) || minutes > MAX_DURATION_MINUTES) return null;
  return minutes;
}

/** Options for {@link formatDuration}. */
export type FormatDurationOptions = {
  /** `clock` writes `"1:30"`; `hours` writes decimal hours in the locale, `"1.5"`. Defaults to `clock`. */
  style?: 'clock' | 'hours';
  /** The locale decimal hours are written in. Defaults to the library's default locale. */
  locale?: string;
  /** The most digits after the point decimal hours keep. Defaults to 2. */
  maximumFractionDigits?: number;
};

/** Writes whole minutes as `"1:30"`, or as decimal hours in the locale. A negative duration keeps its sign. */
export function formatDuration(minutes: number, options: FormatDurationOptions = {}): string {
  if (!Number.isFinite(minutes)) throw new RangeError(`Not a finite duration: ${minutes}`);
  const whole = Math.round(minutes);
  if (options.style === 'hours') {
    return new Intl.NumberFormat(options.locale ?? DEFAULT_LOCALE, {
      maximumFractionDigits: options.maximumFractionDigits ?? 2,
    }).format(whole / 60);
  }
  const sign = whole < 0 ? '-' : '';
  const abs = Math.abs(whole);
  return `${sign}${Math.floor(abs / 60)}:${String(abs % 60).padStart(2, '0')}`;
}
