/**
 * rift-ds/schedule: the scheduling engine the Scheduler components share,
 * published so an app's own code lays out, filters and reads events by the
 * same rules. No React, no browser API and no runtime dependency, so a
 * server, a route handler and a client view can all import it.
 *
 * Time is wall-clock time, done in whole-minute stamps (time.ts); events,
 * calendars and people are one model every view reads (model.ts); the
 * overlap layout (lanes.ts), free and busy time (availability.ts), the
 * locale's words for a schedule (format.ts) and iCalendar feeds (ical.ts)
 * are built on them.
 */

export {
  DAY_MINUTES,
  addDays,
  addMonths,
  clip,
  clipAll,
  clockMinutes,
  dayString,
  daysBetween,
  daysFrom,
  formatStamp,
  fractionOf,
  gaps,
  mergeIntervals,
  minuteOfDay,
  monthStart,
  monthWeeks,
  overlaps,
  sameMonth,
  segmentsByDay,
  snap,
  startOfDay,
  toStamp,
  weekOf,
  weekStart,
  weekdayOf,
} from './time';
export type { DayString, DaySegment, Interval, Stamp, StampString } from './time';

export { ACCENT_TOKEN, SCHEDULE_COLORS, busyDays, eventFields, eventsFor, resolveEvent, resolveEvents } from './model';
export type {
  ResolvedEvent,
  ScheduleCalendar,
  ScheduleColor,
  ScheduleEvent,
  ScheduleEventFields,
  ScheduleEventKind,
  ScheduleGuest,
  SchedulePerson,
  ScheduleResponse,
} from './model';

export { layoutLanes } from './lanes';
export type { LaneInput, LaneLayout, LanePlacement } from './lanes';

export { DEFAULT_WORKING_DAYS, busyFor, commonFree, workingFor } from './availability';

export { scheduleFormat } from './format';
export type { ScheduleFormat } from './format';

export { feedUrlFrom, parseICalendar } from './ical';
export type { ParseOptions, ParsedCalendar } from './ical';
