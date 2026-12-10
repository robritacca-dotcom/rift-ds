"use client";

import React, { useMemo, useState } from "react";
import { ScheduleYear } from "rift-ds/components/ScheduleYear/ScheduleYear";

/** A fictional team's busy days, a few a month, through 2026. */
const BUSY = new Set(
  Array.from({ length: 12 }, (_, m) => {
    const month = String(m + 1).padStart(2, "0");
    return [6, 13, 21].map((d) => `2026-${month}-${String(d + (m % 3)).padStart(2, "0")}`);
  }).flat(),
);

/** The year view with a chosen day: pressing a day chooses it, as a schedule would open it. */
export function ScheduleYearDemo() {
  const [value, setValue] = useState("2026-03-11");
  const isDateMarked = useMemo(() => (date: string) => BUSY.has(date), []);
  return (
    <ScheduleYear
      year={2026}
      today="2026-03-11"
      value={value}
      onDateSelect={setValue}
      onMonthPress={(month) => setValue(`${month}-01`)}
      isDateMarked={isDateMarked}
    />
  );
}
