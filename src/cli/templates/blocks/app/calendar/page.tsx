'use client';

/**
 * The calendar block's page: a sample week, and the app shell around the
 * calendar (components/blocks/CalendarBoard.tsx). Every change is kept for
 * the visit and offers Undo. Send it to your server in `changeEvents`, and
 * read your own events in place of EVENTS.
 */

import { useState } from 'react';
import { Button } from 'rift-ds/components/Button/Button';
import { ToastProvider, useToast } from 'rift-ds/components/Toast/Toast';
import type { ScheduleCalendar, ScheduleEvent, SchedulePerson } from 'rift-ds/schedule';
import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import { CalendarBoard, type CalendarGroup } from '../../components/blocks/CalendarBoard';

/** The moment the sample week is seen at. Pass your own clock, as YYYY-MM-DDTHH:mm. */
const NOW = '2027-03-09T12:15';
const VIEWER = 'alex';

const PEOPLE: SchedulePerson[] = [
  { id: 'alex', name: 'Alex Morgan', role: 'Design lead', workingHours: { start: '09:00', end: '17:00' } },
  { id: 'priya', name: 'Priya Shah', role: 'Engineer', workingHours: { start: '08:00', end: '16:00' } },
  { id: 'sam', name: 'Sam Rivera', role: 'Product manager', workingHours: { start: '10:00', end: '18:00' } },
];

const CALENDARS: ScheduleCalendar[] = [
  { id: 'alex', label: 'Alex Morgan', color: 'cobalt', ownerId: 'alex' },
  { id: 'priya', label: 'Priya Shah', color: 'mint', ownerId: 'priya' },
  { id: 'sam', label: 'Sam Rivera', color: 'violet', ownerId: 'sam' },
  { id: 'team', label: 'Team', color: 'amber' },
  { id: 'holidays', label: 'Holidays', color: 'neutral' },
];

const GROUPS: CalendarGroup[] = [
  { id: 'mine', label: 'My calendars', calendarIds: ['alex', 'team'] },
  { id: 'other', label: 'Other calendars', calendarIds: ['priya', 'sam', 'holidays'] },
];

const everyone = PEOPLE.map((person) => ({ personId: person.id, response: 'yes' as const, organizer: person.id === 'sam' }));

const EVENTS: ScheduleEvent[] = [
  { id: 'e1', title: 'Weekly planning', start: '2027-03-08T10:00', end: '2027-03-08T11:00', calendarId: 'team', location: 'Room 4', guests: everyone },
  { id: 'e2', title: 'Focus: onboarding', start: '2027-03-08T13:00', end: '2027-03-08T16:00', calendarId: 'alex' },
  { id: 'e3', title: 'Stand-up', start: '2027-03-09T09:30', end: '2027-03-09T10:00', calendarId: 'team', guests: everyone },
  { id: 'e4', title: 'One to one', start: '2027-03-09T11:00', end: '2027-03-09T11:45', calendarId: 'alex', guests: [{ personId: 'alex', response: 'yes', organizer: true }, { personId: 'priya', response: 'yes' }] },
  { id: 'e5', title: 'Customer call', start: '2027-03-09T14:00', end: '2027-03-09T15:00', calendarId: 'sam', location: 'Video call' },
  { id: 'e6', title: 'Design review', start: '2027-03-10T10:00', end: '2027-03-10T11:30', calendarId: 'alex', guests: everyone },
  { id: 'e7', title: 'Roadmap review', start: '2027-03-10T13:00', end: '2027-03-10T14:00', calendarId: 'sam', guests: [{ personId: 'sam', response: 'yes', organizer: true }, { personId: 'alex', response: 'awaiting' }] },
  { id: 'e8', title: 'Release window', start: '2027-03-11T15:00', end: '2027-03-11T17:00', calendarId: 'priya', tentative: true },
  { id: 'e9', title: 'Demo', start: '2027-03-12T15:00', end: '2027-03-12T16:00', calendarId: 'team', guests: everyone },
  { id: 'e10', title: 'Team offsite', start: '2027-03-16', end: '2027-03-17', allDay: true, calendarId: 'team' },
  { id: 'e11', title: 'Good Friday', start: '2027-03-26', end: '2027-03-26', allDay: true, calendarId: 'holidays' },
];

export default function CalendarPage() {
  return (
    <ToastProvider position="bottom-center">
      <Calendar />
    </ToastProvider>
  );
}

function Calendar() {
  const [events, setEvents] = useState(EVENTS);
  const { toast } = useToast();

  const changeEvents = (next: ScheduleEvent[], what: string) => {
    const before = events;
    setEvents(next);
    toast({
      title: what,
      variant: 'neutral',
      action: <Button variant="tertiary" tone="neutral" size="compact" label="Undo" onClick={() => setEvents(before)} />,
    });
  };

  return (
    <AppShell activeKey="calendar" breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Calendar' }]} title="Calendar">
      <CalendarBoard
        events={events}
        calendars={CALENDARS}
        groups={GROUPS}
        people={PEOPLE}
        viewerId={VIEWER}
        now={NOW}
        onEventsChange={changeEvents}
      />
    </AppShell>
  );
}
