import type React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { ContextMenu } from './ContextMenu';
import type { DropdownMenuEntry } from '../DropdownMenu/DropdownMenu';

const basicItems: DropdownMenuEntry[] = [
  { label: 'Open', icon: 'open_in_new', shortcut: '⌘ O', onClick: fn() },
  { label: 'Rename', icon: 'edit', shortcut: '⏎', onClick: fn() },
  { label: 'Duplicate', icon: 'content_copy', shortcut: '⌘ D', onClick: fn() },
  { type: 'separator' },
  { label: 'Delete', icon: 'delete', shortcut: '⌘ ⌫', destructive: true, onClick: fn() },
];

const richItems: DropdownMenuEntry[] = [
  {
    type: 'group',
    label: 'File',
    items: [
      { label: 'Open', icon: 'open_in_new', onClick: fn() },
      { label: 'Download', icon: 'download', onClick: fn() },
    ],
  },
  { type: 'separator' },
  {
    label: 'Share',
    icon: 'share',
    children: [
      { label: 'Copy link', icon: 'link', onClick: fn() },
      { label: 'Email', icon: 'mail', onClick: fn() },
    ],
  },
  { label: 'Archive', icon: 'archive', disabled: true },
  { type: 'separator' },
  { label: 'Delete', icon: 'delete', destructive: true, onClick: fn() },
];

const targetStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 320,
  height: 160,
  border: '1px dashed var(--color-bg-container-border)',
  borderRadius: 'var(--radius-300)',
  color: 'var(--color-text-tertiary)',
  userSelect: 'none',
};

const meta = {
  title: 'Components/ContextMenu',
  component: ContextMenu,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['default', 'compact'],
    },
  },
  args: {
    items: basicItems,
    'aria-label': 'File actions',
    children: <div style={targetStyle}>Right-click here</div>,
  },
} satisfies Meta<typeof ContextMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithGroupsAndSubmenu: Story = {
  args: { items: richItems },
};

export const Compact: Story = {
  args: { size: 'compact' },
};

/* A choice set: `selected` on every member turns the rows into radio items,
   and the chosen one holds the wash and the check (DropdownMenu's recipe). */
export const SelectedState: Story = {
  args: {
    'aria-label': 'Sort order',
    items: [
      {
        type: 'group',
        label: 'Sort by',
        items: [
          { label: 'Name', icon: 'sort_by_alpha', selected: true, onClick: fn() },
          { label: 'Date modified', icon: 'schedule', selected: false, onClick: fn() },
          { label: 'Size', icon: 'straighten', selected: false, onClick: fn() },
        ],
      },
    ],
  },
};

/* Opened at the window's bottom-right corner, the menu moves up and in so
   all of it shows, a margin inside the edges. Measured once its scale-in has
   finished: the clamp once read the half-scaled box and stopped short. */
export const OpensNearTheEdge: Story = {
  args: { items: richItems },
  play: async ({ canvasElement }) => {
    const target = within(canvasElement).getByText('Right-click here');
    target.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: window.innerWidth - 2,
        clientY: window.innerHeight - 2,
      }),
    );
    const panel = await within(document.body).findByRole('menu');
    await waitFor(() => expect(panel.getAnimations().length).toBe(0));
    const rect = panel.getBoundingClientRect();
    await expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight - 8 + 0.5);
    await expect(rect.right).toBeLessThanOrEqual(window.innerWidth - 8 + 0.5);
  },
};
