/**
 * Free and busy: what the people timeline shades and what "find a time"
 * offers. A person is busy during any timed event they are in that is not
 * tentative and that they have not declined; all-day events are context
 * (a holiday, a birthday) and never block. Outside their working hours a
 * person counts as unavailable, which the timeline shades apart from busy.
 *
 * Pure; tested in availability.test.ts.
 */

import { eventsFor, type ResolvedEvent, type ScheduleCalendar, type SchedulePerson } from "./model";
import {
  DAY_MINUTES,
  clipAll,
  clockMinutes,
  gaps,
  mergeIntervals,
  startOfDay,
  weekdayOf,
  type Interval,
} from "./time";

/** A person's busy intervals inside a window, merged. */
export function busyFor(
  person: SchedulePerson,
  events: ResolvedEvent[],
  calendars: ScheduleCalendar[],
  window: Interval,
): Interval[] {
  const blocking = eventsFor(person.id, events, calendars).filter(
    (r) => !r.spansDays && !r.event.tentative,
  );
  return clipAll(mergeIntervals(blocking.map(({ start, end }) => ({ start, end }))), window);
}

/** Monday to Friday: the working days of a person who names none. */
export const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5];

/**
 * A person's working hours on every working day the window touches, cut to
 * the window. Someone with no hours set works all day on their working days.
 */
export function workingFor(person: SchedulePerson, window: Interval): Interval[] {
  const from = clockMinutes(person.workingHours?.start) ?? 0;
  const parsedTo = clockMinutes(person.workingHours?.end);
  const to = parsedTo === null || parsedTo <= from ? DAY_MINUTES : parsedTo;
  const workdays = person.workingDays ?? DEFAULT_WORKING_DAYS;
  const out: Interval[] = [];
  for (let day = startOfDay(window.start); day < window.end; day += DAY_MINUTES) {
    if (workdays.includes(weekdayOf(day))) out.push({ start: day + from, end: day + to });
  }
  return clipAll(out, window);
}

/** Where every one of `people` is working and free, in pieces of at least `minMinutes`. */
export function commonFree(
  people: SchedulePerson[],
  events: ResolvedEvent[],
  calendars: ScheduleCalendar[],
  window: Interval,
  minMinutes = 30,
): Interval[] {
  const blocked: Interval[] = [];
  for (const person of people) {
    blocked.push(...busyFor(person, events, calendars, window));
    // Off hours block too: the gaps in a person's working hours.
    blocked.push(...gaps(workingFor(person, window), window));
  }
  return gaps(blocked, window).filter((g) => g.end - g.start >= minMinutes);
}
