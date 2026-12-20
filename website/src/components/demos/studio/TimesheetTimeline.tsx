"use client";

/**
 * The Timesheet's main view: a pay period laid out as one timeline a day, each
 * person's shifts across it, stacked down the page. Each is the library's
 * ScheduleTimeline cut to the same hours, so a shift sits in the same place on
 * every day and nothing pans sideways. It sits in DataTable's `body` slot, so
 * the table's toolbar stays and its search, filters and Describe narrow the
 * days too: an entry shows when its row is among the table's `matchingIds`,
 * and a day or a person with none is left out. A time entry holds a day and a
 * duration, not a time of day, so each person's entries are laid end to end
 * from the start of the working day, in the order they were logged; the note
 * under the days says so. The view only reads: a change to time is the Log
 * time action. Pressing a shift opens its time entry in the record panel
 * beside the page, as a row of the table does.
 */

import { useMemo } from "react";
import { useDataTable } from "rift-ds/components/DataTable/DataTable";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { ScheduleTimeline } from "rift-ds/components/ScheduleTimeline/ScheduleTimeline";
import { Text } from "rift-ds/components/Text/Text";
import { resolveEvents, type ScheduleCalendar, type ScheduleColor, type ScheduleEvent, type SchedulePerson } from "rift-ds/schedule";
import { STUDIO_LOCALE, STUDIO_PEOPLE, type StudioLedger, type StudioTimeEntry } from "@/data/studio-ledger";
import styles from "./StudioDemo.module.css";

/** Where each person's day starts, and how long it runs, on the wall clock. */
const DAY_START_MINUTES = 9 * 60;
const WORKING_HOURS = { start: "09:00", end: "17:00" };
/** The hours every day shows, more when someone worked later. */
const FIRST_HOUR = 8;
const LAST_HOUR = 18;

/** One accent per person, so a row's bars read as that person's. */
const PERSON_COLORS: ScheduleColor[] = ["violet", "mint", "cobalt"];

const personId = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, "-");
const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const duration = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

const dayName = new Intl.DateTimeFormat(STUDIO_LOCALE, { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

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

export function TimesheetTimeline({ ledger, days, entries, opened, onOpen }: { ledger: StudioLedger; days: readonly string[]; entries: readonly StudioTimeEntry[]; /** The time entry open in the record panel, marked on its day. */ opened: string | null; /** A shift pressed open, or closed. */ onOpen: (id: string | null) => void }) {
  const table = useDataTable();
  const matchingKey = table?.matchingIds.join("|") ?? null;
  /* The period's entries behind the rows the table matches now: the same time the table totals. */
  const shown = useMemo(() => {
    if (matchingKey === null) return entries;
    const matching = new Set(matchingKey ? matchingKey.split("|") : []);
    return entries.filter((entry) => matching.has(entry.id));
  }, [entries, matchingKey]);
  /* The days with a shift, in order, each with its events and the people who worked it, in the studio's order. */
  const shifts = useMemo(
    () =>
      days.flatMap((date) => {
        const on = shown.filter((entry) => entry.date === date);
        if (!on.length) return [];
        const logged = new Set(on.map((entry) => entry.person));
        const people: SchedulePerson[] = STUDIO_PEOPLE.filter((name) => logged.has(name)).map((name) => ({ id: personId(name), name, workingHours: WORKING_HOURS }));
        return [{ date, people, total: duration(on.reduce((sum, entry) => sum + entry.minutes, 0)), events: resolveEvents(eventsOf(ledger, on), CALENDARS) }];
      }),
    [ledger, shown, days],
  );
  /* One set of hours for every day, so they line up down the page. */
  const endHour = useMemo(() => {
    const longest = new Map<string, number>();
    for (const entry of shown) longest.set(`${entry.person}:${entry.date}`, (longest.get(`${entry.person}:${entry.date}`) ?? 0) + entry.minutes);
    return Math.min(24, Math.max(LAST_HOUR, Math.ceil((DAY_START_MINUTES + Math.max(0, ...longest.values())) / 60)));
  }, [shown]);
  if (!shifts.length)
    return entries.length ? (
      <EmptyState icon="search_off" title="No matching time" description="Adjust the search or filters and try again." variant="plain" size="compact" /* density: matches the table's own empty state, which is compact in this spot */ />
    ) : (
      <EmptyState icon="schedule" title="No time logged" description="Nobody logged time in this pay period." variant="plain" size="compact" /* density: matches the table's own empty state, which is compact in this spot */ />
    );
  return (
    <>
      <div className={styles.shifts}>
        {shifts.map(({ date, people, total, events }) => (
          <ScheduleTimeline
            key={date}
            people={people}
            calendars={CALENDARS}
            events={events}
            from={date}
            days={1}
            startHour={FIRST_HOUR}
            endHour={endHour}
            zoomHours={endHour - FIRST_HOUR}
            readOnly
            openEventId={opened}
            onOpenEventIdChange={onOpen}
            /* The corner holds the day's total, which is what a shift adds up to. */
            peopleCountLabel={() => `${total} logged`}
            aria-label={`${dayName.format(new Date(`${date}T00:00:00Z`))}, ${total} logged`}
          />
        ))}
      </div>
      <Text tier="paragraph-sm" tone="neutral">
        An entry records a day and a duration, so each person&rsquo;s day is laid out from 9:00. Dashed bars are time not yet invoiced.
      </Text>
    </>
  );
}
