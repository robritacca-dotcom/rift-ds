import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { formatStamp, type ScheduleCalendar, type ScheduleEvent, type ScheduleEventKind, type SchedulePerson, type Stamp } from '../../schedule';
import { PORTRAITS } from '../../stories/attachment-fixtures';
import { Scheduler, type SchedulerProps } from './Scheduler';

/** A fictional team: four people, one calendar each, and a shared one. */
const PEOPLE: SchedulePerson[] = [
  { id: 'maya', name: 'Maya Lin', role: 'Design lead', team: 'Design', avatar: PORTRAITS.woman, workingHours: { start: '09:00', end: '17:00' } },
  { id: 'sam', name: 'Sam Ortiz', role: 'Designer', team: 'Design', workingHours: { start: '08:00', end: '16:00' } },
  { id: 'daniel', name: 'Daniel Park', role: 'Engineer', team: 'Engineering', avatar: PORTRAITS.man, workingHours: { start: '10:00', end: '18:00' } },
  { id: 'ana', name: 'Ana Ruiz', role: 'Engineer', team: 'Engineering', workingHours: { start: '09:00', end: '17:00' } },
];

const CALENDARS: ScheduleCalendar[] = [
  { id: 'cal-maya', label: 'Maya', color: 'violet', ownerId: 'maya' },
  { id: 'cal-sam', label: 'Sam', color: 'mint', ownerId: 'sam' },
  { id: 'cal-daniel', label: 'Daniel', color: 'cobalt', ownerId: 'daniel' },
  { id: 'cal-ana', label: 'Ana', color: 'coral', ownerId: 'ana' },
  { id: 'cal-team', label: 'Team', color: 'gold' },
];

const EVENTS: ScheduleEvent[] = [
  { id: 'standup', title: 'Stand-up', start: '2026-03-09T09:30', end: '2026-03-09T09:45', calendarId: 'cal-team' },
  {
    id: 'crit',
    title: 'Design crit',
    start: '2026-03-09T10:00',
    end: '2026-03-09T11:00',
    calendarId: 'cal-maya',
    location: 'Room 4',
    guests: [
      { personId: 'maya', response: 'yes', organizer: true },
      { personId: 'sam', response: 'awaiting' },
    ],
  },
  { id: 'focus', title: 'Focus time', start: '2026-03-09T13:00', end: '2026-03-09T15:00', calendarId: 'cal-sam' },
  { id: 'review', title: 'Launch review', start: '2026-03-10T14:00', end: '2026-03-10T15:00', calendarId: 'cal-daniel' },
  { id: 'oncall', title: 'On call', start: '2026-03-11T11:00', end: '2026-03-11T13:00', calendarId: 'cal-ana' },
  { id: 'offsite', title: 'Team offsite', start: '2026-03-12', end: '2026-03-13', allDay: true, calendarId: 'cal-team' },
];

/** A host that keeps the events and applies every change the Scheduler reports. */
function Host(props: Partial<SchedulerProps>) {
  const [events, setEvents] = useState(EVENTS);
  const retime = (id: string, start: Stamp, end: Stamp, becomes?: ScheduleEventKind) =>
    setEvents((all) =>
      all.map((e) => {
        if (e.id !== id) return e;
        const allDay = becomes ? becomes === 'allday' : e.allDay;
        return allDay
          ? { ...e, allDay: true, start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10) }
          : { ...e, allDay: undefined, start: formatStamp(start), end: formatStamp(end) };
      }),
    );
  return (
    <Scheduler
      events={events}
      calendars={CALENDARS}
      people={PEOPLE}
      viewerId="sam"
      now="2026-03-09T11:20"
      defaultDate="2026-03-09"
      onEventChange={retime}
      onEventCreate={(fields) => setEvents((all) => [...all, { id: `new-${all.length}`, ...fields }])}
      onEventUpdate={(id, changes) => setEvents((all) => all.map((e) => (e.id === id ? { ...e, ...changes } : e)))}
      onEventDelete={(id) => setEvents((all) => all.filter((e) => e.id !== id))}
      onEventDuplicate={(id) =>
        setEvents((all) => {
          const source = all.find((e) => e.id === id);
          return source ? [...all, { ...source, id: `copy-${all.length}` }] : all;
        })
      }
      onEventRespond={(id, response) =>
        setEvents((all) =>
          all.map((e) =>
            e.id === id ? { ...e, guests: e.guests?.map((g) => (g.personId === 'sam' ? { ...g, response } : g)) } : e,
          ),
        )
      }
      onEventReassign={(id, start, end, personId) => {
        retime(id, start, end);
        setEvents((all) => all.map((e) => (e.id === id ? { ...e, calendarId: `cal-${personId}` } : e)));
      }}
      {...props}
    />
  );
}

