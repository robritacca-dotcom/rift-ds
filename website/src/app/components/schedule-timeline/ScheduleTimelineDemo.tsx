"use client";

import React, { useMemo, useState } from "react";
import { ScheduleTimeline } from "rift-ds/components/ScheduleTimeline/ScheduleTimeline";
import { formatStamp, resolveEvents, type ScheduleCalendar, type ScheduleEvent, type SchedulePerson, type Stamp } from "rift-ds/schedule";
import { PORTRAITS } from "@/lib/attachment-demo";

/** A fictional team: four people, two teams, a calendar each. */
const PEOPLE: SchedulePerson[] = [
  { id: "maya", name: "Maya Lin", role: "Design lead", team: "Design", avatar: PORTRAITS.woman, workingHours: { start: "09:00", end: "17:00" } },
  { id: "sam", name: "Sam Ortiz", role: "Designer", team: "Design", workingHours: { start: "08:00", end: "16:00" } },
  { id: "daniel", name: "Daniel Park", role: "Engineer", team: "Engineering", avatar: PORTRAITS.man, workingHours: { start: "10:00", end: "18:00" } },
  { id: "ana", name: "Ana Ruiz", role: "Engineer", team: "Engineering", workingHours: { start: "09:00", end: "17:00" }, workingDays: [1, 2, 3, 4] },
];

const CALENDARS: ScheduleCalendar[] = [
  { id: "cal-maya", label: "Maya", color: "violet", ownerId: "maya" },
  { id: "cal-sam", label: "Sam", color: "mint", ownerId: "sam" },
  { id: "cal-daniel", label: "Daniel", color: "cobalt", ownerId: "daniel" },
  { id: "cal-ana", label: "Ana", color: "coral", ownerId: "ana" },
];

const EVENTS: ScheduleEvent[] = [
  { id: "crit", title: "Design crit", start: "2026-03-09T10:00", end: "2026-03-09T11:00", calendarId: "cal-maya", guests: [{ personId: "sam", response: "yes" }] },
  { id: "focus", title: "Focus time", start: "2026-03-09T13:00", end: "2026-03-09T15:00", calendarId: "cal-sam" },
  { id: "review", title: "Launch review", start: "2026-03-09T14:00", end: "2026-03-09T15:00", calendarId: "cal-daniel" },
  { id: "oncall", title: "On call", start: "2026-03-09T11:00", end: "2026-03-09T13:00", calendarId: "cal-ana" },
  { id: "pairing", title: "Pairing", start: "2026-03-10T11:30", end: "2026-03-10T12:30", calendarId: "cal-ana", tentative: true },
  { id: "planning", title: "Planning", start: "2026-03-10T10:00", end: "2026-03-10T11:30", calendarId: "cal-daniel", guests: [{ personId: "maya", response: "yes" }] },
];

/** The days a host keeps: drags and keys move, hand over and create events, and a free band books one for everyone chosen. */
export function ScheduleTimelineDemo() {
  const [events, setEvents] = useState(EVENTS);
  const resolved = useMemo(() => resolveEvents(events, CALENDARS), [events]);
  const times = (start: Stamp, end: Stamp) => ({ start: formatStamp(start), end: formatStamp(end) });
  const add = (calendarId: string, start: Stamp, end: Stamp, guests: string[] = []) =>
    setEvents((all) => [
      ...all,
      { id: `new-${all.length}`, title: "New event", ...times(start, end), calendarId, guests: guests.map((personId) => ({ personId, response: "yes" as const })) },
    ]);
  return (
    <ScheduleTimeline
      people={PEOPLE}
      calendars={CALENDARS}
      events={resolved}
      from="2026-03-09"
      days={3}
      now="2026-03-09T11:20"
      defaultChosenIds={["maya", "daniel"]}
      onEventChange={(id, start, end) => setEvents((all) => all.map((e) => (e.id === id ? { ...e, ...times(start, end) } : e)))}
      onEventReassign={(id, personId, start, end) =>
        setEvents((all) => all.map((e) => (e.id === id ? { ...e, ...times(start, end), calendarId: `cal-${personId}` } : e)))
      }
      onEventCreate={(personId, start, end) => add(`cal-${personId}`, start, end)}
      onEventDelete={(id) => setEvents((all) => all.filter((e) => e.id !== id))}
      onFreePress={(start, end, [owner, ...guests]) => add(`cal-${owner}`, start, end, guests)}
      renderEventPanel={(r) => (
        <div style={{ padding: "var(--padding-400)" }}>
          <strong>{r.event.title}</strong>
        </div>
      )}
    />
  );
}
