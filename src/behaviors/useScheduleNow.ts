'use client';

/**
 * Now, for the schedule views: the device's wall clock as a `rift-ds/schedule`
 * stamp, so a time grid's now line, a timeline's and an agenda's "today"
 * read one clock.
 *
 * A render never reads the clock while it prerenders: the server snapshot
 * is null, so a server render and the hydration that follows it agree, and
 * the browser's time takes over straight after (DatePicker's `useToday`
 * rule). The snapshot is text at the precision asked for, so a view renders
 * again only when the minute (or the day) turns; the tick pauses while the
 * page is hidden. A pinned value (a demo, a test, a time zone the device is
 * not in) switches the clock off entirely.
 */

import { useSyncExternalStore } from 'react';
import { MOTION_DEADLINE_TICK_MS } from '../tokens/motion';
import { toStamp, type Stamp } from '../schedule/time';

const pad = (n: number) => String(n).padStart(2, '0');
const readMinute = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const readDay = () => readMinute().slice(0, 10);
const readNothing = () => null;

const subscribe = (onChange: () => void) => {
  let timer: number | undefined;
  const start = () => {
    window.clearInterval(timer);
    onChange();
    timer = window.setInterval(onChange, MOTION_DEADLINE_TICK_MS);
  };
  const onVisibility = () => {
    if (document.hidden) window.clearInterval(timer);
    else start();
  };
  start();
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
  };
};
const subscribeNothing = () => () => {};

/**
 * Now as a stamp: `pinned` (`YYYY-MM-DDTHH:mm`, or a day) when given, else
 * the device's wall clock at `precision`, null until the browser has read it.
 */
export function useScheduleNow(pinned?: string, precision: 'minute' | 'day' = 'minute'): Stamp | null {
  const live = useSyncExternalStore(
    pinned ? subscribeNothing : subscribe,
    pinned ? readNothing : precision === 'minute' ? readMinute : readDay,
    readNothing,
  );
  return toStamp(pinned ?? live ?? undefined);
}
