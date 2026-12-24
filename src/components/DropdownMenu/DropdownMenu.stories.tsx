import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { IconButton } from '../IconButton/IconButton';
import { DropdownMenu, type DropdownMenuEntry } from './DropdownMenu';

const meta: Meta<typeof DropdownMenu> = {
  title: 'Components/DropdownMenu',
  component: DropdownMenu,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
  argTypes: {
    align: { control: 'radio', options: ['start', 'end'] },
    size: { control: 'radio', options: ['default', 'compact'] },
  },
};
export default meta;

type Story = StoryObj<typeof DropdownMenu>;

/* ============================================
   TRIGGER BUTTON (reused across stories)
   ============================================ */

/* The menu clones its handlers and ARIA onto the trigger, so a custom
   trigger has to pass the props it is handed on to its button. */
const TriggerButton = ({
  label = 'Open menu',
  ...props
}: { label?: string } & React.ComponentPropsWithoutRef<'button'>) => (
  <button
    type="button"
    {...props}
    style={{
      padding: '8px 16px',
      borderRadius: '8px',
      border: '1px solid var(--color-bg-container-border)',
      background: 'var(--color-bg-page-primary)',
      color: 'var(--color-text-primary)',
      cursor: 'pointer',
      fontFamily: 'var(--font-paragraph-family)',
      fontSize: 'var(--font-paragraph-size)',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
    }}
  >
    {label}
    <span
      className="material-symbols-rounded"
      style={{ fontSize: '20px' }}
    >
      expand_more
    </span>
  </button>
);

/* ============================================
   DEFAULT
   ============================================ */

const defaultItems: DropdownMenuEntry[] = [
  { label: 'New file', icon: 'note_add', onClick: () => console.log('New file') },
  { label: 'Open', icon: 'folder_open', onClick: () => console.log('Open') },
  { label: 'Save', icon: 'save', onClick: () => console.log('Save') },
  { type: 'separator' },
  { label: 'Delete', icon: 'delete', destructive: true, onClick: () => console.log('Delete') },
];

export const Default: Story = {
  args: {
    trigger: <TriggerButton />,
    items: defaultItems,
  },
};

/* ============================================
   WITH DESCRIPTIONS
   ============================================ */

const describedItems: DropdownMenuEntry[] = [
  { label: 'Private', description: 'Only you can open it', icon: 'lock', selected: true, onClick: () => {} },
  { label: 'Team', description: 'Everyone in the workspace', icon: 'group', selected: false, onClick: () => {} },
  { label: 'Anyone with the link', description: 'No sign-in needed', icon: 'link', selected: false, onClick: () => {} },
  { type: 'separator' },
  { label: 'Sharing settings', description: 'Opens the admin page', icon: 'settings', onClick: () => {} },
];

export const WithDescriptions: Story = {
  args: {
    trigger: <TriggerButton />,
    items: describedItems,
  },
};

/* ============================================
   WITH GROUPS
   ============================================ */

const groupedItems: DropdownMenuEntry[] = [
  {
    type: 'group',
    label: 'My Account',
    items: [
      { label: 'Profile', icon: 'person', shortcut: '⇧ ⌘ P', onClick: () => {} },
      { label: 'Billing', icon: 'credit_card', shortcut: '⌘ B', onClick: () => {} },
      { label: 'Settings', icon: 'settings', shortcut: '⌘ S', onClick: () => {} },
    ],
  },
  { type: 'separator' },
  {
    type: 'group',
    label: 'Team',
    items: [
      { label: 'Invite users', icon: 'person_add', onClick: () => {} },
      { label: 'New Team', icon: 'group_add', shortcut: '⌘ T', onClick: () => {} },
    ],
  },
  { type: 'separator' },
  { label: 'GitHub', icon: 'code', onClick: () => {} },
  { label: 'Support', icon: 'help', onClick: () => {} },
  { label: 'API', icon: 'terminal', disabled: true },
  { type: 'separator' },
  { label: 'Log out', icon: 'logout', shortcut: '⇧ ⌘ Q', destructive: true, onClick: () => {} },
];

export const WithGroups: Story = {
  args: {
    trigger: <TriggerButton label="My account" />,
    items: groupedItems,
  },
};

