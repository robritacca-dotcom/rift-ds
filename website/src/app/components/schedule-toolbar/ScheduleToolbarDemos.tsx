"use client";

import React, { useRef, useState } from "react";
import { ScheduleToolbar } from "rift-ds/components/ScheduleToolbar/ScheduleToolbar";
import { addDays, scheduleFormat, weekStart, toStamp } from "rift-ds/schedule";
import styles from "./page.module.css";

const VIEWS = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

const TODAY = "2026-12-08";

/** One week at a time, stepped by the arrows, the keys and Today, with the range as the title. */
function useWeek() {
  const [day, setDay] = useState(TODAY);
  const start = weekStart(day, 0);
  const format = scheduleFormat("en-US");
  const from = toStamp(start)!;
  return {
    title: format.span(from, toStamp(addDays(start, 7))!),
    foldedTitle: format.month(from),
    onToday: () => setDay(TODAY),
    onStep: (direction: -1 | 1) => setDay((d) => addDays(d, direction * 7)),
  };
}

export function ScheduleToolbarDemo({ narrow = false }: { narrow?: boolean }) {
  const week = useWeek();
  const scope = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  const [picking, setPicking] = useState(false);
  return (
    <div ref={scope} className={`${styles.demoSurface} ${narrow ? styles.narrow : ""}`}>
      <ScheduleToolbar
        {...week}
        titleAs="h3"
        views={VIEWS}
        defaultView="week"
        previousLabel="Previous week"
        nextLabel="Next week"
        primaryAction={{ label: "Create", onSelect: () => {} }}
        sidebarLabel="Calendars"
        sidebarOpen={open}
        onSidebarOpenChange={setOpen}
        onTitlePress={() => setPicking((v) => !v)}
        titleExpanded={picking}
        shortcutScope={scope}
      />
    </div>
  );
}
