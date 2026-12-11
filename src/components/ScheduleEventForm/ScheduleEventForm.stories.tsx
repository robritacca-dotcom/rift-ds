import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { ScheduleCalendar } from '../../schedule';
import { ScheduleEventForm } from './ScheduleEventForm';

const CALENDARS: ScheduleCalendar[] = [
  { id: 'maya', label: 'Maya Lin', color: 'violet' },
  { id: 'design', label: 'Design team', color: 'mint' },
];

const meta = {
  title: 'Components/ScheduleEventForm',
  component: ScheduleEventForm,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: {
    calendars: CALENDARS,
    defaultValue: {
      title: 'Design crit',
      start: '2026-03-09T10:00',
      end: '2026-03-09T11:00',
      calendarId: 'design',
      location: 'Room 4',
    },
    onSave: fn(),
    onCancel: fn(),
    autoFocus: false,
  },
} satisfies Meta<typeof ScheduleEventForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Editing an event: every field, its values filled in. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByRole('textbox', { name: 'Title' });
    await userEvent.clear(title);
    await userEvent.type(title, 'Design review');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Design review', start: '2026-03-09T10:00', end: '2026-03-09T11:00', calendarId: 'design' }),
    );
  },
};

/** A draft drawn on the grid: a title and the time, and More options for the rest. */
export const Quick: Story = {
  args: {
    quick: true,
    defaultValue: { title: '', start: '2026-03-09T14:00', end: '2026-03-09T15:00', calendarId: 'maya' },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('textbox', { name: 'Location' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'More options' }));
    await expect(canvas.getByRole('textbox', { name: 'Location' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onSave).toHaveBeenCalledWith(expect.objectContaining({ title: '(No title)', calendarId: 'maya' }));
  },
};

/** An all-day event whose last day comes before its first: the error, and Save waits. */
export const EndsBeforeItStarts: Story = {
  args: {
    defaultValue: { title: 'Offsite', start: '2026-03-12', end: '2026-03-10', allDay: true, calendarId: 'design' },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Ends before it starts')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};
