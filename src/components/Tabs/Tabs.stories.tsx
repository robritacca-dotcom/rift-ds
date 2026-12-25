import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import { Tabs } from './Tabs';

const meta = {
  title: 'Components/Tabs',
  component: Tabs,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    defaultValue: { control: 'text' },
    size: {
      control: 'select',
      options: ['default', 'compact'],
    },
    fullWidth: { control: 'boolean' },
  },
  args: {
    onValueChange: fn(),
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    tabs: [
      { label: 'Overview', value: 'overview' },
      { label: 'Tokens', value: 'tokens' },
      { label: 'Usage', value: 'usage' },
    ],
    defaultValue: 'overview',
  },
};

export const WithIcons: Story = {
  args: {
    tabs: [
      { label: 'Design', value: 'design', icon: 'palette' },
      { label: 'Code', value: 'code', icon: 'code' },
      { label: 'Accessibility', value: 'a11y', icon: 'accessibility' },
    ],
    defaultValue: 'design',
  },
};

/** `icon` also takes a custom element — any icon set works when the SVG draws with `currentColor`. */
export const WithCustomIconNodes: Story = {
  args: {
    tabs: [
      {
        label: 'Design',
        value: 'design',
        icon: (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19l7-7 3 3-7 7-3-3z" />
            <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
          </svg>
        ),
      },
      {
        label: 'Code',
        value: 'code',
        icon: (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
        ),
      },
    ],
    defaultValue: 'design',
  },
};

export const Compact: Story = {
  args: {
    tabs: [
      { label: 'All', value: 'all' },
      { label: 'Active', value: 'active' },
      { label: 'Archived', value: 'archived' },
    ],
    defaultValue: 'all',
    size: 'compact',
  },
};

export const WithCounts: Story = {
  args: {
    tabs: [
      { label: 'Open', value: 'open', count: 12 },
      { label: 'In review', value: 'review', count: 3 },
      { label: 'Closed', value: 'closed', count: 1284 },
    ],
    defaultValue: 'open',
    countLabel: (count) => `, ${count} items`,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('tab', { name: /^Closed ?, 1,284 items$/ })).toBeInTheDocument();
  },
};

/** Tabs that carry their content: each panel is rendered, named by its tab, and only the selected one shows. */
export const WithContent: Story = {
  args: {
    tabs: [
      { label: 'Overview', value: 'overview', content: <p>A summary of the project and its status.</p> },
      { label: 'Activity', value: 'activity', count: 4, content: <p>The latest changes, newest first.</p> },
      { label: 'Settings', value: 'settings', content: <p>Who can see the project, and what it is called.</p> },
    ],
    defaultValue: 'overview',
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('tabpanel', { name: 'Overview' })).toHaveTextContent('A summary');
    await userEvent.click(canvas.getByRole('tab', { name: /Activity/ }));
    await expect(canvas.getByRole('tabpanel', { name: /Activity/ })).toHaveTextContent('The latest changes');
    await expect(canvas.queryByText('A summary of the project and its status.')).not.toBeVisible();
    await userEvent.click(canvas.getByRole('tab', { name: 'Overview' }));
  },
};

export const FullWidth: Story = {
  args: {
    tabs: [
      { label: 'Details', value: 'details' },
      { label: 'Reviews', value: 'reviews' },
      { label: 'Related', value: 'related' },
    ],
    defaultValue: 'details',
    fullWidth: true,
  },
  decorators: [
    (Story) => (
      <div style={{ width: '480px' }}>
        <Story />
      </div>
    ),
  ],
};

/** The line runs the whole width under tabs that keep their own. */
export const FullWidthLine: Story = {
  args: {
    tabs: [
      { label: 'Overview', value: 'overview' },
      { label: 'Activity', value: 'activity' },
    ],
    defaultValue: 'overview',
    fullWidthLine: true,
  },
  decorators: FullWidth.decorators,
};

export const WithDisabledTab: Story = {
  args: {
    tabs: [
      { label: 'Published', value: 'published' },
      { label: 'Drafts', value: 'drafts' },
      { label: 'Scheduled', value: 'scheduled', disabled: true },
    ],
    defaultValue: 'published',
  },
};

export const ManyTabs: Story = {
  args: {
    tabs: [
      { label: 'Button', value: 'button' },
      { label: 'Input', value: 'input' },
      { label: 'Dropdown', value: 'dropdown' },
      { label: 'Checkbox', value: 'checkbox' },
      { label: 'Radio', value: 'radio' },
      { label: 'Tabs', value: 'tabs' },
    ],
    defaultValue: 'button',
  },
};

export const IconsOnly: Story = {
  args: {
    tabs: [
      { label: 'Grid', value: 'grid', icon: 'grid_view' },
      { label: 'List', value: 'list', icon: 'view_list' },
      { label: 'Board', value: 'board', icon: 'view_kanban' },
    ],
    defaultValue: 'grid',
    'aria-label': 'View mode',
  },
};