/* ============================================
   WITH SUB-MENU
   ============================================ */

const subMenuItems: DropdownMenuEntry[] = [
  { label: 'Back', icon: 'arrow_back', shortcut: '⌘ [', onClick: () => {} },
  { label: 'Forward', icon: 'arrow_forward', shortcut: '⌘ ]', disabled: true },
  { type: 'separator' },
  {
    label: 'Invite users',
    icon: 'person_add',
    children: [
      { label: 'Email', icon: 'mail', onClick: () => {} },
      { label: 'Message', icon: 'chat', onClick: () => {} },
      { type: 'separator' },
      {
        label: 'More…',
        icon: 'more_horiz',
        children: [
          { label: 'Slack', onClick: () => {} },
          { label: 'Discord', onClick: () => {} },
          { label: 'Teams', onClick: () => {} },
        ],
      },
    ],
  },
  { type: 'separator' },
  { label: 'New team', icon: 'group_add', onClick: () => {} },
];

export const WithSubMenu: Story = {
  args: {
    trigger: <TriggerButton label="Actions" />,
    items: subMenuItems,
  },
  /* A sub-menu by keyboard: the arrow enters it, Escape steps out of it alone, and arrowing past its row leaves it closed. */
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: /Actions/ });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    const on = () => document.getElementById(trigger.getAttribute('aria-activedescendant') ?? '');
    while (!on()?.hasAttribute('aria-haspopup')) await userEvent.keyboard('{ArrowDown}');
    const row = on()!;
    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard('{ArrowRight}');
    await expect(row).toHaveAttribute('aria-expanded', 'true');
    await expect(row.contains(on())).toBe(true);
    await expect(on()).not.toBe(row);
    await userEvent.keyboard('{Escape}');
    await expect(on()).toBe(row);
    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  },
};

/* ============================================
   WITH SHORTCUTS
   ============================================ */

const shortcutItems: DropdownMenuEntry[] = [
  { label: 'Undo', shortcut: '⌘ Z', onClick: () => {} },
  { label: 'Redo', shortcut: '⇧ ⌘ Z', onClick: () => {} },
  { type: 'separator' },
  { label: 'Cut', shortcut: '⌘ X', onClick: () => {} },
  { label: 'Copy', shortcut: '⌘ C', onClick: () => {} },
  { label: 'Paste', shortcut: '⌘ V', onClick: () => {} },
  { type: 'separator' },
  { label: 'Select all', shortcut: '⌘ A', onClick: () => {} },
];

export const WithShortcuts: Story = {
  args: {
    trigger: <TriggerButton label="Edit" />,
    items: shortcutItems,
  },
};

/* ============================================
   WITH TRAILING ICONS
   ============================================ */

/* Items that open another site carry a trailing open_in_new. */
const linkItems: DropdownMenuEntry[] = [
  { label: 'Copy setup file', icon: 'content_copy' },
  { type: 'separator' },
  { label: 'Package page', icon: 'deployed_code', iconRight: 'open_in_new' },
  { label: 'Source code', icon: 'code', iconRight: 'open_in_new' },
];

export const WithTrailingIcons: Story = {
  args: {
    trigger: <TriggerButton label="Get going" />,
    items: linkItems,
  },
};

/* ============================================
   COMPACT
   ============================================ */

export const Compact: Story = {
  args: {
    trigger: <TriggerButton label="Compact" />,
    items: defaultItems,
    size: 'compact',
  },
};

/* ============================================
   ALIGN END
   ============================================ */

export const AlignEnd: Story = {
  args: {
    trigger: <TriggerButton label="End-aligned" />,
    items: defaultItems,
    align: 'end',
  },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', justifyContent: 'flex-end', width: '400px' }}>
        <Story />
      </div>
    ),
  ],
};

/* ============================================
   ALL FEATURES
   ============================================ */

