import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { formatStamp, resolveEvents, type ScheduleCalendar, type ScheduleEvent, type SchedulePerson, type Stamp } from '../../schedule';
import { PORTRAITS } from '../../stories/attachment-fixtures';
import { ScheduleTimeline } from './ScheduleTimeline';

/** A fictional team: four people, two teams, one calendar each. */
const PEOPLE: SchedulePerson[] = [
  { id: 'maya', name: 'Maya Lin', role: 'Design lead', team: 'Design', avatar: PORTRAITS.woman, workingHours: { start: '09:00', end: '17:00' } },
  { id: 'sam', name: 'Sam Ortiz', role: 'Designer', team: 'Design', workingHours: { start: '08:00', end: '16:00' } },
  { id: 'daniel', name: 'Daniel Park', role: 'Engineer', team: 'Engineering', avatar: PORTRAITS.man, workingHours: { start: '10:00', end: '18:00' } },
  { id: 'ana', name: 'Ana Ruiz', role: 'Engineer', team: 'Engineering', workingHours: { start: '09:00', end: '17:00' }, workingDays: [1, 2, 3, 4] },
];

const CALENDARS: ScheduleCalendar[] = [
  { id: 'cal-maya', label: 'Maya', color: 'violet', ownerId: 'maya' },
  { id: 'cal-sam', label: 'Sam', color: 'mint', ownerId: 'sam' },
  { id: 'cal-daniel', label: 'Daniel', color: 'cobalt', ownerId: 'daniel' },
  { id: 'cal-ana', label: 'Ana', color: 'coral', ownerId: 'ana' },
];

const EVENTS: ScheduleEvent[] = [
  { id: 'crit', title: 'Design crit', start: '2026-03-09T10:00', end: '2026-03-09T11:00', calendarId: 'cal-maya', guests: [{ personId: 'sam', response: 'yes' }] },
  { id: 'focus', title: 'Focus time', start: '2026-03-09T13:00', end: '2026-03-09T15:00', calendarId: 'cal-sam' },
  { id: 'review', title: 'Launch review', start: '2026-03-09T14:00', end: '2026-03-09T15:00', calendarId: 'cal-daniel' },
  { id: 'oncall', title: 'On call', start: '2026-03-09T11:00', end: '2026-03-09T13:00', calendarId: 'cal-ana' },
  { id: 'pairing', title: 'Pairing', start: '2026-03-09T11:30', end: '2026-03-09T12:30', calendarId: 'cal-ana', tentative: true },
  { id: 'offsite', title: 'Offsite', start: '2026-03-10', end: '2026-03-10', allDay: true, calendarId: 'cal-maya' },
];

/** The events a host keeps, changed by drags and keys. */
function useHostEvents() {
  const [events, setEvents] = useState(EVENTS);
  const change = (id: string, start: Stamp, end: Stamp) =>
    setEvents((all) =>
      all.map((e) =>
        e.id !== id
          ? e
          : e.allDay
            ? { ...e, start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10) }
            : { ...e, start: formatStamp(start), end: formatStamp(end) },
      ),
    );
  const reassign = (id: string, start: Stamp, end: Stamp, personId: string) => {
    change(id, start, end);
    setEvents((all) => all.map((e) => (e.id === id ? { ...e, calendarId: `cal-${personId}` } : e)));
  };
  const remove = (id: string) => setEvents((all) => all.filter((e) => e.id !== id));
  return { resolved: resolveEvents(events, CALENDARS), change, reassign, remove };
}

const meta = {
  title: 'Components/ScheduleTimeline',
  component: ScheduleTimeline,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    days: { control: 'number' },
    zoomHours: { control: 'number' },
    readOnly: { control: 'boolean' },
    bare: { control: 'boolean' },
  },
  args: {
    people: PEOPLE,
    calendars: CALENDARS,
    events: resolveEvents(EVENTS, CALENDARS),
    from: '2026-03-09',
    days: 3,
    zoomHours: 12,
    now: '2026-03-09T11:20',
    scrollToHour: 8,
  },
} satisfies Meta<typeof ScheduleTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** An event's details in a Popover under it; a shared event opens in the row it was pressed in. */
export const WithDetails: Story = {
  args: {
    renderEventPanel: (r) => (
      <div style={{ padding: 'var(--padding-400)', maxInlineSize: '18rem' }}>
        <strong>{r.event.title}</strong>
      </div>
    ),
  },
  play: async ({ canvasElement }) => {
    const crits = within(canvasElement).getAllByRole('button', { name: /^Design crit/ });
    await expect(crits).toHaveLength(2);
    await userEvent.click(crits[1]);
    await waitFor(() => expect(within(document.body).getByRole('dialog', { name: 'Design crit' })).toBeVisible());
    await expect(crits[1].closest('[data-row-index]')).toHaveAttribute('data-row-index', '1');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull());
  },
};

