import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { Tooltip } from './Tooltip';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { Popover } from '../Popover/Popover';
import { Drawer } from '../Drawer/Drawer';

const meta = {
  title: 'Components/Tooltip',
  component: Tooltip,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    content: { control: 'text' },
    position: {
      control: 'select',
      options: ['top', 'bottom', 'left', 'right'],
    },
    showDelay: { control: 'number' },
    hideDelay: { control: 'number' },
  },
  args: {
    content: 'Tooltip text',
    showDelay: 300,
    hideDelay: 150,
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Top: Story = {
  args: {
    content: 'This is a tooltip',
    position: 'top',
    children: undefined,
  },
  render: (args) => (
    <Tooltip {...args}>
      <Button label="Hover me" variant="secondary" />
    </Tooltip>
  ),
};

export const Bottom: Story = {
  args: {
    content: 'Below the trigger',
    position: 'bottom',
  },
  render: (args) => (
    <Tooltip {...args}>
      <Button label="Hover me" variant="secondary" />
    </Tooltip>
  ),
};

export const Left: Story = {
  args: {
    content: 'To the left',
    position: 'left',
  },
  render: (args) => (
    <Tooltip {...args}>
      <Button label="Hover me" variant="secondary" />
    </Tooltip>
  ),
};

export const Right: Story = {
  args: {
    content: 'To the right',
    position: 'right',
  },
  render: (args) => (
    <Tooltip {...args}>
      <Button label="Hover me" variant="secondary" />
    </Tooltip>
  ),
};

export const OnIconButton: Story = {
  args: {
    content: 'Settings',
    position: 'bottom',
  },
  render: (args) => (
    <Tooltip {...args}>
      <IconButton icon="settings" label="Settings" variant="tertiary" />
    </Tooltip>
  ),
};

export const LongText: Story = {
  args: {
    content: 'This tooltip has a longer description that provides more context',
    position: 'top',
  },
  render: (args) => (
    <Tooltip {...args}>
      <Button label="Hover for details" variant="secondary" />
    </Tooltip>
  ),
};

export const NoDelay: Story = {
  args: {
    content: 'Instant tooltip',
    position: 'top',
    showDelay: 0,
    hideDelay: 0,
  },
  render: (args) => (
    <Tooltip {...args}>
      <Button label="Instant" variant="tertiary" />
    </Tooltip>
  ),
};

export const AllPositions: Story = {
  args: {
    content: 'Tooltip',
  },
  render: () => (
    <div style={{ display: 'flex', gap: '40px', padding: '60px' }}>
      <Tooltip content="Top" position="top">
        <Button label="Top" variant="secondary" />
      </Tooltip>
      <Tooltip content="Bottom" position="bottom">
        <Button label="Bottom" variant="secondary" />
      </Tooltip>
      <Tooltip content="Left" position="left">
        <Button label="Left" variant="secondary" />
      </Tooltip>
      <Tooltip content="Right" position="right">
        <Button label="Right" variant="secondary" />
      </Tooltip>
    </div>
  ),
};

const tooltipShown = (name: string) =>
  screen.queryAllByRole('tooltip', { hidden: true }).some(
    (tip) => tip.textContent === name && tip.classList.contains('ds-tooltip__panel--visible'),
  );

/**
 * A tooltip stands down for its trigger's own popup. Hover shows it; opening
 * the popover closes it and keeps it closed while the popover is open, so
 * one Escape closes the popover.
 */
export const OverItsOwnPopover: Story = {
  args: { content: 'Notifications', showDelay: 0, hideDelay: 0 },
  render: () => (
    <Popover content={<p style={{ margin: 0 }}>Nothing new.</p>} aria-label="Notifications">
      <IconButton icon="notifications" label="Notifications" variant="tertiary" />
    </Popover>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bell = canvas.getByRole('button', { name: 'Notifications' });
    await userEvent.hover(bell);
    await waitFor(() => expect(tooltipShown('Notifications')).toBe(true));

    await userEvent.click(bell);
    await waitFor(() => expect(bell).toHaveAttribute('aria-expanded', 'true'));
    await waitFor(() => expect(tooltipShown('Notifications')).toBe(false));

    // Still hovered and focused, it stays down while the popover is open.
    await userEvent.hover(bell);
    await new Promise((resolve) => setTimeout(resolve, 100));
    await expect(tooltipShown('Notifications')).toBe(false);

    // One Escape closes the popover: no tooltip was in its way.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(bell).toHaveAttribute('aria-expanded', 'false'));
  },
};

const DrawerFromTooltippedTrigger = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Out of the pointer's reach: the story is about focus a modal moves,
          and a test runner's pointer resting over the opener would open its
          tooltip by hover the moment the drawer's scrim leaves. */}
      <span style={{ pointerEvents: 'none' }}>
        <IconButton icon="menu" label="Open navigation" variant="tertiary" onClick={() => setOpen(true)} />
      </span>
      <Drawer open={open} onOpenChange={setOpen} title="Navigation">
        <p style={{ margin: 0 }}>Drawer content.</p>
      </Drawer>
    </>
  );
};

/**
 * Focus a modal moves is not someone asking what a control is. The drawer
 * opens with focus on its close button and no tooltip over it, so one Escape
 * closes the drawer; focus returns to the opener, whose tooltip stays down
 * too.
 */
export const QuietUnderAModal: Story = {
  args: { content: 'Open navigation', showDelay: 0, hideDelay: 0 },
  render: () => <DrawerFromTooltippedTrigger />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole('button', { name: 'Open navigation' });
    opener.focus();
    await userEvent.keyboard('{Enter}');
    const drawer = await screen.findByRole('dialog');
    await waitFor(() => expect(drawer.contains(document.activeElement)).toBe(true));
    // Longer than any show delay: nothing opened for the moved focus, and
    // the opener's tooltip went when the modal took the page.
    await new Promise((resolve) => setTimeout(resolve, 450));
    await expect(screen.queryAllByRole('tooltip', { hidden: true }).some((tip) => tip.classList.contains('ds-tooltip__panel--visible'))).toBe(false);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
    await new Promise((resolve) => setTimeout(resolve, 450));
    await expect(tooltipShown('Open navigation')).toBe(false);
  },
};
