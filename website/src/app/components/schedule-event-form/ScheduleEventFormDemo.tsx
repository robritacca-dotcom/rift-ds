"use client";

import React, { useState } from "react";
import { ScheduleEventForm } from "rift-ds/components/ScheduleEventForm/ScheduleEventForm";
import type { ScheduleCalendar, ScheduleEventFields } from "rift-ds/schedule";
import styles from "./page.module.css";

const CALENDARS: ScheduleCalendar[] = [
  { id: "maya", label: "Maya Lin", color: "violet" },
  { id: "design", label: "Design team", color: "mint" },
];

const EDIT: ScheduleEventFields = {
  title: "Design crit",
  start: "2026-03-09T10:00",
  end: "2026-03-09T11:00",
  calendarId: "design",
  location: "Room 4",
};
const DRAFT: ScheduleEventFields = { title: "", start: "2026-03-09T14:00", end: "2026-03-09T15:00", calendarId: "maya" };

/** The form, and a line saying what Save handed back. */
export function ScheduleEventFormDemo({ quick = false }: { quick?: boolean }) {
  const [saved, setSaved] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  return (
    <div className={styles.demoSurface}>
      <ScheduleEventForm
        key={round}
        quick={quick}
        autoFocus={false}
        defaultValue={quick ? DRAFT : EDIT}
        calendars={CALENDARS}
        onSave={(fields) => {
          setSaved(`Saved “${fields.title}”, ${fields.start} to ${fields.end}`);
          setRound((n) => n + 1);
        }}
        onCancel={() => {
          setSaved("Cancelled");
          setRound((n) => n + 1);
        }}
      />
      {saved && (
        <p className={styles.cellText} role="status">
          {saved}
        </p>
      )}
    </div>
  );
}
