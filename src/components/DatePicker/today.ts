import { useMemo, useSyncExternalStore } from 'react';
import { formatDate, parseDate } from './calendar';

/**
 * Today, for the date pickers. Internal, beside calendar.ts.
 *
 * A calendar never reads the clock while it prerenders: a host's `today`
 * wins, and without one the device's date is read in the browser only,
 * through `useSyncExternalStore` with a null server snapshot (EventCalendar's
 * rule). So a server render and the hydration that follows it know no today,
 * draw no today ring and agree with each other; the browser then resolves
 * the date and the ring appears. A prerender has nothing unstable in it,
 * which a framework that checks for one (Next's cache components) requires.
 */

/** The month a calendar holds its place with, hidden, until its own is known. */
export const PLACEHOLDER_MONTH = new Date(2000, 0, 1);

const subscribeNothing = () => () => {};
/** The device's date as `YYYY-MM-DD`: a string, so the snapshot is stable within a day. */
const deviceDay = () => formatDate(new Date());
const noDay = () => null;

/** The host's `today` (`YYYY-MM-DD`), else the device's date once the browser has it, else null. */
export function useToday(pinned: string | undefined): Date | null {
  const device = useSyncExternalStore(subscribeNothing, pinned ? noDay : deviceDay, noDay);
  const deviceDate = useMemo(() => parseDate(device), [device]);
  const pinnedDate = useMemo(() => parseDate(pinned), [pinned]);
  return pinnedDate ?? deviceDate;
}
