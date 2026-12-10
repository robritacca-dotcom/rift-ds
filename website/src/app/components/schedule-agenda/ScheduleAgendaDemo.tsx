"use client";

import React, { useMemo, useState } from "react";
import { ScheduleAgenda } from "rift-ds/components/ScheduleAgenda/ScheduleAgenda";
import { formatStamp, resolveEvents, type ScheduleCalendar, type ScheduleEvent, type Stamp } from "rift-ds/schedule";

/** A fictional team's calendars and a fortnight of their events. */
const CALENDARS: ScheduleCalendar[] = [
  { id: "team", label: "Team", color: "cobalt" },
  { id: "launch", label: "Launch", color: "coral" },
  { id: "people", label: "People", color: "mint" },
];

const EVENTS: ScheduleEvent[] = [
  { id: "standup", title: "Stand-up", start: "2026-03-09T09:30", end: "2026-03-09T09:45", calendarId: "team" },
  { id: "planning", title: "Sprint planning", start: "2026-03-09T10:00", end: "2026-03-09T11:30", calendarId: "team", location: "Room 4" },
  { id: "offsite", title: "Design offsite", start: "2026-03-10", end: "2026-03-12", allDay: true, calendarId: "people" },
  { id: "review", title: "Launch review", start: "2026-03-10T14:00", end: "2026-03-10T15:00", calendarId: "launch" },
  { id: "hold", title: "Hold: usability test", start: "2026-03-12T15:00", end: "2026-03-12T16:30", calendarId: "team", tentative: true },
  { id: "demo", title: "Demo day", start: "2026-03-16T15:00", end: "2026-03-16T16:00", calendarId: "launch" },
  { id: "retro", title: "Retro", start: "2026-03-19T11:00", end: "2026-03-19T12:00", calendarId: "team" },
];

/** The agenda a host keeps: a row opens its details, Alt with an arrow moves an event a day, Delete removes it. */
export function ScheduleAgendaDemo() {
  const [events, setEvents] = useState(EVENTS);
  const resolved = useMemo(() => resolveEvents(events, CALENDARS), [events]);
  const move = (id: string, start: Stamp, end: Stamp) =>
    setEvents((all) => all.map((e) => (e.id === id ? { ...e, start: formatStamp(start), end: formatStamp(end) } : e)));
  return (
    <ScheduleAgenda
      from="2026-03-09"
      days={14}
      now="2026-03-09T08:00"
      events={resolved}
      onEventChange={move}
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
