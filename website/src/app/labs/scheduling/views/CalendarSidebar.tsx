"use client";

/**
 * The calendar's sidebar: Create when the host puts it here (a host whose
 * toolbar or floating button carries it leaves it out), a small month that browses on its own and
 * washes the days the calendar shows, and the calendars in groups, each a
 * Checkbox that shows or hides its events with its colour beside it.
 *
 * The small month follows the calendar until the reader steps it, and a day
 * pressed in it moves the calendar there without changing the view. The
 * colour sits beside the checkbox rather than on it: a checked control wears
 * the action colour, and the calendar's own accent is a mark, not a state.
 */

import React from "react";
import { Button } from "rift-ds/components/Button/Button";
import { Checkbox } from "rift-ds/components/Checkbox/Checkbox";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import type { ScheduleFormat } from "rift-ds/schedule";
import { ACCENT_TOKEN, type ScheduleCalendar } from "rift-ds/schedule";
import type { DayString } from "rift-ds/schedule";
import { MiniMonth } from "./MiniMonth";
import styles from "./CalendarSidebar.module.css";

export interface CalendarGroup {
  id: string;
  label: string;
  calendars: ScheduleCalendar[];
  /** Offers a remove button on each row (calendars added from a feed). */
  onRemove?: (id: string) => void;
}

export interface CalendarSidebarProps {
  /** Shows Create at the top of the sidebar; left out, the host offers it elsewhere. */
  onCreate?: () => void;
  createLabel?: string;
  /** The month the small month shows. */
  month: DayString;
  onMonthChange: (sign: -1 | 1) => void;
  weekStartsOn: number;
  format: ScheduleFormat;
  busy: Set<DayString>;
  today: DayString | null;
  /** The day the calendar is on. */
  selected: DayString;
  /** The days the calendar shows. */
  range: { from: DayString; to: DayString } | null;
  onDayPick: (day: DayString) => void;
  groups: CalendarGroup[];
  /** The calendars whose events are hidden. */
  hidden: ReadonlySet<string>;
  onHiddenChange: (id: string, hidden: boolean) => void;
  label?: string;
  /** Accessible name of a row's remove button; the calendar's name follows it. */
  removeLabel?: string;
  /** What sits under the groups (adding a calendar). */
  footer?: React.ReactNode;
}

export function CalendarSidebar({
  onCreate,
  createLabel = "Create",
  month,
  onMonthChange,
  weekStartsOn,
  format,
  busy,
  today,
  selected,
  range,
  onDayPick,
  groups,
  hidden,
  onHiddenChange,
  label = "Calendars",
  removeLabel = "Remove",
  footer,
}: CalendarSidebarProps) {
  return (
    <aside className={styles.sidebar} aria-label={label}>
      {onCreate && (
        <Button variant="primary" size="compact" iconLeft="add" className={styles.create} onClick={onCreate}>
          {createLabel}
        </Button>
      )}

      <MiniMonth
        month={month}
        weekStartsOn={weekStartsOn}
        format={format}
        busy={busy}
        today={today}
        selected={selected}
        range={range}
        onDayOpen={onDayPick}
        onStep={onMonthChange}
      />

      {groups.map((group) => (
        <section key={group.id} className={styles.group} aria-labelledby={`cal-group-${group.id}`}>
          <h3 id={`cal-group-${group.id}`} className={styles.groupTitle}>
            {group.label}
          </h3>
          <ul className={styles.list}>
            {group.calendars.map((c) => (
              <li key={c.id} className={styles.item} data-removable={group.onRemove ? "" : undefined} style={{ ["--lab-accent" as string]: ACCENT_TOKEN[c.color] }}>
                <Checkbox
                  size="compact"
                  label={c.label}
                  className={styles.check}
                  checked={!hidden.has(c.id)}
                  onCheckedChange={(checked) => onHiddenChange(c.id, !checked)}
                />
                <span className={styles.swatch} aria-hidden="true" />
                {group.onRemove && (
                  <IconButton
                    icon="close"
                    label={`${removeLabel} ${c.label}`}
                    variant="tertiary"
                    tone="neutral"
                    size="compact"
                    onClick={() => group.onRemove!(c.id)}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {footer}
    </aside>
  );
}
