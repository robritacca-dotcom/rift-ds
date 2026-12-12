import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { Popover } from './Popover';

const meta = {
  title: 'Components/Popover',
  component: Popover,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    position: {
      control: 'select',
      options: ['top', 'bottom', 'left', 'right'],
    },
    trigger: {
      control: 'select',
      options: ['click', 'hover'],
    },
    size: {
      control: 'select',
      options: ['default', 'compact'],
    },
    open: { control: 'boolean' },
  },
  args: {
    onOpenChange: fn(),
    size: 'default',
  },
  decorators: [
    (Story) => (
      <div style={{ padding: '120px', display: 'flex', justifyContent: 'center' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    trigger: 'click',
    position: 'bottom',
    children: <button type="button" style={{ padding: '8px 16px', cursor: 'pointer' }}>Click me</button>,
    content: (
      <div>
        <p style={{ margin: 0, fontWeight: 600, marginBottom: '4px' }}>Popover title</p>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>This is the popover content area.</p>
      </div>
    ),
  },
};

/** `width="reading"`: a panel of prose at a reading measure, however long its paragraph, rather than stretching to the screen. */
export const ReadingWidth: Story = {
  args: {
    trigger: 'click',
    position: 'bottom',
    width: 'reading',
    defaultOpen: true,
    children: <button type="button">Connect an agent</button>,
    content: (
      <p style={{ margin: 0 }}>
        Let an agent such as Claude read and change these orders while you watch. Every change it makes shows here, and you can undo it. This paragraph is long on purpose, so a content-width panel would stretch it across the page.
      </p>
    ),
  },
  play: async () => {
    const panel = await waitFor(() => {
      const found = document.querySelector<HTMLElement>('.ds-popover__panel--reading');
      if (!found) throw new Error('no panel yet');
      return found;
    });
    await expect(Math.round(panel.getBoundingClientRect().width)).toBeLessThanOrEqual(380);
  },
};

/**
 * A click popover from the keyboard: Enter on the trigger opens it, Escape
 * closes it, and focus stays on the trigger throughout.
 */
export const Keyboard: Story = {
  args: { ...Default.args },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Click me' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
    const panel = await screen.findByRole('dialog');
    await waitFor(() => expect(panel).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    await expect(trigger).toHaveFocus();
  },
};

/**
 * Focus that moved into the panel comes back out: Escape with a control in
 * the panel focused hands focus to the trigger, never to the page. The layer
 * stack does it (`returnFocus` in `src/behaviors/useLayer.ts`).
 */
export const FocusReturn: Story = {
  args: {
    ...Default.args,
    content: <button type="button">Inside</button>,
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Click me' });
    await userEvent.click(trigger);
    const inside = await screen.findByRole('button', { name: 'Inside' });
    await waitFor(() => expect(inside).toBeVisible());
    inside.focus();
    await expect(inside).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    await expect(trigger).toHaveFocus();
  },
};

export const HoverTrigger: Story = {
  args: {
    trigger: 'hover',
    position: 'bottom',
    children: <span style={{ textDecoration: 'underline', cursor: 'pointer' }}>Hover me</span>,
    content: (
      <div>
        <p style={{ margin: 0 }}>Tooltip-style popover content</p>
      </div>
    ),
  },
};

export const PositionTop: Story = {
  args: {
    trigger: 'click',
    position: 'top',
    children: <button type="button" style={{ padding: '8px 16px', cursor: 'pointer' }}>Open above</button>,
    content: <p style={{ margin: 0 }}>Content appears above the trigger.</p>,
  },
};

export const PositionRight: Story = {
  args: {
    trigger: 'click',
    position: 'right',
    children: <button type="button" style={{ padding: '8px 16px', cursor: 'pointer' }}>Open right</button>,
    content: <p style={{ margin: 0 }}>Content appears to the right.</p>,
  },
};

export const PositionLeft: Story = {
  args: {
    trigger: 'click',
    position: 'left',
    children: <button type="button" style={{ padding: '8px 16px', cursor: 'pointer' }}>Open left</button>,
    content: <p style={{ margin: 0 }}>Content appears to the left.</p>,
  },
};

export const OpenByDefault: Story = {
  args: {
    open: true,
    position: 'bottom',
    children: <button type="button" style={{ padding: '8px 16px', cursor: 'pointer' }}>Always open</button>,
    content: <p style={{ margin: 0 }}>This popover is controlled and always open.</p>,
  },
};

// Compact
export const CompactDefault: Story = {
  args: {
    size: 'compact',
    trigger: 'click',
    position: 'bottom',
    children: <button type="button" style={{ padding: '4px 12px', cursor: 'pointer', fontSize: '14px' }}>Compact</button>,
    content: <p style={{ margin: 0, fontSize: '14px' }}>Compact popover content.</p>,
  },
};

export const CompactHover: Story = {
  args: {
    size: 'compact',
    trigger: 'hover',
    position: 'right',
    children: <span style={{ textDecoration: 'underline', cursor: 'pointer', fontSize: '14px' }}>Hover</span>,
    content: <p style={{ margin: 0, fontSize: '14px' }}>Quick tooltip info.</p>,
  },
};

/**
 * A trigger that reads a value keeps that text as its name: the popover's
 * `aria-label` names the panel alone, since written over the button it
 * would replace what the reader sees. A label that contains the trigger's
 * own words still names both.
 */
export const TriggerKeepsItsName: Story = {
  args: {
    'aria-label': 'Date range',
    content: <div style={{ fontSize: 'var(--font-paragraph-sm-size)' }}>Pick the dates to report on.</div>,
    children: <button type="button">Oct 31 to Nov 29, 2026</button>,
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Oct 31 to Nov 29, 2026' });
    await userEvent.click(trigger);
    await screen.findByRole('dialog', { name: 'Date range' });
  },
};
