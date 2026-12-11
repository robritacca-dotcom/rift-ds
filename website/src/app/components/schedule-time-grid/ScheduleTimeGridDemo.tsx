"use client";

import React, { useMemo, useState } from "react";
import { ScheduleTimeGrid } from "rift-ds/components/ScheduleTimeGrid/ScheduleTimeGrid";
import { formatStamp, resolveEvents, type ScheduleCalendar, type ScheduleEvent, type ScheduleEventKind, type Stamp } from "rift-ds/schedule";

/** A fictional team's calendars and a week of their events. */
const CALENDARS: ScheduleCalendar[] = [
  { id: "team", label: "Team", color: "cobalt" },
  { id: "launch", label: "Launch", color: "coral" },
  { id: "people", label: "People", color: "mint" },
];

const EVENTS: ScheduleEvent[] = [
  { id: "standup", title: "Stand-up", start: "2026-03-09T09:30", end: "2026-03-09T09:45", calendarId: "team" },
  { id: "planning", title: "Sprint planning", start: "2026-03-09T10:00", end: "2026-03-09T11:30", calendarId: "team", location: "Room 4" },
  { id: "pairing", title: "Pairing", start: "2026-03-09T10:30", end: "2026-03-09T12:00", calendarId: "people" },
  { id: "offsite", title: "Design offsite", start: "2026-03-10", end: "2026-03-11", allDay: true, calendarId: "people" },
  { id: "review", title: "Launch review", start: "2026-03-10T14:00", end: "2026-03-10T15:00", calendarId: "launch" },
  { id: "hold", title: "Hold: usability test", start: "2026-03-12T15:00", end: "2026-03-12T16:30", calendarId: "team", tentative: true },
  { id: "demo", title: "Demo day", start: "2026-03-13T15:00", end: "2026-03-13T16:00", calendarId: "launch" },
];

/** The week a host keeps: drags and keys move and resize events, drawing adds one, Delete removes one. */
export function ScheduleTimeGridDemo() {
  const [events, setEvents] = useState(EVENTS);
  const resolved = useMemo(() => resolveEvents(events, CALENDARS), [events]);
  // An all-day event keeps whole days, its last day inclusive; a timed one its minutes.
  const change = (id: string, start: Stamp, end: Stamp, becomes?: ScheduleEventKind) =>
    setEvents((all) =>
      all.map((e) => {
        if (e.id !== id) return e;
        const allDay = becomes ? becomes === "allday" : Boolean(e.allDay);
        return allDay
          ? { ...e, allDay: true, start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10) }
          : { ...e, allDay: false, start: formatStamp(start), end: formatStamp(end) };
      }),
    );
  const create = (start: Stamp, end: Stamp) =>
    setEvents((all) => [...all, { id: `new-${all.length}`, title: "New event", start: formatStamp(start), end: formatStamp(end), calendarId: "team" }]);
  return (
    <ScheduleTimeGrid
      from="2026-03-08"
      days={7}
      now="2026-03-10T11:20"
      zoneLabel="ET"
      events={resolved}
      onEventChange={change}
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
