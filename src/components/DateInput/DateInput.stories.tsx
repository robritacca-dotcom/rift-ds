import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { DateInput } from './DateInput';

const meta = {
  title: 'Components/DateInput',
  component: DateInput,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    placeholder: { control: 'text' },
    size: {
      control: 'select',
      options: ['default', 'compact'],
    },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    error: { control: 'boolean' },
    helperText: { control: 'text' },
    min: { control: 'text' },
    max: { control: 'text' },
  },
  args: {
    onChange: fn(),
    onFocus: fn(),
    onBlur: fn(),
    size: 'default',
  },
  decorators: [
    (Story) => (
      <div style={{ width: '320px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DateInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: 'Start date',
  },
};

export const WithValue: Story = {
  args: {
    label: 'Birthday',
    value: '1990-06-15',
  },
};

export const Required: Story = {
  args: {
    label: 'Due date',
    required: true,
  },
};

export const WithHelperText: Story = {
  args: {
    label: 'Event date',
    helperText: 'Select a date within the next 30 days',
  },
};

export const WithMinMax: Story = {
  args: {
    label: 'Booking date',
    min: '2026-01-01',
    max: '2026-12-31',
    helperText: 'Must be within 2026',
  },
};

/** The calendar glyph opens the library's DatePicker, held to the bounds; picking a day sets the value and closes it. */
export const WithCalendar: Story = {
  args: {
    label: 'Booking date',
    calendar: true,
    min: '2026-01-01',
    max: '2026-12-31',
  },
  render: function Render(args) {
    const [value, setValue] = React.useState('2026-03-14');
    return <DateInput {...args} value={value} onValueChange={setValue} />;
  },
};

/** `calendarLabels` passes the calendar's own words through, here the month buttons' names in German beside a German `locale`. */
export const CalendarLabels: Story = {
  args: {
    label: 'Buchungsdatum',
    calendar: true,
    calendarLabel: 'Datum wählen',
    calendarLabels: { previousLabel: 'Vorheriger Monat', nextLabel: 'Nächster Monat' },
    locale: 'de-DE',
    defaultValue: '2026-03-14',
  },
  play: async ({ canvasElement, userEvent }) => {
    await userEvent.click(canvasElement.querySelector<HTMLElement>('.ds-date-input__calendar-button')!);
    await waitFor(() => expect(within(document.body).getByRole('button', { name: 'Nächster Monat' })).toBeInTheDocument());
    await expect(within(document.body).getByRole('button', { name: 'Vorheriger Monat' })).toBeInTheDocument();
  },
};

/** A picked day reaches an uncontrolled field as a typed one does: the field shows it, and both `onChange` and `onValueChange` fire. */
export const CalendarUncontrolled: Story = {
  args: {
    label: 'Booking date',
    calendar: true,
    defaultValue: '2026-03-14',
    onChange: fn(),
    onValueChange: fn(),
  },
  play: async ({ canvasElement, args, userEvent }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('input[type="date"]')!;
    await userEvent.click(canvasElement.querySelector<HTMLElement>('.ds-date-input__calendar-button')!);
    const day = await new Promise<HTMLElement>((resolve) => {
      const find = () => {
        const cell = Array.from(document.querySelectorAll<HTMLElement>('.ds-date-input__calendar button')).find((node) => node.textContent?.trim() === '20');
        if (cell) resolve(cell);
        else requestAnimationFrame(find);
      };
      find();
    });
    await userEvent.click(day);
    await expect(input.value).toBe('2026-03-20');
    await expect(args.onValueChange).toHaveBeenCalledWith('2026-03-20');
    await expect(args.onChange).toHaveBeenCalled();
  },
};

export const Error: Story = {
  args: {
    label: 'Start date',
    value: '2020-01-01',
    error: true,
    helperText: 'Date must be in the future',
  },
};

export const Disabled: Story = {
  args: {
    label: 'Locked date',
    value: '2026-03-15',
    disabled: true,
  },
};

// Compact
export const CompactDefault: Story = {
  args: {
    label: 'Date',
    size: 'compact',
  },
};

export const CompactWithValue: Story = {
  args: {
    label: 'Date',
    size: 'compact',
    value: '2026-06-15',
  },
};

export const CompactError: Story = {
  args: {
    label: 'Date',
    size: 'compact',
    error: true,
    helperText: 'Invalid date',
    value: '2020-01-01',
  },
};

const ERROR_MESSAGE = 'Choose a date in the next 30 days.';

/** The error message under the control, with the helper text kept beside it. Setting `errorText` marks the control invalid on its own. */
export const WithErrorText: Story = {
  args: {
    label: 'Event date',
    helperText: 'Select a date within the next 30 days',
    errorText: ERROR_MESSAGE,
  },
  play: async ({ canvas }) => {
    const control = canvas.getByLabelText('Event date');
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByText(ERROR_MESSAGE)).toBeVisible();
  },
};
