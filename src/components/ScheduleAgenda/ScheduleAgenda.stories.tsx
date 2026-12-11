import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { formatStamp, resolveEvents, type ScheduleCalendar, type ScheduleEvent, type Stamp } from '../../schedule';
import { ScheduleAgenda } from './ScheduleAgenda';

/** A fictional team's calendars and a fortnight of their events. */
const CALENDARS: ScheduleCalendar[] = [
  { id: 'team', label: 'Team', color: 'cobalt' },
  { id: 'launch', label: 'Launch', color: 'coral' },
  { id: 'people', label: 'People', color: 'mint' },
];

const EVENTS: ScheduleEvent[] = [
  { id: 'standup-9', title: 'Stand-up', start: '2026-03-09T09:30', end: '2026-03-09T09:45', calendarId: 'team' },
  { id: 'planning', title: 'Sprint planning', start: '2026-03-09T10:00', end: '2026-03-09T11:30', calendarId: 'team', location: 'Room 4' },
  { id: 'offsite', title: 'Design offsite', start: '2026-03-10', end: '2026-03-12', allDay: true, calendarId: 'people' },
  { id: 'review', title: 'Launch review', start: '2026-03-10T14:00', end: '2026-03-10T15:00', calendarId: 'launch' },
  { id: 'hold', title: 'Hold: usability test', start: '2026-03-12T15:00', end: '2026-03-12T16:30', calendarId: 'team', tentative: true },
  { id: 'demo', title: 'Demo day', start: '2026-03-16T15:00', end: '2026-03-16T16:00', calendarId: 'launch' },
  { id: 'retro', title: 'Retro', start: '2026-03-19T11:00', end: '2026-03-19T12:00', calendarId: 'team' },
];

const RESOLVED = resolveEvents(EVENTS, CALENDARS);

const meta = {
  title: 'Components/ScheduleAgenda',
  component: ScheduleAgenda,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    days: { control: 'number' },
    readOnly: { control: 'boolean' },
    bare: { control: 'boolean' },
  },
  args: {
    from: '2026-03-09',
    days: 14,
    events: RESOLVED,
    now: '2026-03-09T08:00',
    onDayPress: fn(),
  },
} satisfies Meta<typeof ScheduleAgenda>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** An event's details in a Popover under its row. */
export const WithDetails: Story = {
  args: {
    renderEventPanel: (r) => (
      <div style={{ padding: 'var(--padding-400)', maxInlineSize: '18rem' }}>
        <strong>{r.event.title}</strong>
        {r.event.location && <p style={{ margin: 0 }}>{r.event.location}</p>}
      </div>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /Sprint planning/ }));
    await waitFor(() => expect(within(document.body).getByRole('dialog', { name: 'Sprint planning' })).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull());
  },
};

/** Today with nothing in it keeps its row, a button that creates an event. */
export const EmptyToday: Story = {
  args: { now: '2026-03-13T08:00', onEmptyTodayPress: fn() },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Nothing planned today. Create an event' }));
    await expect(args.onEmptyTodayPress).toHaveBeenCalledWith('2026-03-13');
  },
};

/** Nothing in the stretch says so. */
export const Empty: Story = { args: { events: [] } };

/** The events a host keeps: Alt+Down moves the focused event a day, Delete removes it. */
export const KeysMoveAndDelete: Story = {
  render: function Render(args) {
    const [events, setEvents] = useState(EVENTS);
    const move = (id: string, start: Stamp, end: Stamp) =>
      setEvents((all) => all.map((e) => (e.id === id ? { ...e, start: formatStamp(start), end: formatStamp(end) } : e)));
    return (
      <ScheduleAgenda
        {...args}
        events={resolveEvents(events, CALENDARS)}
        onEventChange={move}
        onEventDelete={(id) => setEvents((all) => all.filter((e) => e.id !== id))}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const retro = canvas.getByRole('button', { name: /Retro/ });
    retro.focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    // Moved to Friday the 20th, and still focused there.
    await waitFor(() => expect(canvas.getByRole('region', { name: /March 20/ })).toContainElement(document.activeElement as HTMLElement));
    await userEvent.keyboard('{Delete}');
    await waitFor(() => expect(canvas.queryByRole('button', { name: /Retro/ })).toBeNull());
  },
};

/** Read-only: rows still open, but no key moves or deletes and an empty today is left out. */
export const ReadOnly: Story = {
  args: { readOnly: true, onEventChange: fn(), onEventDelete: fn(), onEmptyTodayPress: fn(), now: '2026-03-13T08:00' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: /Retro/ }).focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}{Delete}');
    await expect(args.onEventChange).not.toHaveBeenCalled();
    await expect(args.onEventDelete).not.toHaveBeenCalled();
    await expect(canvas.queryByRole('button', { name: /Create an event/ })).toBeNull();
  },
};

/** A phone's width: the date beside full-width cards in each event's colour. */
export const Narrow: Story = {
  decorators: [(Story) => <div style={{ maxInlineSize: '22rem' }}><Story /></div>],
};