const meta = {
  title: 'Components/Scheduler',
  component: Scheduler,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    readOnly: { control: 'boolean' },
    legend: { control: 'boolean' },
    bare: { control: 'boolean' },
  },
  args: {
    events: EVENTS,
    calendars: CALENDARS,
    people: PEOPLE,
    viewerId: 'sam',
    now: '2026-03-09T11:20',
    defaultDate: '2026-03-09',
  },
  // The host keeps the events, so a change shows; the args carry the rest.
  render: ({ events: _events, ...args }) => <Host {...args} />,
} satisfies Meta<typeof Scheduler>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** M switches to the month, Create opens the form, and Save puts the event on the calendar. */
export const KeysAndCreate: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Today' }));
    await userEvent.keyboard('m');
    await expect(await canvas.findByRole('heading', { name: 'March 2026' })).toBeVisible();
    await userEvent.keyboard('w');
    await expect(await canvas.findByRole('heading', { name: /Mar 8 – 14, 2026/ })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Create' }));
    const title = await body.findByRole('textbox', { name: 'Title' });
    await waitFor(() => expect(title).toHaveFocus());
    await userEvent.type(title, 'Planning');
    await userEvent.click(body.getByRole('button', { name: 'Save' }));
    await expect(await canvas.findByRole('button', { name: /Planning/ })).toBeVisible();
  },
};

/** An event's panel: the details, and Edit swaps in the form in the same Popover. */
export const EditAnEvent: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await canvas.findByRole('button', { name: /Focus time/ }));
    await userEvent.click(await body.findByRole('button', { name: 'Edit event' }));
    const title = await body.findByRole('textbox', { name: 'Title' });
    await userEvent.clear(title);
    await userEvent.type(title, 'Deep work');
    await userEvent.click(body.getByRole('button', { name: 'Save' }));
    await expect(await canvas.findByRole('button', { name: /Deep work/ })).toBeVisible();
  },
};

/** Every part's words reach it through the Scheduler: the picker, the panel and the form, here in German. */
export const Relabelled: Story = {
  args: {
    viewNameLabel: (view) => ({ day: 'Tag', '3day': '3 Tage', week: 'Woche', month: 'Monat', year: 'Jahr', agenda: 'Terminübersicht', timeline: 'Personen' })[view],
    toolbarProps: { viewLabel: 'Ansicht' },
    eventPanelProps: { editLabel: 'Termin bearbeiten', closeLabel: 'Schließen' },
    eventFormProps: { titleLabel: 'Titel', saveLabel: 'Speichern', cancelLabel: 'Abbrechen' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await expect((await canvas.findAllByLabelText('Ansicht')).length).toBeGreaterThan(0);
    await userEvent.click(await canvas.findByRole('button', { name: /Focus time/ }));
    await userEvent.click(await body.findByRole('button', { name: 'Termin bearbeiten' }));
    const title = await body.findByRole('textbox', { name: 'Titel' });
    /* The panel fades in, so the field is there a moment before it can be seen. */
    await waitFor(() => expect(title).toBeVisible());
    await userEvent.click(body.getByRole('button', { name: 'Abbrechen' }));
  },
};

/** Read-only, two views and a legend: events open to be read, nothing moves, and a chip hides a calendar. */
export const ReadOnlyWithLegend: Story = {
  args: { readOnly: true, legend: true, views: ['month', 'agenda'], defaultView: 'month' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: 'Create' })).toBeNull();
    await expect(await canvas.findByRole('button', { name: /Focus time/ })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Sam' }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: /Focus time/ })).toBeNull());
  },
};

/** The people timeline as one of the views. */
export const WithPeople: Story = {
  args: { views: ['week', 'timeline'], defaultView: 'timeline' },
};

/** One view: the picker is gone. */
export const OneView: Story = {
  args: { views: ['agenda'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: /Week|Schedule/ })).toBeNull();
  },
};

/** `size` holds the toolbar at one control height at every fold, for a host with a density of its own: here the default height on the full row, where the bar is otherwise compact. */
export const ToolbarSize: Story = {
  args: { size: 'default' },
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-schedule-toolbar')!;
    // Held at the default height whatever step the bar has folded to.
    await waitFor(() => expect(bar).toHaveClass('ds-schedule-toolbar--full'));
    await expect(bar).not.toHaveClass('ds-schedule-toolbar--compact');
  },
};

/** Fit: a fixed-height box, the view scrolling inside it. */
export const Fit: Story = {
  args: { fit: true },
  decorators: [(Story) => <div style={{ blockSize: '32rem' }}>{Story()}</div>],
};
