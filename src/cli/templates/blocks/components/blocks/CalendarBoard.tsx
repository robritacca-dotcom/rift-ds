'use client';

/**
 * A calendar: the Scheduler in every view, beside a pane with a small month
 * and the calendars to show or hide. It holds no events. Give it yours and
 * hear every change in `onEventsChange`, with a line that says what happened;
 * its page (app/calendar/page.tsx) shows it with a sample week in the app
 * shell. Below the laptop width the pane is a drawer. This file is yours.
 */

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Checkbox } from 'rift-ds/components/Checkbox/Checkbox';
import { DatePicker } from 'rift-ds/components/DatePicker/DatePicker';
import { Drawer } from 'rift-ds/components/Drawer/Drawer';
import { Panel } from 'rift-ds/components/Panel/Panel';
import { Scheduler, type SchedulerView } from 'rift-ds/components/Scheduler/Scheduler';
import {
  ACCENT_TOKEN,
  busyDays,
  formatStamp,
  resolveEvents,
  type ScheduleCalendar,
  type ScheduleEvent,
  type SchedulePerson,
  type Stamp,
} from 'rift-ds/schedule';
import { BREAKPOINT_MID_PX, BREAKPOINT_PHONE_PX, mediaBelow } from 'rift-ds/tokens/breakpoints';
import styles from './CalendarBoard.module.css';

const VIEWS: SchedulerView[] = ['day', '3day', 'week', 'month', 'year', 'agenda', 'timeline'];

/** At and below this width the pane is a drawer; CalendarBoard.module.css drops its column at the same one. */
const NARROW = mediaBelow(BREAKPOINT_MID_PX);
/** A phone opens on the day: a week's columns have no room for an event's name. */
const PHONE = mediaBelow(BREAKPOINT_PHONE_PX);

function useMedia(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/** An event at a new time; an all-day event is kept in whole days. */
function movedTo(event: ScheduleEvent, start: Stamp, end: Stamp, becomes?: 'allday' | 'timed'): ScheduleEvent {
  const wholeDays = becomes ? becomes === 'allday' : event.allDay;
  return wholeDays
    ? { ...event, allDay: true, start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10) }
    : { ...event, allDay: undefined, start: formatStamp(start), end: formatStamp(end) };
}

export interface CalendarGroup {
  id: string;
  label: string;
  calendarIds: string[];
}

export interface CalendarBoardProps {
  events: ScheduleEvent[];
  calendars: ScheduleCalendar[];
  /** How the pane groups the calendars. */
  groups: CalendarGroup[];
  people: SchedulePerson[];
  /** The person reading, whose calendar a new event lands on. */
  viewerId: string;
  /** Now, as YYYY-MM-DDTHH:mm. */
  now: string;
  /** Called with every event after a change, and what changed: "Design review moved". */
  onEventsChange: (events: ScheduleEvent[], what: string) => void;
}

export function CalendarBoard({ events, calendars, groups, people, viewerId, now, onEventsChange }: CalendarBoardProps) {
  const today = now.slice(0, 10);
  const phone = useMedia(PHONE);
  const narrow = useMedia(NARROW);
  const [pickedView, setPickedView] = useState<SchedulerView | null>(null);
  const view = pickedView ?? (phone ? 'day' : 'week');
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [hidden, setHidden] = useState<string[]>([]);
  const [paneOpen, setPaneOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const made = useRef(0);

  const go = (day: string) => {
    setDate(day);
    setMonth(day.slice(0, 7));
  };
  const busy = useMemo(
    () => busyDays(resolveEvents(events, calendars).filter(({ event }) => !hidden.includes(event.calendarId))),
    [events, calendars, hidden],
  );
  const titleOf = (id: string) => events.find((event) => event.id === id)?.title || 'Event';
  const change = (id: string, what: string, next: (event: ScheduleEvent) => ScheduleEvent) =>
    onEventsChange(events.map((event) => (event.id === id ? next(event) : event)), `${titleOf(id)} ${what}`);
  const add = (event: Omit<ScheduleEvent, 'id'>, what: string) =>
    onEventsChange([...events, { ...event, id: `new-${++made.current}` }], `${event.title || 'Event'} ${what}`);

  const pane = (
    <div className={styles.calendars}>
      <DatePicker
        size="compact"
        bare
        month={month}
        onMonthChange={setMonth}
        today={today}
        value={date}
        onDateSelect={(day) => {
          go(day);
          setDrawerOpen(false);
        }}
        isDateMarked={(day) => busy.has(day)}
        markedLabel="has events"
      />
      {groups.map((group) => (
        <fieldset key={group.id} className={styles.group}>
          <legend className={styles.groupTitle}>{group.label}</legend>
          {group.calendarIds.map((id) => {
            const calendar = calendars.find((entry) => entry.id === id);
            if (!calendar) return null;
            return (
              <div key={id} className={styles.item}>
                <Checkbox
                  size="compact"
                  label={calendar.label}
                  checked={!hidden.includes(id)}
                  onCheckedChange={(shown) => setHidden((current) => (shown ? current.filter((entry) => entry !== id) : [...current, id]))}
                />
                <span className={styles.swatch} style={{ background: ACCENT_TOKEN[calendar.color] }} aria-hidden="true" />
              </div>
            );
          })}
        </fieldset>
      ))}
    </div>
  );

  return (
    <div className={styles.board} data-pane={paneOpen && !narrow ? 'open' : 'closed'}>
      {!narrow && paneOpen && (
        <Panel bordered className={styles.pane} role="region" aria-label="Calendars">
          {pane}
        </Panel>
      )}
      <Panel bordered className={styles.stage}>
        <Scheduler
          fit
          bare
          now={now}
          events={events}
          calendars={calendars}
          people={people}
          viewerId={viewerId}
          views={VIEWS}
          view={view}
          onViewChange={setPickedView}
          date={date}
          onDateChange={go}
          hiddenCalendarIds={hidden}
          onHiddenCalendarIdsChange={setHidden}
          sidebarOpen={narrow ? drawerOpen : paneOpen}
          onSidebarOpenChange={narrow ? setDrawerOpen : setPaneOpen}
          sidebarLabel="Calendars"
          onEventChange={(id, start, end, becomes) => change(id, 'moved', (event) => movedTo(event, start, end, becomes))}
          onEventCreate={(fields) => add(fields, 'added')}
          onEventUpdate={(id, changes) => change(id, 'saved', (event) => ({ ...event, ...changes }))}
          onEventDuplicate={(id) => {
            const source = events.find((event) => event.id === id);
            if (source) add(source, 'duplicated');
          }}
          onEventDelete={(id) => onEventsChange(events.filter((event) => event.id !== id), `${titleOf(id)} deleted`)}
          onEventRespond={(id, response) =>
            change(id, 'answered', (event) => ({
              ...event,
              guests: event.guests?.map((guest) => (guest.personId === viewerId ? { ...guest, response } : guest)),
            }))
          }
          onEventReassign={(id, start, end, personId) =>
            change(id, 'handed over', (event) => ({ ...movedTo(event, start, end), calendarId: personId }))
          }
        />
      </Panel>
      {narrow && (
        <Drawer open={drawerOpen} onOpenChange={setDrawerOpen} side="start" title="Calendars">
          {pane}
        </Drawer>
      )}
    </div>
  );
}
