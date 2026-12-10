"use client";

/**
 * A small month: one-letter weekdays over the month's days, each a button
 * that opens its day, with a dot under a day that has events and the
 * inverse chip on today. The year view tiles twelve of them; the calendar
 * sidebar holds one that browses on its own (`onStep`) and washes the days
 * the calendar shows (`range`).
 *
 * The month is one tab stop: focus lands on the selected day (else today,
 * else the 1st) and the arrow keys move it (Left and Right in the reading
 * direction, Up and Down by a week), staying inside the month, so a year
 * is twelve tab stops rather than three hundred and sixty-five. The days of
 * the neighbouring months hold their places in the grid and stay empty.
 */

import React, { useMemo, useRef, useState } from "react";
import type { ScheduleFormat } from "rift-ds/schedule";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { addDays, monthStart, monthWeeks, sameMonth, toStamp, type DayString } from "rift-ds/schedule";
import styles from "./MiniMonth.module.css";

export interface MiniMonthProps {
  /** Any day in the month shown. */
  month: DayString;
  weekStartsOn: number;
  format: ScheduleFormat;
  /** Days with at least one event. */
  busy: Set<DayString>;
  today: DayString | null;
  /** The day marked as chosen (the day the calendar is on), if it is in this month. */
  selected?: DayString | null;
  onDayOpen: (day: DayString) => void;
  /** The month's name over the grid, a button when `onMonthOpen` is set. */
  onMonthOpen?: (day: DayString) => void;
  /** The days the calendar beside it shows, first and last inclusive, washed as one band. */
  range?: { from: DayString; to: DayString } | null;
  /** Arrows beside the title that step the month, for a mini month that browses on its own. */
  onStep?: (sign: -1 | 1) => void;
  previousLabel?: string;
  nextLabel?: string;
}

export function MiniMonth({
  month,
  weekStartsOn,
  format,
  busy,
  today,
  selected,
  onDayOpen,
  onMonthOpen,
  range,
  onStep,
  previousLabel = "Previous month",
  nextLabel = "Next month",
}: MiniMonthProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const weeks = useMemo(() => monthWeeks(month, weekStartsOn), [month, weekStartsOn]);
  const first = monthStart(month);
  const home =
    selected && sameMonth(selected, first) ? selected : today && sameMonth(today, first) ? today : first;
  const [focusDay, setFocusDay] = useState<DayString | null>(null);
  const active = focusDay && sameMonth(focusDay, first) ? focusDay : home;
  const title = format.month(toStamp(first)!);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const step: Record<string, number> = {
      ArrowLeft: rtl ? 1 : -1,
      ArrowRight: rtl ? -1 : 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const by = step[event.key];
    if (by === undefined) return;
    // The focused day is the button's own, never state, which a quick run of keys can outpace.
    const from = (event.target as HTMLElement).dataset.day ?? active;
    const next = addDays(from, by);
    event.preventDefault();
    if (!sameMonth(next, first)) return;
    setFocusDay(next);
    gridRef.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus();
  };

  return (
    <div className={styles.mini}>
      <div className={styles.head}>
        {onMonthOpen ? (
          <button type="button" className={styles.titleButton} onClick={() => onMonthOpen(first)}>
            {title}
          </button>
        ) : (
          <span className={styles.title}>{title}</span>
        )}
        {onStep && (
          <div className={styles.arrows}>
            <IconButton icon="chevron_left" label={previousLabel} variant="tertiary" tone="neutral" size="compact" onClick={() => onStep(-1)} />
            <IconButton icon="chevron_right" label={nextLabel} variant="tertiary" tone="neutral" size="compact" onClick={() => onStep(1)} />
          </div>
        )}
      </div>
      <div ref={gridRef} className={styles.grid} role="group" aria-label={title} onKeyDown={onKeyDown}>
        {weeks[0].map((d) => (
          <span key={`h${d}`} className={styles.weekday} aria-hidden="true">
            {format.weekdayNarrow(toStamp(d)!)}
          </span>
        ))}
        {/* The band runs behind the days in view, one piece a week, the neighbouring months' cells included,
            so a week reads whole: drawn per week rather than per day, it has no seams between the days. */}
        {range &&
          weeks.map((week, w) => {
            const inside = week.map((d, c) => (d >= range.from && d <= range.to ? c : -1)).filter((c) => c >= 0);
            if (!inside.length) return null;
            return (
              <span
                key={`band${week[0]}`}
                className={styles.band}
                aria-hidden="true"
                style={{ gridRow: w + 2, gridColumn: `${inside[0] + 1} / ${inside[inside.length - 1] + 2}` }}
              />
            );
          })}
        {weeks.flat().map((d, i) => {
          // Every day is placed, so the bands can share its row and column.
          const place = { gridRow: Math.floor(i / 7) + 2, gridColumn: (i % 7) + 1 };
          if (!sameMonth(d, first)) return <span key={d} className={styles.cell} aria-hidden="true" style={place} />;
          const stamp = toStamp(d)!;
          const isBusy = busy.has(d);
          return (
            <span key={d} className={styles.cell} style={place}>
              <button
                type="button"
                className={styles.day}
                data-day={d}
                data-busy={isBusy || undefined}
                data-selected={d === selected || undefined}
                aria-current={d === today ? "date" : undefined}
                aria-label={`${format.dayFull(stamp)}${isBusy ? ", has events" : ""}`}
                tabIndex={d === active ? 0 : -1}
                onFocus={() => setFocusDay(d)}
                onClick={() => onDayOpen(d)}
              >
                {format.dayNumber(stamp)}
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}
