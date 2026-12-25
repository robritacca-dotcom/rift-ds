import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Combobox } from './Combobox';
import { Avatar } from '../Avatar/Avatar';

const countries = [
  { label: 'Australia', value: 'au' },
  { label: 'Brazil', value: 'br' },
  { label: 'Canada', value: 'ca' },
  { label: 'Denmark', value: 'dk' },
  { label: 'France', value: 'fr' },
  { label: 'Germany', value: 'de' },
  { label: 'Ireland', value: 'ie' },
  { label: 'Japan', value: 'jp' },
  { label: 'Netherlands', value: 'nl' },
  { label: 'New Zealand', value: 'nz' },
  { label: 'Norway', value: 'no' },
  { label: 'Portugal', value: 'pt' },
  { label: 'Spain', value: 'es' },
  { label: 'Sweden', value: 'se' },
  { label: 'United Kingdom', value: 'gb' },
  { label: 'United States', value: 'us' },
];

const meta = {
  title: 'Components/Combobox',
  component: Combobox,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'radio',
      options: ['default', 'compact'],
    },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    error: { control: 'boolean' },
    loading: { control: 'boolean' },
    clearable: { control: 'boolean' },
  },
  args: {
    label: 'Country',
    placeholder: 'Search countries…',
    options: countries,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '360px', minHeight: '340px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Local state wrappers so the stories are actually interactive. */
const SingleTemplate: Story['render'] = (args) => {
  const [value, setValue] = useState<string | string[]>('');
  return <Combobox {...args} value={value} onValueChange={setValue} />;
};

const MultiTemplate: Story['render'] = (args) => {
  const [value, setValue] = useState<string | string[]>([]);
  return <Combobox {...args} value={value} onValueChange={setValue} />;
};

export const Default: Story = {
  render: SingleTemplate,
};

export const WithHelperText: Story = {
  args: {
    helperText: 'Start typing to narrow the list.',
  },
  render: SingleTemplate,
};

export const Clearable: Story = {
  args: {
    clearable: true,
  },
  render: SingleTemplate,
};

export const Multiple: Story = {
  args: {
    label: 'Countries',
    multiple: true,
    clearable: true,
    helperText: 'Select as many as you need — Backspace removes the last one.',
  },
  render: MultiTemplate,
};

export const Preselected: Story = {
  args: {
    label: 'Countries',
    multiple: true,
    clearable: true,
  },
  render: (args) => {
    const [value, setValue] = useState<string | string[]>(['ca', 'jp', 'pt']);
    return <Combobox {...args} value={value} onValueChange={setValue} />;
  },
};

/**
 * No `value` and no state wrapper: the combobox keeps its own selection,
 * starting from `defaultValue`, and removes chips on its own.
 */
export const Uncontrolled: Story = {
  args: {
    label: 'Countries',
    multiple: true,
    clearable: true,
    defaultValue: ['ca', 'jp'],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Japan' }));
    await expect(canvas.queryByRole('button', { name: 'Remove Japan' })).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Remove Canada' })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Clear selection' }));
    await expect(canvas.queryByRole('button', { name: 'Remove Canada' })).not.toBeInTheDocument();
  },
};

export const Grouped: Story = {
  args: {
    label: 'Region',
    placeholder: 'Search regions…',
    groups: [
      {
        label: 'Europe',
        options: [
          { label: 'France', value: 'fr' },
          { label: 'Germany', value: 'de' },
          { label: 'Portugal', value: 'pt' },
          { label: 'Spain', value: 'es' },
        ],
      },
      {
        label: 'Americas',
        options: [
          { label: 'Brazil', value: 'br' },
          { label: 'Canada', value: 'ca' },
          { label: 'United States', value: 'us' },
        ],
      },
      {
        label: 'Asia Pacific',
        options: [
          { label: 'Australia', value: 'au' },
          { label: 'Japan', value: 'jp' },
          { label: 'New Zealand', value: 'nz' },
        ],
      },
    ],
  },
  render: SingleTemplate,
};

