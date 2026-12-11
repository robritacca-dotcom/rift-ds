"use client";

import React, { useState } from "react";
import { ScheduleEventPanel } from "rift-ds/components/ScheduleEventPanel/ScheduleEventPanel";
import { resolveEvents, type ScheduleCalendar, type ScheduleEvent, type SchedulePerson, type ScheduleResponse } from "rift-ds/schedule";
import { PORTRAITS } from "@/lib/attachment-demo";
import styles from "./page.module.css";

const PEOPLE: SchedulePerson[] = [
  { id: "maya", name: "Maya Lin", avatar: PORTRAITS.woman },
  { id: "sam", name: "Sam Ortiz" },
  { id: "daniel", name: "Daniel Park", avatar: PORTRAITS.man },
];
const CALENDARS: ScheduleCalendar[] = [{ id: "design", label: "Design team", color: "violet" }];
const CRIT: ScheduleEvent = {
  id: "crit",
  title: "Design crit",
  start: "2026-03-09T10:00",
  end: "2026-03-09T11:00",
  calendarId: "design",
  location: "Room 4, second floor",
  description: "Bring the onboarding flows; we will pick one to take forward.",
  guests: [
    { personId: "maya", response: "yes", organizer: true },
    { personId: "sam", response: "awaiting" },
    { personId: "daniel", response: "maybe" },
  ],
};

/** The panel as Sam sees it: their reply changes the event this page keeps. */
export function ScheduleEventPanelDemo() {
  const [event, setEvent] = useState(CRIT);
  const respond = (response: ScheduleResponse) =>
    setEvent((e) => ({ ...e, guests: e.guests?.map((g) => (g.personId === "sam" ? { ...g, response } : g)) }));
  const [r] = resolveEvents([event], CALENDARS);
  return (
    <div className={styles.demoSurface}>
      <ScheduleEventPanel
        event={r}
        people={PEOPLE}
        calendars={CALENDARS}
        viewerId="sam"
        onRespond={respond}
        onColorChange={(color) => setEvent((e) => ({ ...e, color }))}
      />
    </div>
  );
}
