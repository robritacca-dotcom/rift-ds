'use client';

import React, { useRef } from 'react';
import './ScheduleYear.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import type { Weekday } from '../../behaviors/locale';
import { DatePicker } from '../DatePicker/DatePicker';

/** Props owned by ScheduleYear itself — everything else falls through to the wrapper. */
type ScheduleYearOwnProps = {
  /** The year shown, as a number (2026). */
  year: number;
  /** The day the schedule is on (`YYYY-MM-DD`), chosen in its month. */
  value?: string;
  /** Called with a day (`YYYY-MM-DD`) when the reader presses it: a schedule opens that day. */
  onDateSelect?: (date: string) => void;
  /** Makes each month's name a button, called with that month (`YYYY-MM`): a schedule opens the month. */
  onMonthPress?: (month: string) => void;
  /** Marks a day with a dot under its number, given each day as `YYYY-MM-DD`. `busyDays` from `rift-ds/schedule` builds the set from events. */
  isDateMarked?: (date: string) => boolean;
  /** Added to a marked day's accessible name, after a comma. */
  markedLabel?: string;
  /** The date treated as today (`YYYY-MM-DD`), as DatePicker's `today`: unset, the device's date, read in the browser only. */
  today?: string;
  /**
   * The BCP 47 locale the months are written in, such as `de-DE`: their
   * names, the weekday headers, the spoken dates and the first day of the
   * week. Defaults to the nearest LocaleProvider's, else `en-US`.
   */
  locale?: string;
  /**
   * The first column of every month, 0 (Sunday) to 6 (Saturday). Defaults to the first day of the week in `locale`.
   * @default the first day of the week in `locale`
   */
  weekStartsOn?: Weekday;
  /** Drops the year's frame (border, fill, radius and padding), for a surface that already draws one. */
  bare?: boolean;
  /** Additional CSS classes */
  className?: string;
};

export interface ScheduleYearProps
  extends ScheduleYearOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof ScheduleYearOwnProps> {}

/**
 * A year of a schedule: its twelve months as small DatePickers in as many
 * columns as fit, a dot under every marked day, the day the schedule is on
 * chosen. A day opens that day; a month's name opens that month.
 *
 * Each month is a date grid with its own tab stop, so a year is twelve tab
 * stops rather than three hundred and sixty-five. The arrows move inside a
 * month and carry on into the next one across the year, and Page Up and
 * Page Down move a month.
 */
export function ScheduleYear({
  year,
  value,
  onDateSelect,
  onMonthPress,
  isDateMarked,
  markedLabel,
  today,
  locale: localeProp,
  weekStartsOn,
  bare = false,
  className = '',
  ref,
  ...rest
}: ScheduleYearProps) {
  const locale = useLocale(localeProp);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRef = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  // A key move past a month's edge lands on that day in its own month's grid.
  const carryFocus = (_month: string, focusDate?: string) => {
    if (!focusDate) return;
    rootRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focusDate}"]`)?.focus();
  };

  const classes = ['ds-schedule-year', bare ? 'ds-schedule-year--bare' : '', className].filter(Boolean).join(' ');
  return (
    <div role="group" aria-label={new Intl.NumberFormat(locale, { useGrouping: false }).format(year)} {...rest} ref={setRef} className={classes}>
      {Array.from({ length: 12 }, (_, m) => {
        const month = `${year}-${String(m + 1).padStart(2, '0')}`;
        return (
          <DatePicker
            key={month}
            className="ds-schedule-year__month"
            size="compact"
            bare
            month={month}
            onMonthChange={carryFocus}
            hideNavigation
            hideOutsideDays
            onMonthPress={onMonthPress}
            value={value}
            onDateSelect={onDateSelect}
            isDateMarked={isDateMarked}
            markedLabel={markedLabel}
            today={today}
            locale={locale}
            weekStartsOn={weekStartsOn}
          />
        );
      })}
    </div>
  );
}
