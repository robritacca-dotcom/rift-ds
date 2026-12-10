"use client";

/**
 * The lab's schedule as state: the events, the changes the views make to
 * them, and an undo and redo history. Every change is one commit (a drag
 * commits on release, a key press on the press), so one undo step is one
 * gesture; a new change clears what redo could bring back.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { resolveEvents, type ScheduleCalendar, type ScheduleEvent, type ScheduleResponse } from "rift-ds/schedule";
import { DAY_MINUTES, dayString, formatStamp, type Stamp } from "rift-ds/schedule";

/** A new event's id, made when it is saved (in a handler, never in render). */
export const newEventId = () => `e${Date.now().toString(36)}`;

export interface ScheduleChange {
  /** What happened, in a few words, for the toast that offers Undo. */
  summary: string;
}

export function useSchedule(initial: ScheduleEvent[], calendars: ScheduleCalendar[]) {
  const [events, setEvents] = useState(initial);
  const history = useRef<ScheduleEvent[][]>([]);
  const future = useRef<ScheduleEvent[][]>([]);
  const resolved = useMemo(() => resolveEvents(events, calendars), [events, calendars]);

  const commit = useCallback((next: (current: ScheduleEvent[]) => ScheduleEvent[]) => {
    setEvents((current) => {
      history.current.push(current);
      if (history.current.length > 50) history.current.shift();
      future.current = [];
      return next(current);
    });
  }, []);

  /**
   * Moves or resizes an event to a new interval, written back in its own
   * shape (an all-day event stays days), or in the shape `becomes` names
   * when a drop carried it across the all-day lane's edge.
   */
  const retime = useCallback(
    (id: string, start: Stamp, end: Stamp, becomes?: "allday" | "timed") =>
      commit((current) =>
        current.map((e) => {
          if (e.id !== id) return e;
          const allDay = becomes ? becomes === "allday" : Boolean(e.allDay);
          return allDay
            ? { ...e, allDay: true, start: dayString(start), end: dayString(end - DAY_MINUTES) }
            : { ...e, allDay: undefined, start: formatStamp(start), end: formatStamp(end) };
        }),
      ),
    [commit],
  );

  /**
   * Moves an event to another person's own calendar, at a new interval, in
   * one step (one undo). The organizer goes with it: the old owner's guest
   * entry becomes the new owner's, unless the new owner is already a guest.
   */
  const reassign = useCallback(
    (id: string, toPersonId: string, start: Stamp, end: Stamp) =>
      commit((current) =>
        current.map((e) => {
          if (e.id !== id) return e;
          const calendar = calendars.find((c) => c.ownerId === toPersonId);
          if (!calendar) return e;
          const from = calendars.find((c) => c.id === e.calendarId)?.ownerId;
          const already = e.guests?.some((g) => g.personId === toPersonId);
          const guests = e.guests
            ?.filter((g) => !(already && g.personId === from))
            .map((g) =>
              g.personId === from
                ? { ...g, personId: toPersonId }
                : g.personId === toPersonId
                  ? { ...g, organizer: true, response: "yes" as const }
                  : g,
            );
          return {
            ...e,
            calendarId: calendar.id,
            guests,
            start: e.allDay ? dayString(start) : formatStamp(start),
            end: e.allDay ? dayString(end - DAY_MINUTES) : formatStamp(end),
          };
        }),
      ),
    [commit, calendars],
  );

  const add = useCallback((event: ScheduleEvent) => commit((current) => [...current, event]), [commit]);

  const remove = useCallback((id: string) => commit((current) => current.filter((e) => e.id !== id)), [commit]);

  const rename = useCallback(
    (id: string, title: string) => commit((current) => current.map((e) => (e.id === id ? { ...e, title } : e))),
    [commit],
  );

  /** Replaces some of an event's fields at once (the editor's Save), as one undo step. */
  const update = useCallback(
    (id: string, patch: Partial<Omit<ScheduleEvent, "id">>) =>
      commit((current) => current.map((e) => (e.id === id ? { ...e, ...patch } : e))),
    [commit],
  );

  const respond = useCallback(
    (id: string, personId: string, response: ScheduleResponse) =>
      commit((current) =>
        current.map((e) =>
          e.id !== id
            ? e
            : { ...e, guests: e.guests?.map((g) => (g.personId === personId ? { ...g, response } : g)) },
        ),
      ),
    [commit],
  );

  // The stacks move outside the state updater, which React may run twice in development.
  const latest = useRef(events);
  useEffect(() => {
    latest.current = events;
  });

  const undo = useCallback(() => {
    const previous = history.current.pop();
    if (!previous) return false;
    future.current.push(latest.current);
    setEvents(previous);
    return true;
  }, []);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return false;
    history.current.push(latest.current);
    setEvents(next);
    return true;
  }, []);

  /**
   * Puts one calendar's events in place of whatever it had (a feed loaded
   * or removed). A load is not an edit, so it clears undo and redo: an undo
   * past it would bring back a schedule without the calendar.
   */
  const replaceCalendar = useCallback((calendarId: string, next: ScheduleEvent[]) => {
    history.current = [];
    future.current = [];
    setEvents((current) => [...current.filter((e) => e.calendarId !== calendarId), ...next]);
  }, []);

  return { events, resolved, replaceCalendar, retime, reassign, add, remove, rename, update, respond, undo, redo };
}
