"use client";

/**
 * The Timesheet's timeline view: a pay period's time drawn on the library's
 * ScheduleTimeline, in DataTable's `body` slot, so the table's toolbar stays
 * and its search, filters and Describe narrow the timeline too. It draws
 * exactly the entries behind the rows the table matches: `timeIn` (in
 * lib/demos/studio/tables.ts) hands both views the period's entries, and an
 * entry shows here when its person-and-project row is among the table's
 * `matchingIds`. Each person with a matching entry gets a row, and nobody
 * else. A time entry holds a day and a duration, not a time of day, so each
 * person's entries for a day are laid end to end from the start of the
 * working day, in the order they were logged; the note under the timeline
 * says so. The view only reads: a change to time is the Log time action.
 */

import { useMemo } from "react";
import { useDataTable } from "rift-ds/components/DataTable/DataTable";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { ScheduleTimeline } from "rift-ds/components/ScheduleTimeline/ScheduleTimeline";
import { Text } from "rift-ds/components/Text/Text";
import { resolveEvents, type ScheduleCalendar, type ScheduleColor, type ScheduleEvent, type SchedulePerson } from "rift-ds/schedule";
import { STUDIO_PEOPLE, type StudioLedger, type StudioTimeEntry } from "@/data/studio-ledger";
import { timesheetRowId } from "@/lib/demos/studio/tables";

/** Where each person's day starts, and how long it runs, on the wall clock. */
const DAY_START_MINUTES = 9 * 60;
const WORKING_HOURS = { start: "09:00", end: "17:00" };

/** One accent per person, so a row's bars read as that person's. */
const PERSON_COLORS: ScheduleColor[] = ["violet", "mint", "cobalt"];

const personId = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");
const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const duration = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

const CALENDARS: ScheduleCalendar[] = STUDIO_PEOPLE.map((name, i) => ({ id: `time-${personId(name)}`, label: name, color: PERSON_COLORS[i % PERSON_COLORS.length], ownerId: personId(name) }));

/** The entries as events: each person's day laid end to end from its start. */
function eventsOf(ledger: StudioLedger, entries: readonly StudioTimeEntry[]): ScheduleEvent[] {
  const projectName = new Map(ledger.projects.map((project) => [project.id, project.name]));
  const clientName = new Map(ledger.clients.map((client) => [client.id, client.name]));
  const cursor = new Map<string, number>();
  return entries.map((entry) => {
    const key = `${entry.person}:${entry.date}`;
    const start = cursor.get(key) ?? DAY_START_MINUTES;
    /* A day running past midnight would spill into the next; the seed has none, so such an overflow is clipped rather than drawn on the wrong day. */
    const end = Math.min(start + entry.minutes, 24 * 60 - 1);
    cursor.set(key, end);
    return {
      id: entry.id,
      title: projectName.get(entry.project) ?? entry.project,
      start: `${entry.date}T${clock(start)}`,
      end: `${entry.date}T${clock(end)}`,
      calendarId: `time-${personId(entry.person)}`,
      description: `${clientName.get(entry.client) ?? entry.client} · ${entry.service} · ${duration(entry.minutes)}${entry.billed ? " · billed" : ""}`,
      /* Unbilled time is drawn tentative: a dashed edge, so what is still to invoice stands out. */
      tentative: !entry.billed,
    };
  });
}

export function TimesheetTimeline({ ledger, days, entries }: { ledger: StudioLedger; days: readonly string[]; entries: readonly StudioTimeEntry[] }) {
  const table = useDataTable();
  const matchingKey = table?.matchingIds.join("|") ?? null;
  /* The period's entries behind the rows the table matches now: the same time the table totals. */
  const shown = useMemo(() => {
    if (matchingKey === null) return entries;
    const matching = new Set(matchingKey ? matchingKey.split("|") : []);
    return entries.filter((entry) => matching.has(timesheetRowId(entry)));
  }, [entries, matchingKey]);
  const events = useMemo(() => resolveEvents(eventsOf(ledger, shown), CALENDARS), [ledger, shown]);
  /* Everyone with time shown, in the studio's order; nobody else gets a row. */
  const people = useMemo<SchedulePerson[]>(() => {
    const logged = new Set(shown.map((entry) => entry.person));
    return STUDIO_PEOPLE.filter((name) => logged.has(name)).map((name) => ({ id: personId(name), name, workingHours: WORKING_HOURS }));
  }, [shown]);
  if (!people.length)
    return entries.length ? (
      <EmptyState icon="search_off" title="No matching time" description="Adjust the search or filters and try again." variant="plain" size="compact" /* density: matches the table's own empty state, which is compact in this spot */ />
    ) : (
      <EmptyState icon="schedule" title="No time logged" description="Nobody logged time in this pay period." variant="plain" size="compact" /* density: matches the table's own empty state, which is compact in this spot */ />
    );
  return (
    <>
      <ScheduleTimeline
        people={people}
        calendars={CALENDARS}
        events={events}
        from={days[0]}
        days={days.length}
        zoomHours={9}
        /* Opens on today when it is in the period, otherwise on the period’s first morning. */
        scrollToHour={8}
        readOnly
        aria-label="Time logged in the pay period, by person"
      />
      <Text tier="paragraph-sm" tone="neutral">
        An entry records a day and a duration, so each person&rsquo;s day is laid out from 9:00. Dashed bars are time not yet invoiced.
      </Text>
    </>
  );
}
