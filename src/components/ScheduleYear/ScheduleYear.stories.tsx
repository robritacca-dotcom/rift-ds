import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ScheduleYear } from './ScheduleYear';

/** A fictional team's busy days through the year. */
const BUSY = new Set([
  '2026-01-07', '2026-01-21', '2026-02-03', '2026-02-18', '2026-03-03', '2026-03-10', '2026-03-12',
  '2026-04-14', '2026-05-05', '2026-05-26', '2026-06-09', '2026-07-01', '2026-08-18', '2026-09-08',
  '2026-10-13', '2026-10-27', '2026-11-10', '2026-12-01', '2026-12-08', '2026-12-15',
]);

const meta = {
  title: 'Components/ScheduleYear',
  component: ScheduleYear,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    year: { control: 'number' },
    bare: { control: 'boolean' },
  },
  args: {
    year: 2026,
    today: '2026-03-11',
    value: '2026-03-11',
    isDateMarked: (date: string) => BUSY.has(date),
    onDateSelect: fn(),
    onMonthPress: fn(),
  },
} satisfies Meta<typeof ScheduleYear>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** No frame, for a schedule that draws its own surface around the view. */
export const Bare: Story = { args: { bare: true } };

/** The year a host drives: a day pressed becomes the chosen day. */
export const ChoosesADay: Story = {
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <ScheduleYear
        {...args}
        value={value}
        onDateSelect={(date) => {
          args.onDateSelect?.(date);
          setValue(date);
        }}
      />
    );
  },
  play: async ({ canvasElement, args }) => {
    canvasElement.querySelector<HTMLButtonElement>('[data-date="2026-07-01"]')?.click();
    await waitFor(() => expect(args.onDateSelect).toHaveBeenCalledWith('2026-07-01'));
    canvasElement.querySelector<HTMLButtonElement>('.ds-date-picker__month-button')?.click();
    await waitFor(() => expect(args.onMonthPress).toHaveBeenCalledWith('2026-01'));
  },
};

/** The arrows carry on across a month's edge into the next month's grid, and Page Down moves a month. */
export const KeysCrossMonths: Story = {
  play: async ({ canvasElement }) => {
    const day = (date: string) => canvasElement.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)!;
    day('2026-01-31').focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(document.activeElement).toBe(day('2026-02-01')));
    await userEvent.keyboard('{PageDown}');
    await waitFor(() => expect(document.activeElement).toBe(day('2026-03-01')));
    await expect(day('2026-03-10').getAttribute('aria-label')).toMatch(/has events$/);
  },
};