/** Controlled: the parent owns the selection through `value` and `onValueChange`. */
export const Controlled: Story = {
  args: {
    tabs: [
      { label: 'Overview', value: 'overview' },
      { label: 'Tokens', value: 'tokens' },
      { label: 'Usage', value: 'usage' },
    ],
  },
  render: function ControlledTabs(args) {
    const [value, setValue] = useState('tokens');
    return (
      <Tabs
        {...args}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          args.onValueChange?.(next);
        }}
      />
    );
  },
};

/**
 * Keyboard selection, uncontrolled: `defaultValue` seeds the selected tab
 * and its single tab stop, arrows move the selection (and focus) across the
 * enabled tabs, skipping a disabled one and wrapping at the ends, and
 * Home and End jump to the first and last enabled tabs.
 */
export const KeyboardNavigation: Story = {
  args: {
    'aria-label': 'Range',
    tabs: [
      { label: 'Day', value: 'day' },
      { label: 'Week', value: 'week' },
      { label: 'Month', value: 'month', disabled: true },
      { label: 'Year', value: 'year' },
    ],
    defaultValue: 'week',
  },
  play: async ({ canvas, userEvent, args }) => {
    const tab = (name: string) => canvas.getByRole('tab', { name });
    await expect(canvas.getByRole('tablist', { name: 'Range' })).toBeInTheDocument();
    await expect(tab('Week')).toHaveAttribute('aria-selected', 'true');
    await expect(tab('Week')).toHaveAttribute('tabindex', '0');
    await expect(tab('Day')).toHaveAttribute('tabindex', '-1');

    await userEvent.tab();
    await expect(tab('Week')).toHaveFocus();

    // Month is disabled, so ArrowRight goes straight to Year.
    await userEvent.keyboard('{ArrowRight}');
    await expect(tab('Year')).toHaveAttribute('aria-selected', 'true');
    await expect(tab('Year')).toHaveFocus();
    await expect(args.onValueChange).toHaveBeenLastCalledWith('year');
    await expect(tab('Week')).toHaveAttribute('aria-selected', 'false');

    // Wraps from the last tab to the first, and back.
    await userEvent.keyboard('{ArrowRight}');
    await expect(tab('Day')).toHaveFocus();
    await expect(tab('Day')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowLeft}');
    await expect(tab('Year')).toHaveFocus();

    await userEvent.keyboard('{Home}');
    await expect(tab('Day')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{End}');
    await expect(tab('Year')).toHaveAttribute('aria-selected', 'true');
    await expect(tab('Year')).toHaveFocus();

    await expect(args.onValueChange).not.toHaveBeenCalledWith('month');
    await expect(tab('Month')).toHaveAttribute('aria-selected', 'false');

    // A disabled tab stays focusable for discovery (aria-disabled) but a
    // click never selects it.
    await expect(tab('Month')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(tab('Month'));
    await expect(tab('Month')).toHaveAttribute('aria-selected', 'false');
    await expect(tab('Year')).toHaveAttribute('aria-selected', 'true');
  },
};

/** The consumer renders the panels; `panelId` ties each tab to its panel through `aria-controls`. */
export const WithPanels: Story = {
  args: { tabs: [] },
  render: () => {
    const [value, setValue] = useState('one');
    return (
      <div>
        <Tabs
          aria-label="Sections"
          value={value}
          onValueChange={setValue}
          tabs={[
            { value: 'one', label: 'One', panelId: 'tabs-story-one' },
            { value: 'two', label: 'Two', panelId: 'tabs-story-two' },
          ]}
        />
        <div id="tabs-story-one" role="tabpanel" aria-label="One" hidden={value !== 'one'}>First panel</div>
        <div id="tabs-story-two" role="tabpanel" aria-label="Two" hidden={value !== 'two'}>Second panel</div>
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const two = canvas.getByRole('tab', { name: 'Two' });
    await expect(two).toHaveAttribute('aria-controls', 'tabs-story-two');
    await userEvent.click(two);
    await expect(canvas.getByRole('tabpanel', { name: 'Two' })).toBeVisible();
  },
};

/** A count that waits on the reader takes the nav's count badge; the others stay quiet. */
export const AttentionCount: Story = {
  args: {
    'aria-label': 'Activity',
    tabs: [
      { label: 'All', value: 'all' },
      { label: 'Needs you', value: 'needs', count: 2, attention: true },
      { label: 'Closed', value: 'closed', count: 14 },
    ],
  },
  play: async ({ canvas }) => {
    const needs = canvas.getByRole('tab', { name: /^Needs you/ });
    await expect(needs.querySelector('.ds-tabs__count--attention')).toHaveTextContent('2');
    await expect(canvas.getByRole('tab', { name: /^Closed/ }).querySelector('.ds-tabs__count--attention')).toBeNull();
  },
};