export const WithDescriptions: Story = {
  args: {
    label: 'Assign to',
    placeholder: 'Search teammates…',
    options: [
      { label: 'Ada Lovelace', value: 'ada', description: 'Engineering' },
      { label: 'Grace Hopper', value: 'grace', description: 'Engineering' },
      { label: 'Katherine Johnson', value: 'katherine', description: 'Research' },
      { label: 'Mary Jackson', value: 'mary', description: 'Research' },
      { label: 'Radia Perlman', value: 'radia', description: 'Networking' },
    ],
  },
  render: SingleTemplate,
};

export const WithDisabledOptions: Story = {
  args: {
    options: [
      { label: 'Australia', value: 'au' },
      { label: 'Brazil', value: 'br', disabled: true },
      { label: 'Canada', value: 'ca' },
      { label: 'Denmark', value: 'dk', disabled: true },
      { label: 'France', value: 'fr' },
    ],
    helperText: 'Some destinations are temporarily unavailable.',
  },
  render: SingleTemplate,
};

export const Loading: Story = {
  args: {
    loading: true,
    options: [],
    helperText: 'Fetching options…',
  },
  render: SingleTemplate,
};

export const Compact: Story = {
  args: {
    size: 'compact',
  },
  render: SingleTemplate,
};

export const ErrorState: Story = {
  args: {
    error: true,
    required: true,
    helperText: 'Please choose a country.',
  },
  render: SingleTemplate,
};

export const Disabled: Story = {
  args: {
    disabled: true,
    helperText: 'Country is locked for this account.',
  },
  render: SingleTemplate,
};

const ERROR_MESSAGE = 'Choose a country to continue.';

/** The error message under the control, with the helper text kept beside it. Setting `errorText` marks the control invalid on its own. */
export const WithErrorText: Story = {
  args: {
    helperText: 'Start typing to narrow the list.',
    errorText: ERROR_MESSAGE,
  },
  render: SingleTemplate,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox')).toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByText(ERROR_MESSAGE)).toBeVisible();
  },
};

/**
 * A rich row: a leading mark (an icon name or any element, here an Avatar),
 * the description as the second line, and a value at the row's end.
 * Filtering still matches on the label alone.
 */
export const RichOptions: Story = {
  args: {
    label: 'Assign to',
    placeholder: 'Search teammates…',
    options: [
      { label: 'Ada Lovelace', value: 'ada', description: 'Engineering', icon: <Avatar name="Ada Lovelace" size="sm" />, trailing: '3 open' },
      { label: 'Grace Hopper', value: 'grace', description: 'Engineering', icon: <Avatar name="Grace Hopper" size="sm" />, trailing: '1 open' },
      { label: 'Katherine Johnson', value: 'katherine', description: 'Research', icon: <Avatar name="Katherine Johnson" size="sm" />, trailing: '5 open' },
      { label: 'Shared queue', value: 'queue', description: 'Anyone on the team', icon: 'inbox', trailing: '12 open' },
    ],
  },
  render: SingleTemplate,
};

/**
 * The list is only where people start: text that matches no option is offered
 * as a last row, and choosing it, pressing Enter or leaving the field takes it.
 * Typed as an option reads, in any case, it is that option.
 */
export const CustomValue: Story = {
  args: {
    label: 'Category',
    placeholder: 'Pick one or type your own',
    allowCustomValue: true,
    clearable: true,
    options: [
      { label: 'Electronics', value: 'electronics' },
      { label: 'Furniture', value: 'furniture' },
      { label: 'Grocery', value: 'grocery' },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('combobox');
    await userEvent.click(field);
    await userEvent.type(field, 'Spacecraft');
    await userEvent.click(canvas.getByRole('option', { name: 'Use "Spacecraft"' }));
    await expect(field).toHaveValue('Spacecraft');
    await userEvent.clear(field);
    await userEvent.type(field, 'furniture{Enter}');
    await expect(field).toHaveValue('Furniture');
    await userEvent.clear(field);
    await userEvent.type(field, 'Garden');
    await userEvent.tab();
    await expect(field).toHaveValue('Garden');
  },
};
