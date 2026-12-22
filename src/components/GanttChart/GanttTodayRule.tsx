'use client';

import { useSyncExternalStore, type CSSProperties } from 'react';

/** Props owned by GanttTodayRule itself. */
export interface GanttTodayRuleProps {
  /** The chart window's first day, as local-midnight milliseconds. */
  rangeStart: number;
  /** The window's length in whole days (its end is exclusive). */
  totalDays: number;
  /** The base class the rule's classes are built from. */
  baseClass: string;
  /** The visible label on the rule. */
  label: string;
}

const MS_PER_DAY = 86_400_000;
const subscribeNothing = () => () => {};
/** The device's day as local-midnight milliseconds: a number, so the snapshot is stable within a day. */
const deviceDay = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
};
const noDay = () => null;

/**
 * GanttChart's today rule when no `today` is pinned: the client part of a
 * server component. The device's date is read in the browser only, through
 * `useSyncExternalStore` with a null server snapshot (the date pickers' and
 * EventCalendar's rule), so a prerender reads no clock, which a framework
 * that checks for one (Next's cache components) requires, and the server
 * render and the hydration that follows it agree. The rule appears once the
 * browser has the date, and only when that day falls inside the window.
 */
export function GanttTodayRule({ rangeStart, totalDays, baseClass, label }: GanttTodayRuleProps) {
  const day = useSyncExternalStore(subscribeNothing, deviceDay, noDay);
  if (day === null || totalDays <= 0) return null;
  // Whole days, rounded, so a daylight-saving shift cannot skew the count.
  const percent = (Math.round((day - rangeStart) / MS_PER_DAY) / totalDays) * 100;
  if (percent < 0 || percent > 100) return null;
  return (
    <span className={`${baseClass}__today`} style={{ left: `${percent}%`, '--ds-gantt-today-at': percent } as CSSProperties}>
      <span className={`${baseClass}__today-label`}>{label}</span>
    </span>
  );
}
