import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { resolveEvents, type ScheduleCalendar, type ScheduleEvent, type SchedulePerson } from '../../schedule';
import { PORTRAITS } from '../../stories/attachment-fixtures';
import { Button } from '../Button/Button';
import { ScheduleEventPanel } from './ScheduleEventPanel';

/** A fictional team and one of its meetings. */
const PEOPLE: SchedulePerson[] = [
  { id: 'maya', name: 'Maya Lin', avatar: PORTRAITS.woman },
  { id: 'sam', name: 'Sam Ortiz' },
  { id: 'daniel', name: 'Daniel Park', avatar: PORTRAITS.man },
];
const CALENDARS: ScheduleCalendar[] = [{ id: 'design', label: 'Design team', color: 'violet' }];
const CRIT: ScheduleEvent = {
  id: 'crit',
  title: 'Design crit',
  start: '2026-03-09T10:00',
  end: '2026-03-09T11:00',
  calendarId: 'design',
  location: 'Room 4, second floor',
  description: 'Bring the onboarding flows; we will pick one to take forward.',
  guests: [
    { personId: 'maya', response: 'yes', organizer: true },
    { personId: 'sam', response: 'awaiting' },
    { personId: 'daniel', response: 'maybe' },
  ],
};
const [EVENT] = resolveEvents([CRIT], CALENDARS);

const meta = {
  title: 'Components/ScheduleEventPanel',
  component: ScheduleEventPanel,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: {
    event: EVENT,
    people: PEOPLE,
    calendars: CALENDARS,
    viewerId: 'sam',
    onEdit: fn(),
    onDuplicate: fn(),
    onColorChange: fn(),
    onDelete: fn(),
    onClose: fn(),
    onRespond: fn(),
  },
} satisfies Meta<typeof ScheduleEventPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every action, and the viewer's reply, since Sam is a guest awaiting one. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'Design crit' })).toBeVisible();
    await expect(canvas.getByText('1 going, 1 maybe, 1 awaiting reply')).toBeVisible();
    await userEvent.click(canvas.getByRole('tab', { name: /Yes/ }));
    await expect(args.onRespond).toHaveBeenCalledWith('yes');
    await userEvent.click(canvas.getByRole('button', { name: 'Delete event' }));
    await expect(args.onDelete).toHaveBeenCalled();
  },
};

/** No handlers: a card to read, with no bar and no reply. */
export const ReadOnly: Story = {
  args: {
    onEdit: undefined,
    onDuplicate: undefined,
    onColorChange: undefined,
    onDelete: undefined,
    onClose: undefined,
    onRespond: undefined,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvas.queryByRole('tablist')).toBeNull();
  },
};

/** Where the event leads, under the details: a way to the record behind it. */
export const WithFooter: Story = {
  args: {
    ...ReadOnly.args,
    footer: <Button variant="secondary" tone="neutral" size="compact" label="See the project" />,
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'See the project' })).toBeVisible();
  },
};

/** The organizer reads their own event: no reply to give. */
export const AsOrganizer: Story = { args: { viewerId: 'maya' } };

/** An all-day event with nothing but a title. */
export const AllDay: Story = {
  args: {
    event: resolveEvents([{ id: 'offsite', title: 'Team offsite', start: '2026-03-10', end: '2026-03-11', allDay: true, calendarId: 'design' }], CALENDARS)[0],
  },
};
