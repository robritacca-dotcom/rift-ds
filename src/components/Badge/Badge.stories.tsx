import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { Badge } from './Badge';
import { Icon } from '../Icon/Icon';
import { Table } from '../Table/Table';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    variant: {
      control: 'select',
      options: ['info', 'positive', 'warning', 'error', 'neutral'],
    },
  },
  args: {
    label: 'Badge',
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

// Variants
export const Info: Story = {
  args: {
    variant: 'info',
    label: 'Info',
  },
};

export const Positive: Story = {
  args: {
    variant: 'positive',
    label: 'Success',
  },
};

export const Warning: Story = {
  args: {
    variant: 'warning',
    label: 'Warning',
  },
};

export const Error: Story = {
  args: {
    variant: 'error',
    label: 'Error',
  },
};

/** A mark before the label. It is decorative, so the label alone is announced. */
export const WithIcon: Story = {
  args: {
    variant: 'neutral',
    label: 'Website',
    icon: <Icon name="language" size="500" />,
  },
};

export const Neutral: Story = {
  args: {
    variant: 'neutral',
    label: 'Neutral',
  },
};

// All variants together
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
      <Badge variant="info" label="Info" />
      <Badge variant="positive" label="Success" />
      <Badge variant="warning" label="Warning" />
      <Badge variant="error" label="Error" />
      <Badge variant="neutral" label="Neutral" />
    </div>
  ),
};

/**
 * A neutral badge on the rows that share its fill. A striped table paints
 * every second row in the grey the badge is filled with, and a hovered row
 * takes it too, so the badge draws a hairline to keep its shape there.
 */
export const NeutralOnTableRows: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <Table
      striped
      aria-label="Tasks"
      columns={[
        { key: 'task', header: 'Task', rowHeader: true },
        { key: 'state', header: 'State' },
      ]}
      rows={[
        { id: 'a', cells: { task: 'Draft the brief', state: <Badge variant="neutral" label="Draft" /> } },
        { id: 'b', cells: { task: 'Review the copy', state: <Badge variant="neutral" label="Queued" /> } },
        { id: 'c', cells: { task: 'Book the venue', state: <Badge variant="neutral" label="Paused" /> } },
        { id: 'd', selected: true, cells: { task: 'Send the invites', state: <Badge variant="neutral" label="Archived" /> } },
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const badge = within(canvasElement).getByText('Queued').closest('.ds-badge') as HTMLElement;
    const row = badge.closest('tr') as HTMLElement;
    const edge = getComputedStyle(badge).borderTopColor;
    // The striped row is the badge's own fill, so the edge has to differ from it.
    await expect(edge).not.toBe('rgba(0, 0, 0, 0)');
    await expect(edge).not.toBe(getComputedStyle(row.querySelector('td') as HTMLElement).backgroundColor);
  },
};
