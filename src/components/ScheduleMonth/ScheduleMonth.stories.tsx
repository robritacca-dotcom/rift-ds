import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { formatStamp, resolveEvents, type ScheduleCalendar, type ScheduleEvent, type Stamp } from '../../schedule';
import { ScheduleMonth } from './ScheduleMonth';

/** A fictional team's calendars and a month of their events. */
const CALENDARS: ScheduleCalendar[] = [
  { id: 'team', label: 'Team', color: 'cobalt' },
  { id: 'launch', label: 'Launch', color: 'coral' },
  { id: 'people', label: 'People', color: 'mint' },
];

const EVENTS: ScheduleEvent[] = [
  { id: 'standup', title: 'Stand-up', start: '2026-03-09T09:30', end: '2026-03-09T09:45', calendarId: 'team' },
  { id: 'planning', title: 'Sprint planning', start: '2026-03-09T10:00', end: '2026-03-09T11:30', calendarId: 'team', location: 'Room 4' },
  { id: 'interviews', title: 'Interviews', start: '2026-03-09T13:00', end: '2026-03-09T15:00', calendarId: 'people' },
  { id: 'sync', title: 'Partner sync', start: '2026-03-09T16:00', end: '2026-03-09T16:30', calendarId: 'launch' },
  { id: 'offsite', title: 'Design offsite', start: '2026-03-10', end: '2026-03-12', allDay: true, calendarId: 'people' },
  { id: 'review', title: 'Launch review', start: '2026-03-10T14:00', end: '2026-03-10T15:00', calendarId: 'launch' },
  { id: 'hold', title: 'Hold: usability test', start: '2026-03-12T15:00', end: '2026-03-12T16:30', calendarId: 'team', tentative: true },
  { id: 'freeze', title: 'Code freeze', start: '2026-03-13', end: '2026-03-17', allDay: true, calendarId: 'launch' },
  { id: 'demo', title: 'Demo day', start: '2026-03-16T15:00', end: '2026-03-16T16:00', calendarId: 'launch' },
  { id: 'retro', title: 'Retro', start: '2026-03-19T11:00', end: '2026-03-19T12:00', calendarId: 'team' },
  { id: 'lunch', title: 'Team lunch', start: '2026-03-26T12:00', end: '2026-03-26T13:00', calendarId: 'people' },
];

/** The events a host keeps, changed by drags and keys. */
function useHostEvents() {
  const [events, setEvents] = useState(EVENTS);
  const move = (id: string, start: Stamp, end: Stamp) =>
    setEvents((all) => all.map((e) => (e.id === id ? { ...e, start: formatStamp(start), end: formatStamp(end) } : e)));
  const create = (start: Stamp, end: Stamp) =>
    setEvents((all) => [
      ...all,
      { id: `new-${all.length}`, title: 'New event', start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10), allDay: true, calendarId: 'team' },
    ]);
  const remove = (id: string) => setEvents((all) => all.filter((e) => e.id !== id));
  return { resolved: resolveEvents(events, CALENDARS), move, create, remove };
}

const meta = {
  title: 'Components/ScheduleMonth',
  component: ScheduleMonth,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    maxLanes: { control: 'number' },
    readOnly: { control: 'boolean' },
    bare: { control: 'boolean' },
    fit: { control: 'boolean' },
  },
  args: {
    month: '2026-03',
    events: resolveEvents(EVENTS, CALENDARS),
    now: '2026-03-11T08:00',
    onDayPress: fn(),
  },
} satisfies Meta<typeof ScheduleMonth>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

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

/** A day with more than three lanes shows "+N more", which opens the day. */
export const MoreOpensTheDay: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /^1 more on/ }));
    await expect(args.onDayPress).toHaveBeenCalledWith('2026-03-09');
  },
};

/** Alt+Right moves the focused event a day, Alt+Down a week; Delete removes it. */
export const KeysMoveAndDelete: Story = {
  render: function Render(args) {
    const host = useHostEvents();
    return <ScheduleMonth {...args} events={host.resolved} onEventChange={host.move} onEventDelete={host.remove} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: /^Retro/ }).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName(/^Retro, Friday, March 20/));
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName(/^Retro, Friday, March 27/));
    await userEvent.keyboard('{Delete}');
    await waitFor(() => expect(canvas.queryByRole('button', { name: /^Retro/ })).toBeNull());
  },
};

