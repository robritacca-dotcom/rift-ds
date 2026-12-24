import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { formatStamp, resolveEvents, type ScheduleCalendar, type ScheduleEvent, type Stamp } from '../../schedule';
import { ScheduleTimeGrid } from './ScheduleTimeGrid';
import type { ScheduleEventKind } from '../../schedule/model';

/** A fictional team's calendars and a week of their events. */
const CALENDARS: ScheduleCalendar[] = [
  { id: 'team', label: 'Team', color: 'cobalt' },
  { id: 'launch', label: 'Launch', color: 'coral' },
  { id: 'people', label: 'People', color: 'mint' },
];

const EVENTS: ScheduleEvent[] = [
  { id: 'standup-mon', title: 'Stand-up', start: '2026-03-09T09:30', end: '2026-03-09T09:45', calendarId: 'team' },
  { id: 'planning', title: 'Sprint planning', start: '2026-03-09T10:00', end: '2026-03-09T11:30', calendarId: 'team', location: 'Room 4' },
  { id: 'pairing', title: 'Pairing', start: '2026-03-09T10:30', end: '2026-03-09T12:00', calendarId: 'people' },
  { id: 'offsite', title: 'Design offsite', start: '2026-03-10', end: '2026-03-11', allDay: true, calendarId: 'people' },
  { id: 'review', title: 'Launch review', start: '2026-03-10T14:00', end: '2026-03-10T15:00', calendarId: 'launch' },
  { id: 'hold', title: 'Hold: usability test', start: '2026-03-12T15:00', end: '2026-03-12T16:30', calendarId: 'team', tentative: true },
  { id: 'release', title: 'Release window', start: '2026-03-12T22:00', end: '2026-03-13T01:00', calendarId: 'launch' },
  { id: 'demo', title: 'Demo day', start: '2026-03-13T15:00', end: '2026-03-13T16:00', calendarId: 'launch' },
];

/** The events a host keeps, changed by drags and keys. */
function useHostEvents() {
  const [events, setEvents] = useState(EVENTS);
  const change = (id: string, start: Stamp, end: Stamp, becomes?: ScheduleEventKind) =>
    setEvents((all) =>
      all.map((e) => {
        if (e.id !== id) return e;
        const allDay = becomes ? becomes === 'allday' : Boolean(e.allDay);
        // An all-day event keeps whole days, its last day inclusive; a timed one its minutes.
        return allDay
          ? { ...e, allDay: true, start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10) }
          : { ...e, allDay: false, start: formatStamp(start), end: formatStamp(end) };
      }),
    );
  const create = (start: Stamp, end: Stamp) =>
    setEvents((all) => [...all, { id: `new-${all.length}`, title: 'New event', start: formatStamp(start), end: formatStamp(end), calendarId: 'team' }]);
  const remove = (id: string) => setEvents((all) => all.filter((e) => e.id !== id));
  return { resolved: resolveEvents(events, CALENDARS), change, create, remove };
}

const meta = {
  title: 'Components/ScheduleTimeGrid',
  component: ScheduleTimeGrid,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    days: { control: 'number' },
    step: { control: 'number' },
    readOnly: { control: 'boolean' },
    bare: { control: 'boolean' },
  },
  args: {
    from: '2026-03-08',
    days: 7,
    events: resolveEvents(EVENTS, CALENDARS),
    now: '2026-03-10T11:20',
    zoneLabel: 'ET',
    onDayPress: fn(),
  },
} satisfies Meta<typeof ScheduleTimeGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** One day, as a day view. */
export const OneDay: Story = { args: { from: '2026-03-09', days: 1 } };

/** An event's details in a Popover beside it. */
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
    await userEvent.click(within(canvasElement).getByRole('button', { name: /^Launch review/ }));
    await waitFor(() => expect(within(document.body).getByRole('dialog', { name: 'Launch review' })).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull());
  },
};

/** Alt+Down moves the focused event a step, Alt+Shift+Down lengthens it, Alt+Right moves it a day; Delete removes it. */
export const KeysMoveResizeAndDelete: Story = {
  render: function Render(args) {
    const host = useHostEvents();
    return <ScheduleTimeGrid {...args} events={host.resolved} onEventChange={host.change} onEventDelete={host.remove} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: /^Launch review/ }).focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName(/2:15\s*–\s*3:15\s*PM/));
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}');
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName(/2:15\s*–\s*3:30\s*PM/));
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName(/^Launch review, Wednesday, March 11/));
    await userEvent.keyboard('{Delete}');
    await waitFor(() => expect(canvas.queryByRole('button', { name: /^Launch review/ })).toBeNull());
  },
};

/** Drawing on empty time creates an event from the press to the release, snapped to the step, heard once on release. */
export const DrawToCreate: Story = {
  args: { onEventCreate: fn() },
  play: async ({ canvasElement, args }) => {
    const column = canvasElement.querySelector<HTMLElement>('[data-day-index="3"]')!;
    const r = column.getBoundingClientRect();
    const hour = r.height / 24;
    // Wednesday, 9:00 to 10:30.
    const at = (h: number) => ({ clientX: r.left + r.width / 3, clientY: r.top + h * hour, pointerId: 1, button: 0, pointerType: 'mouse' });
    fireEvent.pointerDown(column, at(9));
    fireEvent.pointerMove(column, at(9.5));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await expect(args.onEventCreate).not.toHaveBeenCalled();
    fireEvent.pointerUp(column, at(10.5));
    await waitFor(() => expect(args.onEventCreate).toHaveBeenCalledTimes(1));
    const [start, end] = (args.onEventCreate as unknown as { mock: { calls: [number, number][] } }).mock.calls[0];
    await expect(formatStamp(start)).toBe('2026-03-11T09:00');
    await expect(formatStamp(end)).toBe('2026-03-11T10:30');
  },
};

/** Read-only: events still open, but nothing drags, no key moves and no press creates. */
export const ReadOnly: Story = {
  args: { readOnly: true, onEventChange: fn(), onEventDelete: fn(), onEventCreate: fn() },
  play: async ({ canvasElement, args }) => {
    within(canvasElement).getByRole('button', { name: /^Launch review/ }).focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}{Delete}');
    await expect(args.onEventChange).not.toHaveBeenCalled();
    await expect(args.onEventDelete).not.toHaveBeenCalled();
    await expect(canvasElement.querySelector('[data-grip]')).toBeNull();
  },
};

/** A phone's width: one-letter weekdays, compact day chips, and events their colour alone when a column is too narrow for a word. */
export const Narrow: Story = {
  decorators: [(Story) => <div style={{ maxInlineSize: '22rem' }}><Story /></div>],
};

/** A schedule of whole days: no hours, the days at full height. A timed event leads with its time, and Alt with an arrow moves it a day, its time kept. */
export const WithoutHours: Story = {
  args: { hours: false, onEventChange: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector('[data-day-index]')).toBeNull();
    const review = canvas.getByRole('button', { name: /^Launch review/ });
    await expect(review).toHaveTextContent(/^2 PM Launch review/);
    await expect(canvas.getByRole('button', { name: /^Design offsite/ })).toBeVisible();
    review.focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await waitFor(() => expect(args.onEventChange).toHaveBeenCalledTimes(1));
    const [, start, end] = (args.onEventChange as unknown as { mock: { calls: [string, number, number][] } }).mock.calls[0];
    await expect(formatStamp(start)).toBe('2026-03-11T14:00');
    await expect(formatStamp(end)).toBe('2026-03-11T15:00');
  },
};