const allFeaturesItems: DropdownMenuEntry[] = [
  {
    type: 'group',
    label: 'My Account',
    items: [
      { label: 'Profile', icon: 'person', shortcut: '⇧ ⌘ P', onClick: () => {} },
      { label: 'Billing', icon: 'credit_card', shortcut: '⌘ B', onClick: () => {} },
      { label: 'Settings', icon: 'settings', shortcut: '⌘ S', onClick: () => {} },
    ],
  },
  { type: 'separator' },
  {
    type: 'group',
    label: 'Team',
    items: [
      {
        label: 'Invite users',
        icon: 'person_add',
        children: [
          { label: 'Email', icon: 'mail', onClick: () => {} },
          { label: 'Message', icon: 'chat', onClick: () => {} },
          { type: 'separator' },
          {
            label: 'More…',
            icon: 'more_horiz',
            children: [
              { label: 'Slack', onClick: () => {} },
              { label: 'Discord', onClick: () => {} },
              { label: 'Teams', onClick: () => {} },
            ],
          },
        ],
      },
      { label: 'New Team', icon: 'group_add', shortcut: '⌘ T', onClick: () => {} },
    ],
  },
  { type: 'separator' },
  { label: 'GitHub', icon: 'code', onClick: () => {} },
  { label: 'Support', icon: 'help', onClick: () => {} },
  { label: 'API', icon: 'terminal', disabled: true },
  { type: 'separator' },
  { label: 'Log out', icon: 'logout', shortcut: '⇧ ⌘ Q', destructive: true, onClick: () => {} },
];

export const AllFeatures: Story = {
  args: {
    trigger: <TriggerButton label="My account" />,
    items: allFeaturesItems,
  },
};

/* A choice set: `selected` on every member turns the rows into radio items,
   and the chosen one holds the wash and the check. */
const SelectedStateDemo = () => {
  const [density, setDensity] = useState('comfortable');
  const options = [
    { id: 'compact', label: 'Compact', icon: 'density_small' },
    { id: 'comfortable', label: 'Comfortable', icon: 'density_medium' },
    { id: 'spacious', label: 'Spacious', icon: 'density_large' },
  ];
  return (
    <DropdownMenu
      trigger={<TriggerButton label="Density" />}
      items={[
        {
          type: 'group',
          label: 'Row density',
          items: options.map((option) => ({
            label: option.label,
            icon: option.icon,
            selected: density === option.id,
            onClick: () => setDensity(option.id),
          })),
        },
      ]}
    />
  );
};

export const SelectedState: Story = {
  args: { trigger: null, items: [] },
  render: () => <SelectedStateDemo />,
};

/* ============================================
   ONE MENU AT A TIME
   ============================================ */

/**
 * Two menus side by side, each trigger wearing a tooltip, as a header's
 * switchers do. Opening the second closes the first, even while the second
 * trigger's tooltip shows: a tooltip is a passive layer, so it never stops
 * the press from reaching the open menu.
 */
export const OneMenuAtATime: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--gap-400)' }}>
      <DropdownMenu
        items={[{ label: 'Contained', onClick: () => {} }, { label: 'Full width', onClick: () => {} }]}
        trigger={<IconButton icon="width_normal" label="Layout" />}
      />
      <DropdownMenu
        items={[{ label: 'Field', onClick: () => {} }, { label: 'Prism', onClick: () => {} }]}
        trigger={<IconButton icon="diamond" label="Background" />}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Layout' }));
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Full width' })).toBeVisible());
    const second = canvas.getByRole('button', { name: 'Background' });
    await userEvent.hover(second);
    await waitFor(() => expect(body.getAllByRole('tooltip').some((tip) => tip.textContent === 'Background')).toBe(true));
    await userEvent.click(second);
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Prism' })).toBeVisible());
    await waitFor(() => expect(body.queryByRole('menuitem', { name: 'Full width' })).toBeNull());
  },
};

/** Opened beside the trigger (`position="end"`), as a collapsed rail's menus open, flipping when that side has no room. */
export const OpensBeside: Story = {
  args: {
    trigger: <TriggerButton label="Beside" />,
    items: defaultItems,
    position: 'end',
  },
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole('button', { name: /Beside/ });
    await userEvent.click(trigger);
    const panel = await waitFor(() => {
      const p = canvasElement.ownerDocument.querySelector<HTMLElement>('.ds-dropdown-menu__panel');
      expect(p).not.toBeNull();
      return p!;
    });
    await waitFor(() => expect(panel.getBoundingClientRect().left).toBeGreaterThanOrEqual(trigger.getBoundingClientRect().right));
  },
};