/** Alt+Right moves the focused event a step, Alt+Shift+Right lengthens it, Alt+Down hands it to the next person; Delete removes it. */
export const KeysMoveReassignAndDelete: Story = {
  render: function Render(args) {
    const host = useHostEvents();
    return (
      <ScheduleTimeline
        {...args}
        events={host.resolved}
        onEventChange={host.change}
        onEventReassign={host.reassign}
        onEventDelete={host.remove}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: /^Launch review/ }).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName(/2:15\s*–\s*3:15\s*PM/));
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName(/2:15\s*–\s*3:30\s*PM/));
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await waitFor(() => expect(document.activeElement?.closest('[data-row-index]')).toHaveAttribute('data-row-index', '3'));
    await userEvent.keyboard('{Delete}');
    await waitFor(() => expect(canvas.queryByRole('button', { name: /^Launch review/ })).toBeNull());
  },
};

/** Drawing across a person's empty time creates an event for them, snapped to the step, heard once on release. */
export const DrawToCreate: Story = {
  args: { onEventCreate: fn() },
  play: async ({ canvasElement, args }) => {
    const track = canvasElement.querySelector<HTMLElement>('[data-row-index="2"] [data-track]')!;
    const field = canvasElement.querySelector<HTMLElement>('.ds-schedule-timeline__field')!;
    const r = field.getBoundingClientRect();
    const t = track.getBoundingClientRect();
    // Hours from the axis's start (Monday 00:00) to screen pixels.
    const at = (h: number) => ({ clientX: r.left + (h / 72) * r.width, clientY: t.top + t.height / 2, pointerId: 1, button: 0, pointerType: 'mouse' });
    fireEvent.pointerDown(track, at(16));
    fireEvent.pointerMove(track, at(16.5));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await expect(args.onEventCreate).not.toHaveBeenCalled();
    fireEvent.pointerUp(track, at(17));
    await waitFor(() => expect(args.onEventCreate).toHaveBeenCalledTimes(1));
    const [start, end, personId] = (args.onEventCreate as unknown as { mock: { calls: [number, number, string][] } }).mock.calls[0];
    await expect(personId).toBe('daniel');
    await expect(formatStamp(start)).toBe('2026-03-09T16:00');
    await expect(formatStamp(end)).toBe('2026-03-09T17:00');
  },
};

/** Find a time: choose people, and each stretch they are all working and free is a band to press. */
export const FindATime: Story = {
  args: { defaultChosenIds: ['maya', 'daniel'], onFreePress: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // Monday: Maya works 9 to 5 and Daniel 10 to 6; the crit and the review leave 11 to 2 and 3 to 5.
    const bands = await canvas.findAllByRole('button', { name: /^Book / });
    await userEvent.click(bands[0]);
    const [start, end, ids] = (args.onFreePress as unknown as { mock: { calls: [number, number, string[]][] } }).mock.calls[0];
    await expect([formatStamp(start), formatStamp(end), ids]).toEqual(['2026-03-09T11:00', '2026-03-09T14:00', ['maya', 'daniel']]);
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Find a time with Daniel Park' }));
    await waitFor(() => expect(canvas.getByText('Choose two or more people')).toBeVisible());
  },
};

/** Read-only: events still open, but nothing drags, no key moves and no press creates. */
export const ReadOnly: Story = {
  args: { readOnly: true, onEventChange: fn(), onEventDelete: fn(), onEventCreate: fn() },
  play: async ({ canvasElement, args }) => {
    within(canvasElement).getByRole('button', { name: /^Launch review/ }).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}{Delete}');
    await expect(args.onEventChange).not.toHaveBeenCalled();
    await expect(args.onEventDelete).not.toHaveBeenCalled();
    await expect(canvasElement.querySelector('[data-grip]')).toBeNull();
  },
};

/** One day cut to its working hours: the whole axis fits the track, so a page can stack a day after a day. */
export const OneDayOfHours: Story = {
  args: { days: 1, startHour: 8, endHour: 18, readOnly: true },
  play: async ({ canvasElement }) => {
    const scroller = canvasElement.querySelector('.ds-schedule-timeline__scroller')!;
    await expect(scroller.scrollWidth - scroller.clientWidth).toBeLessThanOrEqual(1);
    // Design crit, 10 to 11 AM, sits two of the ten hours along and is one of them long.
    const slot = within(canvasElement).getAllByRole('button', { name: /^Design crit/ })[0].closest<HTMLElement>('[data-drag-root]')!;
    await expect(slot.style.insetInlineStart).toBe('20%');
    await expect(slot.style.inlineSize).toBe('10%');
  },
};

/** A phone's width: the name column folds to the avatar, and each name rides its own track. */
export const Narrow: Story = {
  args: { onFreePress: fn() },
  decorators: [(Story) => <div style={{ maxInlineSize: '22rem' }}><Story /></div>],
};
