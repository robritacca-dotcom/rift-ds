/**
 * The schedule's data model: the calendars, the people and the events every
 * Scheduler view reads. One event shape serves the vertical time grid,
 * the horizontal people timeline, the month, the year and the agenda, so a
 * view is only ever a different layout of the same list.
 *
 * The colour vocabulary is the seven core accent roles EventCalendar,
 * ResourceTimeline and GanttChart each declare a copy of; the schedule names
 * it once, and the Scheduler components read it from here.
 */

import {
  DAY_MINUTES,
  dayString,
  formatStamp,
  startOfDay,
  toStamp,
  type DayString,
  type Interval,
  type StampString,
} from "./time";

/** The core accent roles an event, a calendar or a person can wear. */
export const SCHEDULE_COLORS = ["neutral", "coral", "violet", "cobalt", "amber", "gold", "mint"] as const;
export type ScheduleColor = (typeof SCHEDULE_COLORS)[number];

/** The token behind each accent: the value the views' `--ds-schedule-accent` takes, for a host that draws an event of its own. */
export const ACCENT_TOKEN: Record<ScheduleColor, string> = {
  neutral: "var(--color-status-neutral-border)",
  coral: "var(--color-core-accent-coral)",
  violet: "var(--color-core-accent-violet)",
  cobalt: "var(--color-core-accent-cobalt)",
  amber: "var(--color-core-accent-amber)",
  gold: "var(--color-core-accent-gold)",
  mint: "var(--color-core-accent-mint)",
};

/** A calendar an event belongs to: a person's own, a team's, a holiday list. */
export interface ScheduleCalendar {
  id: string;
  label: string;
  color: ScheduleColor;
  /** Whose calendar it is, when it is one person's. */
  ownerId?: string;
}

/** Someone who can be scheduled: a row in the people timeline, a guest on an event. */
export interface SchedulePerson {
  id: string;
  name: string;
  /** A portrait from the sample set, or nothing for initials. */
  avatar?: string;
  /** A short role line ("Design lead"). */
  role?: string;
  /** The team heading the person sits under in the people timeline. */
  team?: string;
  /** Working hours as `HH:mm` on the wall clock; outside them the timeline shades the row. */
  workingHours?: { start: string; end: string };
  /** The weekdays they work, 0 (Sunday) to 6. Monday to Friday when not set; the other days are shaded whole. */
  workingDays?: number[];
}

/** A guest's answer to an invitation. */
export type ScheduleResponse = "yes" | "no" | "maybe" | "awaiting";

/** What an event is in a time grid: in the all-day lane, or at a time of day. A drag across the lane's edge turns one into the other. */
export type ScheduleEventKind = "allday" | "timed";

export interface ScheduleGuest {
  personId: string;
  response: ScheduleResponse;
  /** The person who sent the invitation. */
  organizer?: boolean;
}

/** One event. Times are wall-clock strings; `allDay` events give days only. */
export interface ScheduleEvent {
  id: string;
  title: string;
  /** `YYYY-MM-DDTHH:mm`, or `YYYY-MM-DD` for an all-day event. */
  start: StampString | DayString;
  /** End, exclusive: `YYYY-MM-DDTHH:mm`, or for an all-day event the last day, inclusive. */
  end: StampString | DayString;
  allDay?: boolean;
  calendarId: string;
  /** Overrides the calendar's colour for this one event. */
  color?: ScheduleColor;
  location?: string;
  description?: string;
  guests?: ScheduleGuest[];
  /** Shown as tentative: a dashed edge, like GanttChart's projected bars. */
  tentative?: boolean;
  /** Fixed where it is: no drag or key moves, stretches or deletes it, in any view. It still opens. */
  locked?: boolean;
}

/** An event with its interval worked out once, the shape every layout reads. */
export interface ResolvedEvent extends Interval {
  event: ScheduleEvent;
  color: ScheduleColor;
  /** Runs over a whole day or more: drawn in the all-day lane, not on the hour grid. */
  spansDays: boolean;
}

/**
 * An event's interval and colour, or null when its times do not parse or end
 * before they start (a bad fixture is skipped, never drawn wrong). An all-day
 * event's inclusive last day becomes the midnight after it.
 */
export function resolveEvent(
  event: ScheduleEvent,
  calendars: ReadonlyMap<string, ScheduleCalendar>,
): ResolvedEvent | null {
  const start = toStamp(event.start);
  const rawEnd = toStamp(event.end);
  if (start === null || rawEnd === null) return null;
  const end = event.allDay ? rawEnd + DAY_MINUTES : rawEnd;
  if (end <= start) return null;
  const color = event.color ?? calendars.get(event.calendarId)?.color ?? "neutral";
  return { event, start, end, color, spansDays: Boolean(event.allDay) || end - start >= DAY_MINUTES };
}

/** Every event resolved, in start order (longer first on a tie), the bad ones dropped. */
export function resolveEvents(events: ScheduleEvent[], calendars: ScheduleCalendar[]): ResolvedEvent[] {
  const byId = new Map(calendars.map((c) => [c.id, c]));
  return events
    .map((e) => resolveEvent(e, byId))
    .filter((r): r is ResolvedEvent => r !== null)
    .sort((a, b) => a.start - b.start || b.end - a.end);
}

/** The events a person is in: as a guest, or as the owner of the calendar it sits on. */
export function eventsFor(
  personId: string,
  events: ResolvedEvent[],
  calendars: ScheduleCalendar[],
): ResolvedEvent[] {
  const owned = new Set(calendars.filter((c) => c.ownerId === personId).map((c) => c.id));
  return events.filter(
    (r) =>
      owned.has(r.event.calendarId) ||
      r.event.guests?.some((g) => g.personId === personId && g.response !== "no"),
  );
}

/** Every day any of `events` touches, as `YYYY-MM-DD`: a timed event its days up to the minute before it ends, an all-day event each of its days. */
export function busyDays(events: readonly Interval[]): Set<DayString> {
  const out = new Set<DayString>();
  for (const r of events) {
    for (let d = startOfDay(r.start); d < r.end; d += DAY_MINUTES) out.add(dayString(d));
  }
  return out;
}

/**
 * What an event form edits: the event less its id and colour. Times are the
 * stored wall-clock strings, an all-day event's `end` its last day. Guests
 * ride along unedited, so a form opened on a booked slot keeps who it was for.
 */
export type ScheduleEventFields = Pick<
  ScheduleEvent,
  "title" | "start" | "end" | "allDay" | "calendarId" | "location" | "description" | "guests"
>;

/** A form's starting point from a resolved event: its interval as stored strings, an all-day one by its days. */
export function eventFields(r: ResolvedEvent): ScheduleEventFields {
  const { event, start, end, spansDays } = r;
  return {
    title: event.title,
    calendarId: event.calendarId,
    location: event.location,
    description: event.description,
    guests: event.guests,
    allDay: spansDays || undefined,
    start: spansDays ? dayString(start) : formatStamp(start),
    end: spansDays ? dayString(end - DAY_MINUTES) : formatStamp(end),
  };
}
