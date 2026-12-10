"use client";

/**
 * A small month, drawn by the library's DatePicker: the days with events
 * marked with a dot, the days the calendar shows washed as one band, the
 * day the calendar is on chosen. The year view tiles twelve of them, bare
 * and arrowless, each month's name a button; the calendar sidebar holds one
 * that browses on its own (`onStep`).
 *
 * The keys are DatePicker's date grid: the arrows move a day or a week,
 * Home and End the ends of the week, Page Up and Page Down a month.
 */

import React from "react";
import { DatePicker } from "rift-ds/components/DatePicker/DatePicker";
import type { DayString } from "rift-ds/schedule";

export interface MiniMonthProps {
  /** Any day in the month shown. */
  month: DayString;
  weekStartsOn: number;
  /** Days with at least one event. */
  busy: ReadonlySet<DayString>;
  today: DayString | null;
  /** The day the calendar is on, if it is in this month. */
  selected?: DayString | null;
  onDayOpen: (day: DayString) => void;
  /** The month's name over the grid, a button when `onMonthOpen` is set (the year view). */
  onMonthOpen?: (day: DayString) => void;
  /** The days the calendar beside it shows, first and last inclusive, washed as one band. */
  range?: { from: DayString; to: DayString } | null;
  /** Steps the month, for a mini month that browses on its own; without it the month stays put and has no arrows. */
  onStep?: (sign: -1 | 1) => void;
  locale?: string;
}

export function MiniMonth({ month, weekStartsOn, busy, today, selected, onDayOpen, onMonthOpen, range, onStep, locale }: MiniMonthProps) {
  const shown = month.slice(0, 7);
  return (
    <DatePicker
      size="compact"
      bare
      locale={locale}
      weekStartsOn={weekStartsOn as 0 | 1 | 2 | 3 | 4 | 5 | 6}
      month={shown}
      onMonthChange={(next) => {
        // The picker asks for a month; the host steps by one either way.
        if (onStep) onStep(next > shown ? 1 : -1);
      }}
      hideNavigation={!onStep}
      hideOutsideDays={!onStep}
      onMonthPress={onMonthOpen ? (m) => onMonthOpen(`${m}-01`) : undefined}
      today={today ?? undefined}
      value={selected ?? undefined}
      onDateSelect={onDayOpen}
      isDateMarked={(day) => busy.has(day)}
      highlightRange={range ? { start: range.from, end: range.to } : undefined}
    />
  );
}

