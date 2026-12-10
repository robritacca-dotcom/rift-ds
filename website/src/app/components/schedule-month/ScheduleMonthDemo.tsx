"use client";

import React, { useMemo, useState } from "react";
import { ScheduleMonth } from "rift-ds/components/ScheduleMonth/ScheduleMonth";
import { formatStamp, resolveEvents, type ScheduleCalendar, type ScheduleEvent, type Stamp } from "rift-ds/schedule";

/** A fictional team's calendars and a month of their events. */
const CALENDARS: ScheduleCalendar[] = [
  { id: "team", label: "Team", color: "cobalt" },
  { id: "launch", label: "Launch", color: "coral" },
  { id: "people", label: "People", color: "mint" },
];

const EVENTS: ScheduleEvent[] = [
  { id: "standup", title: "Stand-up", start: "2026-03-09T09:30", end: "2026-03-09T09:45", calendarId: "team" },
  { id: "planning", title: "Sprint planning", start: "2026-03-09T10:00", end: "2026-03-09T11:30", calendarId: "team", location: "Room 4" },
  { id: "interviews", title: "Interviews", start: "2026-03-09T13:00", end: "2026-03-09T15:00", calendarId: "people" },
  { id: "sync", title: "Partner sync", start: "2026-03-09T16:00", end: "2026-03-09T16:30", calendarId: "launch" },
  { id: "offsite", title: "Design offsite", start: "2026-03-10", end: "2026-03-12", allDay: true, calendarId: "people" },
  { id: "review", title: "Launch review", start: "2026-03-10T14:00", end: "2026-03-10T15:00", calendarId: "launch" },
  { id: "hold", title: "Hold: usability test", start: "2026-03-12T15:00", end: "2026-03-12T16:30", calendarId: "team", tentative: true },
  { id: "freeze", title: "Code freeze", start: "2026-03-13", end: "2026-03-17", allDay: true, calendarId: "launch" },
  { id: "demo", title: "Demo day", start: "2026-03-16T15:00", end: "2026-03-16T16:00", calendarId: "launch" },
  { id: "retro", title: "Retro", start: "2026-03-19T11:00", end: "2026-03-19T12:00", calendarId: "team" },
];

/** The month a host keeps: drags and keys move events, a drag across empty days adds one, Delete removes one. */
export function ScheduleMonthDemo() {
  const [events, setEvents] = useState(EVENTS);
  const resolved = useMemo(() => resolveEvents(events, CALENDARS), [events]);
  // An all-day event keeps whole days, its last day inclusive; a timed one its minutes.
  const move = (id: string, start: Stamp, end: Stamp) =>
    setEvents((all) =>
      all.map((e) =>
        e.id !== id
          ? e
          : e.allDay
            ? { ...e, start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10) }
            : { ...e, start: formatStamp(start), end: formatStamp(end) },
      ),
    );
  const create = (start: Stamp, end: Stamp) =>
    setEvents((all) => [
      ...all,
      { id: `new-${all.length}`, title: "New event", start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10), allDay: true, calendarId: "team" },
    ]);
  return (
    <ScheduleMonth
      month="2026-03"
      now="2026-03-11T08:00"
      events={resolved}
      onEventChange={move}
      onEventCreate={create}
      onEventDelete={(id) => setEvents((all) => all.filter((e) => e.id !== id))}
      renderEventPanel={(r) => (
        <div style={{ padding: "var(--padding-400)" }}>
          <strong>{r.event.title}</strong>
          {r.event.location && <p style={{ margin: 0 }}>{r.event.location}</p>}
        </div>
      )}
    />
  );
}