/** A locked event stays put while the rest move: it opens, and no drag or key changes it. */
export const LockedEvent: Story = {
  args: { onEventChange: fn(), onEventDelete: fn() },
  render: (args) => <ScheduleMonth {...args} events={args.events.map((r) => (r.event.title === 'Retro' ? { ...r, event: { ...r.event, locked: true } } : r))} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const locked = canvas.getByRole('button', { name: /^Retro/ });
    await expect(locked).not.toHaveAttribute('aria-keyshortcuts');
    locked.focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}{Delete}');
    await expect(args.onEventChange).not.toHaveBeenCalled();
    await expect(args.onEventDelete).not.toHaveBeenCalled();
    canvas.getByRole('button', { name: /^Launch review/ }).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await expect(args.onEventChange).toHaveBeenCalledTimes(1);
    /* A drag released with no click after it (the drop moved the element) leaves the next press alone: a locked event still opens. */
    const review = canvas.getByRole('button', { name: /^Launch review/ });
    const box = review.getBoundingClientRect();
    const at = (x: number) => ({ clientX: x, clientY: box.top + box.height / 2, pointerId: 1, button: 0, pointerType: 'mouse' });
    fireEvent.pointerDown(review, at(box.left + 10));
    fireEvent.pointerMove(review, at(box.left + 60));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    fireEvent.pointerMove(review, at(box.right + box.width));
    fireEvent.pointerUp(review, at(box.right + box.width));
    await expect(locked).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(locked);
    await expect(locked).toHaveAttribute('aria-expanded', 'true');
  },
};

/** Dragging across empty days creates an all-day event over them; the host hears it once, on release. */
export const DragToCreate: Story = {
  args: { onEventCreate: fn() },
  play: async ({ canvasElement, args }) => {
    const cells = canvasElement.querySelectorAll<HTMLElement>('[data-day-index]');
    // Mar 23 and Mar 25 (the fifth week's Monday and Wednesday in a Sunday-first month).
    const from = cells[29].getBoundingClientRect();
    const to = cells[31].getBoundingClientRect();
    const at = (r: DOMRect) => ({ clientX: r.left + r.width / 2, clientY: r.bottom - 6, pointerId: 1, button: 0, pointerType: 'mouse' });
    fireEvent.pointerDown(cells[29], at(from));
    fireEvent.pointerMove(cells[30], at(to));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    fireEvent.pointerMove(cells[31], at(to));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await expect(args.onEventCreate).not.toHaveBeenCalled();
    fireEvent.pointerUp(cells[31], at(to));
    await waitFor(() => expect(args.onEventCreate).toHaveBeenCalledTimes(1));
  },
};

/** Read-only: events and days still open, but nothing drags, no key moves and no press creates. */
export const ReadOnly: Story = {
  args: { readOnly: true, onEventChange: fn(), onEventDelete: fn(), onEventCreate: fn() },
  play: async ({ canvasElement, args }) => {
    within(canvasElement).getByRole('button', { name: /^Retro/ }).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}{Delete}');
    await expect(args.onEventChange).not.toHaveBeenCalled();
    await expect(args.onEventDelete).not.toHaveBeenCalled();
  },
};

/** Filling a fixed height: the weeks share it and a day shows as many lanes as fit. */
export const Fit: Story = {
  args: { fit: true },
  decorators: [(Story) => <div style={{ blockSize: '48rem' }}><Story /></div>],
};

/** A phone's width: one-letter weekdays, "+2", and every event a coloured chip. */
export const Narrow: Story = {
  decorators: [(Story) => <div style={{ maxInlineSize: '22rem' }}><Story /></div>],
};

/** A bar runs across every day it covers, inside a Popover trigger too, and carries on into the next week. */
export const BarsSpanTheirDays: Story = {
  args: { renderEventPanel: (r) => <div style={{ padding: 'var(--padding-400)' }}>{r.event.title}</div> },
  play: async ({ canvasElement }) => {
    const cell = canvasElement.querySelector<HTMLElement>('[data-day-index="10"]')!.getBoundingClientRect().width;
    const offsite = canvasElement.querySelector<HTMLElement>('[data-event-id="offsite"]')!.getBoundingClientRect().width;
    // Three days, Tuesday to Thursday, less the slot's inset.
    await expect(offsite).toBeGreaterThan(cell * 2.5);
    await expect(canvasElement.querySelectorAll('[data-event-id="freeze"]')).toHaveLength(2);
  },
};
