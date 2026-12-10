"use client";

/**
 * The year view: the twelve months of a year as mini months, a dot under
 * every day with an event, today in the inverse chip. A day opens that day;
 * a month's name opens that month. Twelve tab stops, the arrows inside each
 * (MiniMonth owns the keys).
 */

import React, { useMemo } from "react";
import type { ScheduleFormat } from "rift-ds/schedule";
import type { ResolvedEvent } from "rift-ds/schedule";
import { DAY_MINUTES, addMonths, dayString, startOfDay, type DayString, type Stamp } from "rift-ds/schedule";
import { MiniMonth } from "./MiniMonth";
import styles from "./YearView.module.css";

export interface YearViewProps {
  /** Any day in the year shown. */
  year: DayString;
  weekStartsOn: number;
  events: ResolvedEvent[];
  now: Stamp | null;
  format: ScheduleFormat;
  /** The day the calendar is on, ringed. */
  selected?: DayString | null;
  onDayOpen: (day: DayString) => void;
  onMonthOpen: (day: DayString) => void;
  label: string;
}

/** Every day any of `events` touches: a timed event its days up to the minute before it ends, a bar each of its days. */
export function busyDays(events: ResolvedEvent[]): Set<DayString> {
  const out = new Set<DayString>();
  for (const r of events) {
    for (let d = startOfDay(r.start); d < r.end; d += DAY_MINUTES) out.add(dayString(d));
  }
  return out;
}

export function YearView({ year, weekStartsOn, events, now, format, selected, onDayOpen, onMonthOpen, label }: YearViewProps) {
  const busy = useMemo(() => busyDays(events), [events]);
  const january = `${year.slice(0, 4)}-01-01`;
  const today = now === null ? null : dayString(now);
  return (
    <div className={styles.year} role="group" aria-label={label}>
      {Array.from({ length: 12 }, (_, m) => {
        const month = addMonths(january, m);
        return (
          <MiniMonth
            key={month}
            month={month}
            weekStartsOn={weekStartsOn}
            format={format}
            busy={busy}
            today={today}
            selected={selected}
            onDayOpen={onDayOpen}
            onMonthOpen={onMonthOpen}
          />
        );
      })}
    </div>
  );
}
