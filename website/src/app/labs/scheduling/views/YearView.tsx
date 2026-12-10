"use client";

/**
 * The year view: the library's ScheduleYear, bare inside the lab's frame
 * (which a phone takes off to run the views edge to edge), a dot under
 * every day with an event. A day opens that day; a month's name opens that
 * month.
 */

import React, { useMemo } from "react";
import { ScheduleYear } from "rift-ds/components/ScheduleYear/ScheduleYear";
import { busyDays, dayString, type DayString, type ResolvedEvent, type Stamp } from "rift-ds/schedule";
import styles from "./YearView.module.css";

export interface YearViewProps {
  /** Any day in the year shown. */
  year: DayString;
  weekStartsOn: number;
  events: ResolvedEvent[];
  now: Stamp | null;
  /** The day the calendar is on, chosen. */
  selected?: DayString | null;
  onDayOpen: (day: DayString) => void;
  onMonthOpen: (day: DayString) => void;
  label: string;
}

export function YearView({ year, weekStartsOn, events, now, selected, onDayOpen, onMonthOpen, label }: YearViewProps) {
  const busy = useMemo(() => busyDays(events), [events]);
  return (
    <div className={styles.year}>
      <ScheduleYear
        bare
        aria-label={label}
        year={Number(year.slice(0, 4))}
        weekStartsOn={weekStartsOn as 0 | 1 | 2 | 3 | 4 | 5 | 6}
        today={now === null ? undefined : dayString(now)}
        value={selected ?? undefined}
        onDateSelect={onDayOpen}
        onMonthPress={(month) => onMonthOpen(`${month}-01`)}
        isDateMarked={(day) => busy.has(day)}
      />
    </div>
  );
}
