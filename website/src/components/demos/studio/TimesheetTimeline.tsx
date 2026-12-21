"use client";

/**
 * The Timesheet's main view: a pay period laid out as one timeline a day, each
 * person's shifts across it, stacked down the page. Each is the library's
 * ScheduleTimeline cut to the same hours, so a shift sits in the same place on
 * every day and nothing pans sideways. It sits in DataTable's `body` slot, so
 * the table's toolbar stays and its search, filters and Describe narrow the
 * days too: an entry shows when its row is among the table's `matchingIds`,
 * and a day or a person with none is left out. A shift sits at its own start
 * and end. Pressing one opens its time entry in the record panel beside the
 * page, as a row of the table does.
 *
 * In Edit mode (`editing`) the shifts take grips: a drag moves one, a grip
 * stretches it, a drop on another person's row hands it over, and Delete
 * removes it; dragging across a person's empty time starts Log time with that
 * person, day, start and end filled in. Right-clicking a shift offers Open,
 * Edit and Delete in any mode. Every one of these is an action of the
 * catalogue (log-time, edit-time, delete-time) made through the host's
 * callbacks, so Rift AI and an agent make the same changes; billed time is on
 * an invoice and does not move.
 */

import { useMemo, useState } from "react";
import { ContextMenu } from "rift-ds/components/ContextMenu/ContextMenu";
import { useDataTable } from "rift-ds/components/DataTable/DataTable";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { ScheduleTimeline } from "rift-ds/components/ScheduleTimeline/ScheduleTimeline";
import { Text } from "rift-ds/components/Text/Text";
import { formatStamp, resolveEvents, type Stamp, type ScheduleCalendar, type ScheduleColor, type ScheduleEvent, type SchedulePerson } from "rift-ds/schedule";
import { STUDIO_LOCALE, STUDIO_PEOPLE, minutesOfDay, type StudioLedger, type StudioTimeEntry } from "@/data/studio-ledger";
import styles from "./StudioDemo.module.css";

/** How long each person's working day runs, on the wall clock. */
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

/** The entries as events, each at its own start and end. */
function eventsOf(ledger: StudioLedger, entries: readonly StudioTimeEntry[]): ScheduleEvent[] {
  const projectName = new Map(ledger.projects.map((project) => [project.id, project.name]));
  const clientName = new Map(ledger.clients.map((client) => [client.id, client.name]));
  return entries.map((entry) => {
    const start = minutesOfDay(entry.start);
    /* A shift running past midnight would spill into the next day; one is clipped rather than drawn on the wrong day. */
    const end = Math.min(start + entry.minutes, 24 * 60 - 1);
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

/** A stamp's day and its time of day, as an action takes them. */
const partsOf = (stamp: Stamp) => {
  const [date, time] = formatStamp(stamp).split("T");
  return { date, time };
};

/** What the timeline asks of its host: each is an action of the catalogue, made by the host. */
export interface TimesheetEdits {
  /** A shift moved, stretched or handed to another person: edit-time's params. */
  onEdit: (id: string, params: { date: string; start: string; end: string; person?: string }) => void;
  /** Empty time drawn across: Log time with these filled in. */
  onLog: (params: { person: string; date: string; start: string; end: string }) => void;
  /** A shift deleted: delete-time. */
  onDelete: (id: string) => void;
  /** Edit a shift in the record panel. */
  onEditDetails: (id: string) => void;
}

export function TimesheetTimeline({
  ledger,
  days,
  entries,
  opened,
  onOpen,
  editing = false,
  edits,
}: {
  ledger: StudioLedger;
  days: readonly string[];
  entries: readonly StudioTimeEntry[];
  /** The time entry open in the record panel, marked on its day. */
  opened: string | null;
  /** A shift pressed open, or closed. */
  onOpen: (id: string | null) => void;
  /** Edit mode: grips to move and stretch shifts, and drawing new ones. */
  editing?: boolean;
  /** How a change is made; left out, the timeline only reads. */
  edits?: TimesheetEdits;
}) {
  /* The shift under the pointer when the menu opened, or none for empty time. */
  const [pointed, setPointed] = useState<string | null>(null);
  const byId = useMemo(() => new Map(entries.map((entry) => [entry.id, entry])), [entries]);
  const live = editing && edits !== undefined;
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
    return Math.min(24, Math.max(LAST_HOUR, ...shown.map((entry) => Math.ceil((minutesOfDay(entry.start) + entry.minutes) / 60))));
  }, [shown]);
  if (!shifts.length)
    return entries.length ? (
      <EmptyState icon="search_off" title="No matching time" description="Adjust the search or filters and try again." variant="plain" size="compact" /* density: matches the table's own empty state, which is compact in this spot */ />
    ) : (
      <EmptyState icon="schedule" title="No time logged" description="Nobody logged time in this pay period." variant="plain" size="compact" /* density: matches the table's own empty state, which is compact in this spot */ />
    );
  const shift = pointed ? byId.get(pointed) : undefined;
  const changeable = shift !== undefined && !shift.billed && edits !== undefined;
  const menu = shift
    ? [
        { label: "Open", icon: "open_in_new", onClick: () => onOpen(shift.id) },
        ...(changeable
          ? [
              { label: "Edit", icon: "edit", onClick: () => edits.onEditDetails(shift.id) },
              { type: "separator" as const },
              { label: "Delete", icon: "delete", destructive: true, onClick: () => edits.onDelete(shift.id) },
            ]
          : []),
      ]
    : [{ label: "Open the first shift", icon: "open_in_new", disabled: true }];
  return (
    <>
      <ContextMenu
        aria-label={shift ? "Shift" : "Timesheet"}
        size="compact" /* density: compact by design, a menu at the pointer */
        items={menu}
        onContextMenuCapture={(event) => setPointed((event.target as HTMLElement).closest<HTMLElement>("[data-event-id]")?.dataset.eventId ?? null)}
      >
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
            readOnly={!live}
            step={15}
            onEventChange={live ? (id, start, end) => edits.onEdit(id, { date: partsOf(start).date, start: partsOf(start).time, end: partsOf(end).time }) : undefined}
            onEventReassign={
              live
                ? (id, start, end, person) => edits.onEdit(id, { date: partsOf(start).date, start: partsOf(start).time, end: partsOf(end).time, person: people.find((row) => row.id === person)?.name ?? byId.get(id)?.person })
                : undefined
            }
            onEventCreate={live ? (start, end, person) => edits.onLog({ person: people.find((row) => row.id === person)?.name ?? STUDIO_PEOPLE[0], date: partsOf(start).date, start: partsOf(start).time, end: partsOf(end).time }) : undefined}
            onEventDelete={live ? (id) => edits.onDelete(id) : undefined}
            openEventId={opened}
            onOpenEventIdChange={onOpen}
            /* The corner holds the day's total, which is what a shift adds up to. */
            peopleCountLabel={() => `${total} logged`}
            aria-label={`${dayName.format(new Date(`${date}T00:00:00Z`))}, ${total} logged`}
          />
        ))}
      </div>
      </ContextMenu>
      <Text tier="paragraph-sm" tone="neutral">
        {live ? "Drag a shift to move it, stretch either edge to change its length, or drag across empty time to log a new one. " : ""}Dashed bars are time not yet invoiced; right-click a shift for more.
      </Text>
    </>
  );
}
