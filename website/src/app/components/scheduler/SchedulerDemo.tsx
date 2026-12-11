"use client";

import React, { useState } from "react";
import { Scheduler } from "rift-ds/components/Scheduler/Scheduler";
import { formatStamp, type ScheduleCalendar, type ScheduleEvent, type SchedulePerson, type Stamp } from "rift-ds/schedule";
import { PORTRAITS } from "@/lib/attachment-demo";

/** A fictional team: four people, a calendar each, and a shared one. */
const PEOPLE: SchedulePerson[] = [
  { id: "maya", name: "Maya Lin", role: "Design lead", team: "Design", avatar: PORTRAITS.woman, workingHours: { start: "09:00", end: "17:00" } },
  { id: "sam", name: "Sam Ortiz", role: "Designer", team: "Design", workingHours: { start: "08:00", end: "16:00" } },
  { id: "daniel", name: "Daniel Park", role: "Engineer", team: "Engineering", avatar: PORTRAITS.man, workingHours: { start: "10:00", end: "18:00" } },
  { id: "ana", name: "Ana Ruiz", role: "Engineer", team: "Engineering", workingHours: { start: "09:00", end: "17:00" } },
];

const CALENDARS: ScheduleCalendar[] = [
  { id: "cal-maya", label: "Maya", color: "violet", ownerId: "maya" },
  { id: "cal-sam", label: "Sam", color: "mint", ownerId: "sam" },
  { id: "cal-daniel", label: "Daniel", color: "cobalt", ownerId: "daniel" },
  { id: "cal-ana", label: "Ana", color: "coral", ownerId: "ana" },
  { id: "cal-team", label: "Team", color: "gold" },
];

const EVENTS: ScheduleEvent[] = [
  { id: "standup", title: "Stand-up", start: "2026-03-09T09:30", end: "2026-03-09T09:45", calendarId: "cal-team" },
  {
    id: "crit",
    title: "Design crit",
    start: "2026-03-09T10:00",
    end: "2026-03-09T11:00",
    calendarId: "cal-maya",
    location: "Room 4",
    guests: [
      { personId: "maya", response: "yes", organizer: true },
      { personId: "sam", response: "awaiting" },
    ],
  },
  { id: "focus", title: "Focus time", start: "2026-03-09T13:00", end: "2026-03-09T15:00", calendarId: "cal-sam" },
  { id: "review", title: "Launch review", start: "2026-03-10T14:00", end: "2026-03-10T15:00", calendarId: "cal-daniel" },
  { id: "planning", title: "Planning", start: "2026-03-11T10:00", end: "2026-03-11T11:30", calendarId: "cal-team" },
  { id: "oncall", title: "On call", start: "2026-03-11T11:00", end: "2026-03-11T13:00", calendarId: "cal-ana" },
  { id: "offsite", title: "Team offsite", start: "2026-03-12", end: "2026-03-13", allDay: true, calendarId: "cal-team" },
];

let nextId = 0;

/** A Scheduler over events this page keeps, so every change shows. */
export function SchedulerDemo({ readOnly = false }: { readOnly?: boolean }) {
  const [events, setEvents] = useState(EVENTS);
  const retime = (id: string, start: Stamp, end: Stamp, becomes?: "allday" | "timed") =>
    setEvents((all) =>
      all.map((e) => {
        if (e.id !== id) return e;
        const allDay = becomes ? becomes === "allday" : e.allDay;
        return allDay
          ? { ...e, allDay: true, start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10) }
          : { ...e, allDay: undefined, start: formatStamp(start), end: formatStamp(end) };
      }),
    );
  return (
    <Scheduler
      events={events}
      calendars={CALENDARS}
      people={PEOPLE}
      titleAs="h3"
      viewerId="sam"
      now="2026-03-09T11:20"
      defaultDate="2026-03-09"
      views={readOnly ? ["month", "agenda"] : ["day", "3day", "week", "month", "year", "agenda", "timeline"]}
      defaultView={readOnly ? "month" : "week"}
      readOnly={readOnly}
      legend={readOnly}
      onEventChange={retime}
      onEventCreate={(fields) => setEvents((all) => [...all, { id: `new-${++nextId}`, ...fields }])}
      onEventUpdate={(id, changes) => setEvents((all) => all.map((e) => (e.id === id ? { ...e, ...changes } : e)))}
      onEventDelete={(id) => setEvents((all) => all.filter((e) => e.id !== id))}
      onEventDuplicate={(id) =>
        setEvents((all) => {
          const source = all.find((e) => e.id === id);
          return source ? [...all, { ...source, id: `copy-${++nextId}` }] : all;
        })
      }
      onEventRespond={(id, response) =>
        setEvents((all) =>
          all.map((e) => (e.id === id ? { ...e, guests: e.guests?.map((g) => (g.personId === "sam" ? { ...g, response } : g)) } : e)),
        )
      }
      onEventReassign={(id, personId, start, end) => {
        retime(id, start, end);
        setEvents((all) => all.map((e) => (e.id === id ? { ...e, calendarId: `cal-${personId}` } : e)));
      }}
    />
  );
}
