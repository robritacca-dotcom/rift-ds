import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { AppSidebar } from './AppSidebar';
import { Avatar } from '../Avatar/Avatar';
import { Checkbox } from '../Checkbox/Checkbox';
import { ThemeToggle } from '../ThemeToggle/ThemeToggle';

const sampleSections = [
  {
    category: 'Main',
    items: [
      { key: 'dashboard', icon: 'dashboard', label: 'Dashboard' },
      { key: 'analytics', icon: 'analytics', label: 'Analytics' },
      { key: 'projects', icon: 'folder', label: 'Projects' },
      { key: 'tasks', icon: 'task_alt', label: 'Tasks' },
      { key: 'calendar', icon: 'calendar_today', label: 'Calendar' },
    ],
  },
  {
    category: 'Design',
    items: [
      {
        key: 'components',
        icon: 'widgets',
        label: 'Components',
        children: [
          { key: 'buttons', label: 'Buttons' },
          { key: 'inputs', label: 'Inputs' },
          { key: 'cards', label: 'Cards' },
        ],
      },
      {
        key: 'foundations',
        icon: 'palette',
        label: 'Foundations',
        children: [
          { key: 'colours', label: 'Colours' },
          { key: 'typography', label: 'Typography' },
          { key: 'spacing', label: 'Spacing' },
        ],
      },
      { key: 'icons', icon: 'emoji_symbols', label: 'Icons' },
    ],
  },
  {
    category: 'Account',
    items: [
      { key: 'settings', icon: 'settings', label: 'Settings' },
      { key: 'help', icon: 'help', label: 'Help & Support' },
    ],
  },
];

const sampleProfile = {
  name: 'Jordan Reyes',
  email: 'jordan@example.com',
};

const meta = {
  title: 'Components/AppSidebar',
  component: AppSidebar,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
  argTypes: {
    defaultExpanded: { control: 'boolean' },
    activeKey: { control: 'text' },
    activeSubKey: { control: 'text' },
    logoText: { control: 'text' },
  },
  // Most stories below show the accordion on a flush rail, so they name
  // those; the defaults (panel mode, the inset layout) are the Defaults story.
  args: {
    sections: sampleSections,
    profile: sampleProfile,
    activeKey: 'dashboard',
    logoText: 'Northlight',
    defaultExpanded: true,
    subNav: 'accordion',
    layout: 'flush',
  },
  decorators: [
    (Story, ctx) => {
      // A story that draws its own frame (the contained rail) skips the page.
      if (ctx.parameters.ownFrame) return <Story />;
      const expanded = (ctx.args as { defaultExpanded?: boolean }).defaultExpanded ?? false;
      return (
        <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--color-bg-app-shell)' }}>
          <Story />
          <div style={{
            marginLeft: (ctx.parameters.contentOffset as number | undefined) ?? (expanded ? 280 : 64),
            padding: 40,
            flex: 1,
            transition: 'margin-left 0.25s ease',
            color: '#F1F1F1',
          }}>
            <h1 style={{ fontSize: 32, marginBottom: 8 }}>Page Content</h1>
            <p style={{ color: '#6D6D6D' }}>
              {expanded
                ? 'Content area beside the sidebar.'
                : 'Collapsed sidebar — hover over icons to see tooltips.'}
            </p>
          </div>
        </div>
      );
    },
  ],
} satisfies Meta<typeof AppSidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Expanded: Story = {
  args: {
    defaultExpanded: true,
  },
};

/**
 * The built-in mark wears the logo's own roles, so a theme that gives the
 * logo a tone apart from the action colour recolours it with no app code.
 * Here the two roles are set on a wrapper, as a theme sets them on the root.
 */
export const BrandMarkTone: Story = {
  args: {
    defaultExpanded: true,
  },
  decorators: [
    (Story) => (
      <div
        data-testid="brand-tone"
        style={
          {
            '--color-brand-mark': 'var(--color-status-info-border)',
            '--color-brand-mark-end': 'var(--color-status-info-text)',
          } as React.CSSProperties
        }
      >
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const [start, end] = Array.from(canvasElement.querySelectorAll('.ds-app-sidebar__logo-icon stop'));
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-status-info-border)';
    canvasElement.querySelector('[data-testid="brand-tone"]')!.append(probe);
    const expected = getComputedStyle(probe).color;
    probe.remove();
    await expect(getComputedStyle(start).stopColor).toBe(expected);
    await expect(getComputedStyle(end).stopColor).not.toBe(expected);
  },
};

/**
 * Below the mobile breakpoint the rail is a modal drawer. From the keyboard:
 * the trigger opens it and focus moves inside, Tab and Shift+Tab stay inside
 * it, and Escape closes it with focus back on the trigger.
 */
export const MobileDrawer: Story = {
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__mobile-trigger')!;
    const drawer = document.getElementById(trigger.getAttribute('aria-controls')!)!;
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
    await waitFor(() => expect(drawer.contains(document.activeElement)).toBe(true));

    for (let step = 0; step < 12; step += 1) {
      await userEvent.tab();
      await expect(drawer.contains(document.activeElement)).toBe(true);
    }
    for (let step = 0; step < 12; step += 1) {
      await userEvent.tab({ shift: true });
      await expect(drawer.contains(document.activeElement)).toBe(true);
    }

    // A control with a tooltip opens it a hover-intent delay after focus
    // lands, as a layer of its own above the drawer, and Escape closes the
    // topmost layer only (WCAG 1.4.13). When focus rests on one, wait for the
    // tooltip and let the first Escape take it, so the run never depends on
    // whether the delay passed before the key.
    const tip = document.activeElement?.closest('.ds-tooltip')?.querySelector('[role="tooltip"]');
    if (tip) {
      await waitFor(() => expect(tip).toHaveClass('ds-tooltip__panel--visible'));
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(tip).not.toHaveClass('ds-tooltip__panel--visible'));
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    }

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

/** The account's commands in the phone drawer: a row is 44px tall for a thumb, and pressing one closes the drawer, so the page it leads to is not left under the menu. */
export const MobileDrawerAccount: Story = {
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  args: { profile: { ...sampleProfile, actions: [{ id: 'settings', label: 'Account settings', icon: 'manage_accounts', onSelect: () => {} }] } },
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__mobile-trigger')!;
    await userEvent.click(trigger);
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
    await userEvent.click(canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__profile-switcher .ds-entity-switcher__trigger')!);
    const row = await within(canvasElement).findByRole('menuitem', { name: /Account settings/ });
    await expect(row.offsetHeight).toBeGreaterThanOrEqual(44);
    await userEvent.click(row);
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
  },
};

/** Rows that name a thing rather than a place draw a generated pixel avatar
 *  in the icon seat; the sidebar spreads the inks so neighbours differ. */
export const WithPixelAvatars: Story = {
  args: {
    defaultExpanded: true,
    activeKey: 'Northwind Trading',
    sections: [
      {
        category: 'Main',
        items: [
          { key: 'inbox', icon: 'inbox', label: 'Inbox', badge: 3 },
          { key: 'reports', icon: 'bar_chart', label: 'Reports' },
        ],
      },
      {
        category: 'Accounts',
        items: [
          'Northwind Trading',
          'Harbor & Vine',
          'Bluepeak Logistics',
          'Juniper Health',
          'Oakline Retail',
          'Meridian Foods',
        ].map((name) => ({ key: name, label: name, pixelAvatar: true })),
      },
    ],
  },
};

const accentSections = [
  {
    category: 'Main',
    items: [
      { key: 'overview', icon: 'dashboard', label: 'Overview' },
      { key: 'reports', icon: 'bar_chart', label: 'Reports' },
    ],
  },
  {
    category: 'Sites',
    items: [
      { key: 'storefront', icon: 'storefront', label: 'Storefront', accent: 'cobalt' as const },
      { key: 'docs', icon: 'menu_book', label: 'Docs', accent: 'mint' as const },
      { key: 'blog', icon: 'edit_note', label: 'Blog', accent: 'coral' as const },
      { key: 'web-app', icon: 'web', label: 'Web app', accent: 'violet' as const },
      { key: 'status', icon: 'monitor_heart', label: 'Status page', accent: 'amber' as const },
    ],
  },
];

/** Measures the first accent tile and its glyph against the seat a plain icon takes. */
const expectAccentSeat = async (root: HTMLElement, tile: number, glyph: number) => {
  const mark = root.querySelector<HTMLElement>('.ds-app-sidebar__tile');
  await expect(mark).not.toBeNull();
  const box = mark!.getBoundingClientRect();
  await expect(Math.round(box.width)).toBe(tile);
  await expect(Math.round(box.height)).toBe(tile);
  const size = parseFloat(getComputedStyle(mark!.querySelector('.ds-icon__glyph')!).fontSize);
  await expect(Math.abs(size - glyph)).toBeLessThan(0.5);
};

/** `accent` on an item draws its icon as a tile in one of the ambient
 *  accent roles, for rows that name one of a set of things (a list of
 *  sites or projects). The tile fills the icon seat and the glyph is two
 *  thirds of it, so the labels keep their line with the plain rows. */
export const AccentTiles: Story = {
  args: { defaultExpanded: true, subNav: 'accordion', activeKey: 'docs', sections: accentSections },
  play: async ({ canvasElement }) => {
    await expectAccentSeat(canvasElement, 24, 16);
    const labels = [...canvasElement.querySelectorAll<HTMLElement>('.ds-app-sidebar__btn-label')];
    const starts = new Set(labels.map((label) => Math.round(label.getBoundingClientRect().left)));
    await expect(starts.size).toBe(1);
  },
};

/** The accent tiles at the compact size: a 20px tile with a two-thirds glyph. */
export const AccentTilesCompact: Story = {
  args: { ...AccentTiles.args, size: 'compact' },
  play: async ({ canvasElement }) => {
    await expectAccentSeat(canvasElement, 20, 40 / 3);
  },
};

/** Collapsed, the tiles hold the icon line on their own. */
export const AccentTilesCollapsed: Story = {
  args: { ...AccentTiles.args, defaultExpanded: false },
  play: async ({ canvasElement }) => {
    await expectAccentSeat(canvasElement, 24, 16);
  },
};

/** In the phone drawer the tiles take the drawer's icon seat. */
export const AccentTilesDrawer: Story = {
  args: AccentTiles.args,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__mobile-trigger')!;
    await userEvent.click(trigger);
    const drawer = document.getElementById(trigger.getAttribute('aria-controls')!)!;
    await waitFor(() => expect(drawer.querySelector('.ds-drill-menu .ds-app-sidebar__tile')).not.toBeNull());
    await expectAccentSeat(drawer.querySelector<HTMLElement>('.ds-drill-menu')!, 24, 16);
  },
};

export const Collapsed: Story = {
  args: {
    defaultExpanded: false,
  },
};

/** The floating card: inset from the viewport edges with rounded corners,
    a card of the app surface set off by the divider hairline and the
    shell shadow. */
export const Floating: Story = {
  args: {
    defaultExpanded: true,
    layout: 'floating',
  },
};

/** The inset layout's rail: flush on the app shell colour, beside a
    content surface inset from the other edges (AppLayout draws the
    surface; see its Inset story). */
export const Inset: Story = {
  args: {
    defaultExpanded: true,
    layout: 'inset',
  },
};

const badgeSections = [
  {
    items: [
      { key: 'home', icon: 'home', label: 'Home', badge: 152 },
      { key: 'campaigns', icon: 'campaign', label: 'Campaigns', badge: 'New' },
      { key: 'inbox', icon: 'inbox', label: 'Inbox', badge: 91 },
      { key: 'archive', icon: 'archive', label: 'Archive', badge: '9+' },
    ],
  },
];

/** Pills on nav rows: a count on the count badge pair, a word on the
    quiet pill. */
export const WithBadges: Story = {
  args: {
    defaultExpanded: true,
    sections: badgeSections,
  },
};

/** Collapsed, a count rides its icon's corner and a word is hidden. The
    corner copy is presentational: the trailing pill stays the one read. */
export const CollapsedWithBadges: Story = {
  args: {
    defaultExpanded: false,
    sections: badgeSections,
  },
  play: async ({ canvasElement }) => {
    const corners = Array.from(
      canvasElement.querySelectorAll<HTMLElement>('.ds-app-sidebar__btn-corner-badge'),
    );
    await expect(corners.map((corner) => corner.textContent)).toEqual(['152', '91', '9+']);
    for (const corner of corners) {
      await expect(corner).toHaveAttribute('aria-hidden', 'true');
    }
    const word = canvasElement.querySelector('.ds-app-sidebar__btn-badge:not(.ds-app-sidebar__btn-badge--count)');
    await expect(word).toHaveTextContent('New');
  },
};

/** The labelled panel-mode rail, collapsed: the counts ride the icons
    above their captions. */
export const PanelModeCollapsedWithBadges: Story = {
  args: {
    defaultExpanded: false,
    subNav: 'panel',
    sections: badgeSections,
  },
};

const slotArgs = {
  topSlot: (
    <input
      type="search"
      placeholder="Quick search"
      aria-label="Quick search"
      style={{ width: '100%' }}
    />
  ),
  footerSlot: <ThemeToggle size="compact" showLabels={false} />,
  collapsedFooterSlot: <ThemeToggle size="compact" cycle />,
};

/** Consumer slots: a search field under the logo row and the colour mode
    strip above the profile block, both fading out while collapsed; the
    strip's collapsed form, the one-circle toggle, takes its place then. */
export const WithSlots: Story = {
  args: {
    defaultExpanded: true,
    ...slotArgs,
  },
};

/** The same slots on the collapsed rail: the footer shows its collapsed
    form, and a click on the rail's dead space expands it. */
export const WithSlotsCollapsed: Story = {
  args: {
    defaultExpanded: false,
    ...slotArgs,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole('navigation', { name: 'App navigation' });
    await expect(nav).not.toHaveClass('ds-app-sidebar--expanded');
    await userEvent.click(nav);
    await expect(nav).toHaveClass('ds-app-sidebar--expanded');
  },
};

/** A control in the collapsed rail's foot keeps its own press: a role-bearing
    div such as Checkbox toggles without expanding the rail. */
export const CollapsedFooterControl: Story = {
  args: {
    defaultExpanded: false,
    collapsedFooterSlot: <Checkbox label="Pin" />,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole('navigation', { name: 'App navigation' });
    const box = canvas.getByRole('checkbox', { name: 'Pin' });
    await userEvent.click(box);
    await expect(box).toHaveAttribute('aria-checked', 'true');
    await expect(nav).not.toHaveClass('ds-app-sidebar--expanded');
  },
};

/** The optional bottom button: full width with its icon and label below the
    profile on the expanded rail. */
export const FooterButton: Story = {
  args: {
    defaultExpanded: true,
    footerButton: { label: 'All projects', icon: 'arrow_back', onClick: fn() },
  },
  play: async ({ canvasElement, args }) => {
    // Both forms are in the DOM; the collapsed one is inert while expanded.
    const full = within(canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__footer-button-full')!);
    await userEvent.click(full.getByRole('button', { name: 'All projects' }));
    await expect(args.footerButton?.onClick).toHaveBeenCalledTimes(1);
  },
};

/** The same button on the collapsed rail keeps its place as an icon-only
    button on the rail's axis, named by its tooltip, and pressing it runs
    its action without expanding the rail. */
export const FooterButtonCollapsed: Story = {
  args: {
    defaultExpanded: false,
    footerButton: { label: 'All projects', icon: 'arrow_back', onClick: fn() },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole('navigation', { name: 'App navigation' });
    const icon = within(canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__footer-button-icon')!);
    await userEvent.click(icon.getByRole('button', { name: 'All projects' }));
    await expect(args.footerButton?.onClick).toHaveBeenCalledTimes(1);
    await expect(nav).not.toHaveClass('ds-app-sidebar--expanded');
  },
};

/** A child is the current page: only it carries `aria-current`, and while it
    shows below its parent the parent gives up its fill, so one row reads as
    current. Collapse the rail and the parent takes the fill back. */
export const WithActiveAccordion: Story = {
  args: {
    defaultExpanded: true,
    activeKey: 'components',
    activeSubKey: 'buttons',
  },
  play: async ({ canvasElement }) => {
    const current = canvasElement.querySelectorAll('[aria-current="page"]');
    await expect(current).toHaveLength(1);
    await expect(current[0]).toHaveClass('ds-app-sidebar__sub-btn');
    await expect(canvasElement.querySelectorAll('.ds-app-sidebar__btn--active')).toHaveLength(0);
  },
};

/** The current page is a third-level item in the panel: it alone carries
    `aria-current`, and the second-level row feeding the panel keeps only
    its selection fill. */
export const CurrentInThePanel: Story = {
  args: {
    defaultExpanded: true,
    sections: [
      {
        items: [
          {
            key: 'reports',
            icon: 'bar_chart',
            label: 'Reports',
            children: [
              { key: 'standard', label: 'Standard reports' },
              {
                key: 'planning',
                label: 'Financial planning',
                children: [
                  { key: 'budgets', label: 'Budgets' },
                  { key: 'forecasts', label: 'Forecasts' },
                ],
              },
            ],
          },
        ],
      },
    ],
    activeKey: 'reports',
    activeSubKey: 'planning',
    activeTertiaryKey: 'budgets',
  },
  play: async () => {
    await waitFor(() => expect(document.body.querySelectorAll('[aria-current="page"]')).toHaveLength(1));
    await expect(document.body.querySelector('[aria-current="page"]')).toHaveTextContent('Budgets');
  },
};

/** Items with an `href` render as real links (with `aria-current` on the
    active one), so middle-click and copy-link work; accordion rows stay
    buttons, and their sub-items can be links too. */
export const WithLinks: Story = {
  args: {
    defaultExpanded: true,
    activeKey: 'dashboard',
    sections: [
      {
        category: 'Main',
        items: [
          { key: 'dashboard', icon: 'dashboard', label: 'Dashboard', href: '#dashboard' },
          { key: 'analytics', icon: 'analytics', label: 'Analytics', href: '#analytics' },
          { key: 'projects', icon: 'folder', label: 'Projects', href: '#projects' },
        ],
      },
      {
        category: 'Design',
        items: [
          {
            key: 'components',
            icon: 'widgets',
            label: 'Components',
            children: [
              { key: 'buttons', label: 'Buttons', href: '#buttons' },
              { key: 'inputs', label: 'Inputs', href: '#inputs' },
            ],
          },
        ],
      },
    ],
  },
};

const reportsChildren = [
  { key: 'standard', label: 'Standard reports' },
  { key: 'custom', label: 'Custom reports' },
  { key: 'kpis', label: 'KPIs', badge: 'New' },
  {
    key: 'planning',
    label: 'Financial planning',
    children: [
      { key: 'cash-overview', label: 'Cash flow overview' },
      { key: 'cash-planner', label: 'Cash flow planner' },
      { key: 'budgets', label: 'Budgets' },
      { key: 'forecasts', label: 'Forecasts' },
    ],
  },
];

const threeLevelSections = [
  {
    category: 'Main',
    items: [
      { key: 'home', icon: 'home', label: 'Home' },
      { key: 'create', icon: 'add_circle', label: 'Create' },
      { key: 'reports', icon: 'monitoring', label: 'Reports', children: reportsChildren },
      { key: 'apps', icon: 'apps', label: 'My apps' },
    ],
  },
  {
    category: 'Pinned',
    items: [
      { key: 'clients', icon: 'group', label: 'Clients' },
      { key: 'payroll', icon: 'payments', label: 'Payroll' },
    ],
  },
];

/** Three levels in accordion mode: the accordion holds level 2, and a
    sub-item with children (Financial planning) opens level 3 in the side
    panel. Pressing the sub-item again, or the panel's collapse control,
    closes it. */
export const ThirdLevelPanel: Story = {
  args: {
    defaultExpanded: true,
    sections: threeLevelSections,
    activeKey: 'reports',
    activeSubKey: 'planning',
    activeTertiaryKey: 'budgets',
  },
  parameters: { contentOffset: 280 + 240 },
};

/** The defaults, with no `subNav` or `layout` given: panel mode, whose collapsed rail names each destination under its icon, on the inset layout's shell colour. */
export const Defaults: Story = {
  args: {
    subNav: undefined,
    layout: undefined,
    defaultExpanded: false,
    sections: threeLevelSections,
    activeKey: 'reports',
    activeSubKey: 'standard',
  },
  parameters: { contentOffset: 80 + 240 },
};

/** Scrolled to its end, the rail keeps its brand row where it was, with every row clear below it. */
const brandRowStays = async (canvasElement: HTMLElement) => {
  const logo = canvasElement.querySelector('.ds-app-sidebar__logo') as HTMLElement;
  const top = canvasElement.querySelector('.ds-app-sidebar__top') as HTMLElement;
  await waitFor(() => expect(top.scrollHeight).toBeGreaterThan(top.clientHeight));
  const before = logo.getBoundingClientRect().top;
  top.scrollTop = top.scrollHeight;
  await waitFor(() => expect(top).toHaveAttribute('data-fade-start'));
  await expect(logo.getBoundingClientRect().top).toBe(before);
  await expect(top.getBoundingClientRect().top).toBeGreaterThan(logo.getBoundingClientRect().bottom);
};

/** A nav longer than the rail: the rows scroll in a block of their own above the profile, an end with more beyond it fades out, the collapsed rail hides its scrollbar, a short divider on the icons' axis marks each group break, and the Theme row's icon is a swatch node centred on the glyphs' axis. */
export const LongNavCollapsed: Story = {
  args: {
    subNav: 'panel',
    layout: undefined,
    defaultExpanded: false,
    activeKey: 'realtime',
    sections: [
      {
        category: 'Analytics',
        items: [
          { key: 'home', icon: 'home', label: 'Home' },
          { key: 'realtime', icon: 'monitoring', label: 'Realtime' },
          { key: 'audience', icon: 'groups', label: 'Audience' },
          { key: 'acquisition', icon: 'conversion_path', label: 'Acquisition' },
          { key: 'events', icon: 'bolt', label: 'Events' },
          { key: 'reports', icon: 'description', label: 'Reports', badge: 4 },
        ],
      },
      {
        category: 'Account',
        items: [
          { key: 'support', icon: 'headset_mic', label: 'Support' },
          { key: 'settings', icon: 'settings', label: 'Settings' },
        ],
      },
      {
        category: 'Appearance',
        items: [
          {
            key: 'theme',
            icon: (
              <span
                aria-hidden="true"
                style={{ display: 'block', width: 20, height: 20, borderRadius: 999, background: 'var(--color-chart-series-3)' }}
              />
            ),
            label: 'Theme',
            value: 'Ember',
          },
          { key: 'mode', icon: 'dark_mode', label: 'Mode', value: 'Dark' },
        ],
      },
    ],
  },
  parameters: { contentOffset: 80 },
  render: (args) => (
    <div style={{ display: 'flex', height: 480 }}>
      <AppSidebar {...args} fixed={false} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const top = canvasElement.querySelector('.ds-app-sidebar__top') as HTMLElement;
    await waitFor(() => expect(top.scrollHeight).toBeGreaterThan(top.clientHeight));
    // At rest the rows run on below, so the end fades and the start does not.
    await waitFor(() => expect(top).toHaveAttribute('data-fade-end'));
    await expect(top).not.toHaveAttribute('data-fade-start');
    // The collapsed rail draws a divider at each group break.
    const navs = canvasElement.querySelectorAll('.ds-app-sidebar__sections > .ds-app-sidebar__nav');
    await expect(getComputedStyle(navs[1], '::before').borderTopStyle).toBe('solid');
    await brandRowStays(canvasElement);
  },
};

/** The same long nav open at the compact density: the logo, the name and the collapse toggle stay put while the rows scroll. */
export const LongNavScrolled: Story = {
  args: { ...LongNavCollapsed.args, defaultExpanded: true, size: 'compact' },
  parameters: { contentOffset: 240 },
  render: (args) => (
    <div style={{ display: 'flex', height: 360 }}>
      <AppSidebar {...args} fixed={false} />
    </div>
  ),
  play: async ({ canvasElement }) => brandRowStays(canvasElement),
};

/** A crowded collapsed rail with a persistent top slot: the rows scroll
    and the slot keeps its content's full height, so a switcher's mark is
    never squeezed under the slot's clip. */
export const TopSlotCrowded: Story = {
  args: {
    ...LongNavCollapsed.args,
    persistentTopSlot: true,
    topSlot: (
      <div data-testid="crowded-slot" style={{ height: 52, display: 'grid', placeItems: 'center' }}>
        <span
          aria-hidden="true"
          style={{ display: 'block', width: 32, height: 32, borderRadius: 8, background: 'var(--color-chart-series-2)' }}
        />
      </div>
    ),
  },
  parameters: { contentOffset: 80 },
  render: LongNavCollapsed.render,
  play: async ({ canvasElement }) => {
    const top = canvasElement.querySelector('.ds-app-sidebar__top') as HTMLElement;
    await waitFor(() => expect(top.scrollHeight).toBeGreaterThan(top.clientHeight));
    const slot = canvasElement.querySelector('.ds-app-sidebar__top-slot') as HTMLElement;
    await expect(slot.getBoundingClientRect().height).toBeGreaterThanOrEqual(52);
  },
};

/** `subNav="panel"` skips the accordion: Reports opens its sub-items straight
    into the side panel, with Financial planning as the panel's own accordion.
    The collapsed rail names every destination under its icon. */
export const PanelMode: Story = {
  args: {
    defaultExpanded: false,
    subNav: 'panel',
    sections: threeLevelSections,
    activeKey: 'reports',
    activeSubKey: 'standard',
  },
  parameters: { contentOffset: 80 + 240 },
};

/** Panel mode with the rail expanded by hand. */
export const PanelModeExpanded: Story = {
  args: {
    defaultExpanded: true,
    subNav: 'panel',
    sections: threeLevelSections,
    activeKey: 'reports',
    activeTertiaryKey: 'forecasts',
  },
  parameters: { contentOffset: 280 + 240 },
};

/* A link that stays on the page, so a story can press a link row without navigating the test away. */
const StayLink = ({ onClick, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a
    {...props}
    onClick={(event) => {
      event.preventDefault();
      onClick?.(event);
    }}
  />
);

/** A row with children and an `href` is a link to the section's own page that also opens its children: one press goes there and shows its pages. */
export const SectionRowLink: Story = {
  args: {
    linkComponent: StayLink,
    defaultExpanded: true,
    subNav: 'panel',
    sections: [
      {
        items: [
          { key: 'home', icon: 'home', label: 'Home', href: '#home' },
          {
            key: 'sales',
            icon: 'monitoring',
            label: 'Sales',
            href: '#sales',
            children: [
              { key: 'sales-index', label: 'Dashboard', href: '#sales' },
              { key: 'orders', label: 'Orders', href: '#orders' },
            ],
          },
        ],
      },
    ],
    activeKey: 'home',
  },
  parameters: { contentOffset: 280 + 240 },
  play: async ({ canvas, canvasElement }) => {
    const row = canvas.getByRole('link', { name: /Sales/ });
    await expect(row).toHaveAttribute('href', '#sales');
    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(row);
    const panel = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__panel')!;
    await waitFor(() => expect(panel).toHaveClass('ds-app-sidebar__panel--visible'));
    await expect(row).toHaveAttribute('aria-expanded', 'true');
    // A link opens, and pressing it again does not close what it opened.
    await userEvent.click(row);
    await expect(panel).toHaveClass('ds-app-sidebar__panel--visible');
  },
};

/** `placement: 'end'` on a section: it sits at the foot of the rail, above the footer, apart from the pages. */
export const SectionAtEnd: Story = {
  args: {
    defaultExpanded: true,
    subNav: 'panel',
    sections: [
      ...threeLevelSections,
      {
        category: 'Appearance',
        placement: 'end',
        items: [
          { key: 'theme', icon: 'palette', label: 'Theme', value: 'Smoke' },
          { key: 'mode', icon: 'contrast', label: 'Mode', value: 'System' },
        ],
      },
    ],
    activeKey: 'home',
  },
  play: async ({ canvasElement }) => {
    const end = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__nav--end')!;
    const before = end.previousElementSibling as HTMLElement;
    const scroller = end.closest<HTMLElement>('.ds-app-sidebar__top')!;
    // Seated at the foot of the scroll area, with room left between it and the pages above.
    await waitFor(() => expect(Math.round(scroller.getBoundingClientRect().bottom - end.getBoundingClientRect().bottom)).toBeLessThan(40));
    await expect(end.getBoundingClientRect().top - before.getBoundingClientRect().bottom).toBeGreaterThan(100);
  },
};

/** `panelLocked`: the panel follows the current page and stays open, with no collapse control. Another row with children (here a setting's choices) is laid over it with a close control (an X), which gives the page's panel back. */
export const PanelLocked: Story = {
  args: {
    defaultExpanded: true,
    subNav: 'panel',
    panelLocked: true,
    sections: [
      ...threeLevelSections,
      {
        category: 'Appearance',
        items: [
          {
            key: 'mode',
            icon: 'contrast',
            label: 'Mode',
            value: 'System',
            children: [
              { key: 'mode-system', label: 'System', selected: true },
              { key: 'mode-light', label: 'Light' },
              { key: 'mode-dark', label: 'Dark' },
            ],
          },
        ],
      },
    ],
    activeKey: 'reports',
    activeSubKey: 'standard',
  },
  parameters: { contentOffset: 280 + 240 },
  play: async ({ canvas, canvasElement }) => {
    const panel = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__panel')!;
    const inPanel = within(panel);
    await expect(panel).toHaveClass('ds-app-sidebar__panel--visible');
    // The page's panel has no collapse or close control.
    await expect(inPanel.queryByRole('button', { name: /^(Collapse|Close)/ })).toBeNull();
    // The page's own row never closes its panel.
    canvasElement.querySelector<HTMLElement>('[data-panel-source="true"]')!.click();
    await waitFor(() => expect(panel).toHaveClass('ds-app-sidebar__panel--visible'));
    // A setting's row lays its choices over the page's panel, closed with an X.
    await userEvent.click(canvas.getByRole('button', { name: /Mode/ }));
    const close = await inPanel.findByRole('button', { name: 'Close Mode' });
    await expect(inPanel.getByText('Light')).toBeVisible();
    await expect(inPanel.queryByRole('button', { name: /^Collapse/ })).toBeNull();
    await userEvent.click(close);
    await waitFor(() => expect(inPanel.queryByText('Light')).toBeNull());
    await expect(inPanel.queryByRole('button', { name: /^(Collapse|Close)/ })).toBeNull();
  },
};

/** A locked panel on a page with no panel of its own (a top-level page): a setting's row still lays its choices out in the panel, closed with its X. */
export const PanelLockedOnLeafPage: Story = {
  args: {
    ...PanelLocked.args,
    activeKey: 'dashboard',
    activeSubKey: undefined,
    /* A list of choices with one link among them (a theme list's "Make your own") is still choices. */
    sections: [
      ...threeLevelSections,
      {
        category: 'Appearance',
        items: [
          {
            key: 'mode',
            icon: 'contrast',
            label: 'Mode',
            value: 'System',
            children: [
              { key: 'mode-system', label: 'System', selected: true },
              { key: 'mode-light', label: 'Light' },
              { key: 'mode-dark', label: 'Dark' },
              { key: 'mode-more', label: 'More settings', href: '#settings' },
            ],
          },
        ],
      },
    ],
  },
  parameters: PanelLocked.parameters,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('.ds-app-sidebar__panel--visible')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: /Mode/ }));
    const panel = await waitFor(() => {
      const found = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__panel--visible');
      if (!found) throw new Error('no panel');
      return found;
    });
    await expect(within(panel).getByText('Light')).toBeVisible();
    await userEvent.click(within(panel).getByRole('button', { name: 'Close Mode' }));
    await waitFor(() => expect(canvasElement.querySelector('.ds-app-sidebar__panel--visible')).toBeNull());
  },
};

/** `panelCloseLabel` names the X on a setting laid over a locked panel, for a site in another language. */
export const PanelLockedCloseLabel: Story = {
  args: { ...PanelLocked.args, panelCloseLabel: (title: string) => `Fermer ${title}` },
  parameters: PanelLocked.parameters,
  play: async ({ canvas, canvasElement }) => {
    const panel = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__panel')!;
    await userEvent.click(canvas.getByRole('button', { name: /Mode/ }));
    await within(panel).findByRole('button', { name: 'Fermer Mode' });
  },
};

/** `size="compact"`: rows on the 32px step with 20px icons and a smaller
    avatar, AppToolbar's compact size, on a narrower rail: 56px collapsed,
    icons only, and 240px open. */
export const Compact: Story = {
  args: { defaultExpanded: true, subNav: 'accordion', size: 'compact', activeKey: 'dashboard' },
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__btn');
    await expect(row).not.toBeNull();
    await expect(Math.round(row!.getBoundingClientRect().height)).toBe(32);
    // The compact rail is narrower open: 240px rather than 280.
    const rail = canvasElement.querySelector<HTMLElement>('nav.ds-app-sidebar');
    await waitFor(() => expect(Math.round(rail!.getBoundingClientRect().width)).toBe(240));
  },
};

/** `loading`: the rows as placeholders in their own seats, so the rail is its final width and nothing moves when the rows arrive. */
export const Loading: Story = {
  args: { defaultExpanded: true, subNav: 'accordion', loading: true },
  play: async ({ canvas, canvasElement }) => {
    const rail = canvasElement.querySelector<HTMLElement>('nav.ds-app-sidebar')!;
    await expect(rail).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getAllByRole('status', { name: 'Loading' })).toHaveLength(1);
    const row = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__btn--skeleton')!;
    await expect(Math.round(row.getBoundingClientRect().height)).toBe(40);
    await waitFor(() => expect(Math.round(rail.getBoundingClientRect().width)).toBe(280));
  },
};

/** Compact and loading: the placeholders on the compact rail, 32px rows and 20px dots. */
export const LoadingCompact: Story = {
  args: { defaultExpanded: true, subNav: 'accordion', size: 'compact', loading: true },
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__btn--skeleton')!;
    await expect(Math.round(row.getBoundingClientRect().height)).toBe(32);
    const dot = row.querySelector<HTMLElement>('.ds-skeleton')!;
    await expect(Math.round(dot.getBoundingClientRect().width)).toBe(20);
    const rail = canvasElement.querySelector<HTMLElement>('nav.ds-app-sidebar')!;
    await waitFor(() => expect(Math.round(rail.getBoundingClientRect().width)).toBe(240));
  },
};

/** Compact, collapsed: the 56px rail, the hover pill a circle on its axis. */
export const CompactCollapsed: Story = {
  args: { defaultExpanded: false, subNav: 'accordion', size: 'compact', activeKey: 'dashboard' },
};

/** Compact in panel mode, open: the labelled rail's rows on the 32px step. */
export const CompactPanelModeExpanded: Story = {
  args: { ...PanelModeExpanded.args, size: 'compact' },
  parameters: { contentOffset: 280 + 240 },
};

/** Both cards float: the side panel joins the rail as a second card. */
export const PanelModeFloating: Story = {
  args: {
    defaultExpanded: false,
    layout: 'floating',
    subNav: 'panel',
    sections: threeLevelSections,
    activeKey: 'reports',
    activeSubKey: 'kpis',
  },
  parameters: { contentOffset: 20 + 80 + 12 + 240 + 20 },
};

/** Inset: the side panel continues the rail on the shell colour, a divider
    between them, and the content surface starts beyond both. */
export const PanelModeInset: Story = {
  args: {
    defaultExpanded: false,
    layout: 'inset',
    subNav: 'panel',
    sections: threeLevelSections,
    activeKey: 'reports',
    activeSubKey: 'kpis',
  },
  parameters: { contentOffset: 80 + 240 },
};

/** The row feeding the panel toggles it, and the panel's own collapse
    control closes it too; a closed panel is inert. */
export const PanelBehaviour: Story = {
  args: {
    defaultExpanded: true,
    sections: threeLevelSections,
    activeKey: 'reports',
    activeSubKey: 'planning',
    activeTertiaryKey: 'budgets',
  },
  parameters: { contentOffset: 280 + 240 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const source = canvas.getByRole('button', { name: 'Financial planning' });
    const panel = canvasElement.querySelector('.ds-app-sidebar__panel');
    await expect(source).toHaveAttribute('aria-expanded', 'true');
    await expect(panel).not.toHaveAttribute('inert');

    await userEvent.click(source);
    await expect(source).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toHaveAttribute('inert');

    await userEvent.click(source);
    await expect(source).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Collapse Financial planning' }));
    await expect(source).toHaveAttribute('aria-expanded', 'false');

    // Rest in the open state the snapshot expects.
    await userEvent.click(source);
    await expect(source).toHaveAttribute('aria-expanded', 'true');
  },
};

/** `collapsibleSections` lets the reader fold each titled section under
    its heading: the heading becomes a toggle with a chevron, every section
    starts open, and a folded section's rows glide shut and go inert. Off by
    default, where the headings stay plain labels. */
export const CollapsibleSections: Story = {
  args: {
    defaultExpanded: true,
    collapsibleSections: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = canvas.getByRole('button', { name: 'Design' });
    const panel = canvasElement.ownerDocument.getElementById(heading.getAttribute('aria-controls') ?? '');
    await expect(heading).toHaveAttribute('aria-expanded', 'true');
    await expect(panel).not.toHaveAttribute('inert');

    await userEvent.click(heading);
    await expect(heading).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toHaveAttribute('inert');

    // Rest open, as the snapshot expects.
    await userEvent.click(heading);
    await expect(heading).toHaveAttribute('aria-expanded', 'true');
  },
};

/** `fixed={false}` lays the rail out in its parent instead of fixing
    it to the viewport: here a bordered 720 x 480 frame, a flex row with the
    rail as its first item. The rail runs the frame's height, the side panel
    opens beside it inside the frame, and the content gives way to both. */
export const Contained: Story = {
  args: {
    fixed: false,
    layout: 'inset',
    defaultExpanded: true,
    sections: threeLevelSections,
    activeKey: 'reports',
    activeSubKey: 'planning',
    activeTertiaryKey: 'budgets',
  },
  parameters: { ownFrame: true, layout: 'centered' },
  render: (args) => (
    <div
      data-testid="frame"
      style={{
        display: 'flex',
        width: 720,
        height: 480,
        boxSizing: 'border-box',
        overflow: 'hidden',
        border: 'var(--border-025) solid var(--color-bg-container-border)',
        borderRadius: 'var(--radius-600)',
        background: 'var(--color-bg-app-shell)',
        color: 'var(--color-text-primary)',
      }}
    >
      <AppSidebar {...args} />
      <div style={{ flex: 1, minWidth: 0, padding: 'var(--padding-1000)', overflow: 'auto' }}>
        <h1 style={{ margin: 0 }}>Page content</h1>
        <p style={{ color: 'var(--color-text-secondary)' }}>Content beside the contained rail.</p>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector<HTMLElement>('[data-testid="frame"]')!;
    const rail = frame.querySelector<HTMLElement>('.ds-app-sidebar')!;
    const panel = frame.querySelector<HTMLElement>('.ds-app-sidebar__panel')!;
    const outer = frame.getBoundingClientRect();
    const border = parseFloat(getComputedStyle(frame).borderTopWidth);
    // The rail starts at the frame's inner corner and runs its height.
    await waitFor(() => {
      const box = rail.getBoundingClientRect();
      expect(Math.round(box.top)).toBe(Math.round(outer.top + border));
      expect(Math.round(box.left)).toBe(Math.round(outer.left + border));
      expect(Math.round(box.height)).toBe(Math.round(outer.height - border * 2));
    });
    // The open panel sits beside the rail, inside the frame.
    await waitFor(() => {
      const railBox = rail.getBoundingClientRect();
      const panelBox = panel.getBoundingClientRect();
      expect(Math.round(panelBox.left)).toBe(Math.round(railBox.right));
      expect(panelBox.bottom).toBeLessThanOrEqual(outer.bottom);
    });
  },
};

/* ---- Unique content in the shared rail ---- */

const CONTENT_SECTIONS = [
  { items: [{ key: 'new', icon: 'edit_square', label: 'New chat', keys: 'mod+shift+o' }] },
  {
    category: 'Projects',
    action: { label: 'New project', icon: 'add', onClick: () => {} },
    items: [
      { key: 'atlas-app', label: 'Atlas app', pixelAvatar: 'atlas-app' },
      { key: 'atlas-docs', label: 'Atlas docs', pixelAvatar: 'atlas-docs' },
    ],
  },
  {
    category: 'History',
    items: [],
    content: (
      <ul data-testid="history" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        <li style={{ padding: 'var(--padding-200) var(--padding-300)' }}>Rework the onboarding flow</li>
        <li style={{ padding: 'var(--padding-200) var(--padding-300)' }}>Speed up the search index</li>
      </ul>
    ),
  },
];

/** A section's `content` carries the rail's own content after its rows (a
    chat's history), and its `action` puts a button on the heading. An item's
    `keys` draws a shortcut hint at the row's end. Collapsed, the rail folds
    the content away. */
export const WithContentSection: Story = {
  args: { defaultExpanded: true, sections: CONTENT_SECTIONS },
  parameters: { contentOffset: 280 },
  render: (args) => (
    <div style={{ display: 'flex', height: 560 }}>
      <AppSidebar {...args} fixed={false} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('history')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'New project' })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Collapse sidebar' }));
    const content = canvasElement.querySelector('.ds-app-sidebar__section-content')!;
    await waitFor(() => expect(content).toHaveAttribute('inert'));
    // Collapsed, the logo and the toggle both expand; press the toggle.
    await userEvent.click(canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__toggle')!);
    await waitFor(() => expect(content).not.toHaveAttribute('inert'));
  },
};

/** `responsive="drawer"` with a controlled drawer: the host opens it, focus
    moves inside and stays there, and Escape closes it without reaching a
    parent that closes on Escape, with focus back on the opener. */
export const HostDrawer: Story = {
  args: { sections: CONTENT_SECTIONS },
  parameters: { contentOffset: 0 },
  render: function Render(args) {
    const [open, setOpen] = React.useState(false);
    const [parentHeard, setParentHeard] = React.useState(false);
    return (
      <div
        data-testid="host"
        data-parent-heard={parentHeard || undefined}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !event.defaultPrevented) setParentHeard(true);
        }}
        style={{ display: 'flex', flexDirection: 'column', width: 420, height: 560 }}
      >
        <button type="button" onClick={() => setOpen(true)}>
          Open history
        </button>
        <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
          <AppSidebar {...args} fixed={false} responsive="drawer" showMobileTrigger={false} drawerOpen={open} onDrawerOpenChange={setOpen} />
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole('button', { name: 'Open history' });
    await userEvent.click(opener);
    const nav = canvasElement.querySelector('.ds-app-sidebar') as HTMLElement;
    await waitFor(() => expect(nav).toHaveClass('ds-app-sidebar--mobile-open'));
    await waitFor(() => expect(nav.contains(document.activeElement)).toBe(true));
    for (let step = 0; step < 6; step += 1) {
      await userEvent.tab();
      await expect(nav.contains(document.activeElement)).toBe(true);
    }
    // A tooltip may hold the first Escape (one press, one layer), so press
    // again only once the first has settled and the drawer is still open.
    await userEvent.keyboard('{Escape}');
    try {
      await waitFor(() => expect(nav).not.toHaveClass('ds-app-sidebar--mobile-open'), { timeout: 400 });
    } catch {
      await userEvent.keyboard('{Escape}');
    }
    await waitFor(() => expect(nav).not.toHaveClass('ds-app-sidebar--mobile-open'));
    await expect(canvas.getByTestId('host')).not.toHaveAttribute('data-parent-heard');
    await waitFor(() => expect(opener).toHaveFocus());
  },
};

/** `responsive="container"` decides the form by the parent's width: in a
    700px frame the rail is the drawer form, and its built-in trigger opens
    it inside the frame. */
export const ContainerResponsive: Story = {
  args: { defaultExpanded: true, sections: CONTENT_SECTIONS },
  parameters: { contentOffset: 0 },
  render: (args) => (
    <div style={{ display: 'flex', width: 700, height: 520, border: '1px solid var(--color-bg-container-border)' }}>
      <AppSidebar {...args} fixed={false} responsive="container" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const nav = canvasElement.querySelector('.ds-app-sidebar') as HTMLElement;
    await waitFor(() => expect(nav).toHaveClass('ds-app-sidebar--drawer-form'));
    const trigger = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__mobile-trigger')!;
    await userEvent.click(trigger);
    await waitFor(() => expect(nav).toHaveClass('ds-app-sidebar--mobile-open'));
    await userEvent.click(within(nav).getByRole('button', { name: 'Close navigation' }));
    await waitFor(() => expect(nav).not.toHaveClass('ds-app-sidebar--mobile-open'));
  },
};

/** `foldForPanel` folds the expanded rail to its icon form when the side
    panel opens in a parent too narrow for the rail, the panel and a
    readable column. */
export const FoldForPanel: Story = {
  args: { defaultExpanded: true, subNav: 'panel', sections: threeLevelSections, foldForPanel: true, defaultPanelOpen: false },
  parameters: { contentOffset: 0 },
  render: (args) => (
    <div style={{ display: 'flex', width: 900, height: 560 }}>
      <AppSidebar {...args} fixed={false} responsive="rail" />
      <div style={{ flex: 1 }} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvasElement.querySelector('.ds-app-sidebar') as HTMLElement;
    await expect(nav).toHaveClass('ds-app-sidebar--expanded');
    await userEvent.click(canvas.getByRole('button', { name: /Reports/ }));
    await waitFor(() => expect(nav).not.toHaveClass('ds-app-sidebar--expanded'));
  },
};

const sampleTabs = [
  {
    key: 'banking',
    label: 'Banking',
    icon: 'account_balance',
    sections: [
      {
        items: [
          { key: 'home', icon: 'home', label: 'Home' },
          { key: 'transactions', icon: 'receipt_long', label: 'Transactions' },
          { key: 'cards', icon: 'credit_card', label: 'Cards' },
        ],
      },
    ],
  },
  {
    key: 'payroll',
    label: 'Payroll',
    icon: 'group',
    sections: [
      {
        items: [
          { key: 'overview', icon: 'space_dashboard', label: 'Overview' },
          { key: 'people', icon: 'group', label: 'People' },
          { key: 'run', icon: 'play_circle', label: 'Run payroll' },
        ],
      },
    ],
  },
  {
    key: 'books',
    label: 'Books',
    icon: 'menu_book',
    sections: [
      {
        items: [
          { key: 'ledger', icon: 'description', label: 'General ledger' },
          { key: 'reconcile', icon: 'rule', label: 'Reconciliation' },
        ],
      },
    ],
  },
];

/** Shared sections follow every tab's own. */
const sharedSections = [
  {
    category: 'Account',
    items: [
      { key: 'settings', icon: 'settings', label: 'Settings' },
      { key: 'help', icon: 'help', label: 'Help & Support' },
    ],
  },
];

/** Top tabs: each tab is a part of the product with a nav of its own. The
    strip sits above the top slot, the selected tab wears its icon, and
    picking a tab swaps the nav, sliding it in from the tab's side;
    `onTabChange` reports which way, for the page to follow. `sections`
    become the shared sections under every tab's own. */
export const Tabs: Story = {
  args: {
    tabs: sampleTabs,
    sections: sharedSections,
    activeKey: 'home',
    onTabChange: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const strip = canvas.getByRole('tablist', { name: 'Areas' });
    await expect(within(strip).getByRole('tab', { name: /Banking/ })).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getAllByText('Transactions')[0]).toBeVisible();
    await userEvent.click(within(strip).getByRole('tab', { name: /Books/ }));
    await expect(args.onTabChange).toHaveBeenCalledWith('books', { direction: 'forward' });
    await waitFor(() => expect(canvas.getAllByText('General ledger')[0]).toBeVisible());
    // The shared sections stay under the new tab's own.
    await expect(canvas.getAllByText('Settings')[0]).toBeVisible();
    // The outgoing copy is gone once the slide ends, and nothing is doubled.
    await waitFor(() => expect(canvasElement.querySelector('.ds-app-sidebar__sections--tab-out')).toBeNull());
    await userEvent.click(within(strip).getByRole('tab', { name: /Banking/ }));
    await expect(args.onTabChange).toHaveBeenLastCalledWith('banking', { direction: 'back' });
  },
};

/** Two tabs, labels alone: `showTabIcon={false}` drops the selected tab's icon. */
export const TabsWithoutIcons: Story = {
  args: {
    tabs: sampleTabs.slice(0, 2),
    showTabIcon: false,
    activeKey: 'home',
  },
};

/** On the collapsed rail the strip becomes one circle on the rail's axis,
    the selected tab's icon, which steps to the next tab. Its name comes
    from `tabsCycleLabel`, here in another language. */
export const TabsCollapsed: Story = {
  args: {
    tabs: sampleTabs,
    sections: sharedSections,
    defaultExpanded: false,
    activeKey: 'home',
    tabsCycleLabel: (current, next) => `${current}, weiter zu ${next}`,
  },
  play: async ({ canvasElement }) => {
    const circle = canvasElement.querySelector('.ds-app-sidebar__tabs-strip--collapsed button') as HTMLButtonElement;
    await expect(circle).toHaveAttribute('aria-label', 'Banking, weiter zu Payroll');
    await userEvent.click(circle);
    await waitFor(() => expect(within(canvasElement).getAllByText('Overview')[0]).toBeInTheDocument());
  },
};

/** The strip fits the rail without spilling, three tabs with the selected
    one's icon, at both densities (the compact rail is narrower). */
const tabsFit = async (canvasElement: HTMLElement) => {
  const strip = canvasElement.querySelector('.ds-app-sidebar__tabs-strip .ds-segmented-control') as HTMLElement;
  await waitFor(() => expect(strip.scrollWidth).toBeLessThanOrEqual(strip.clientWidth + 1));
  // Every label shows whole: none is cut to an ellipsis.
  for (const label of Array.from(strip.querySelectorAll('.ds-segmented-control__segment .ds-segmented-control__label')) as HTMLElement[]) {
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
  }
  const rail = canvasElement.querySelector('.ds-app-sidebar') as HTMLElement;
  await expect(strip.getBoundingClientRect().right).toBeLessThanOrEqual(rail.getBoundingClientRect().right);
};

export const TabsFitDefault: Story = {
  args: { tabs: sampleTabs, activeKey: 'home' },
  play: async ({ canvasElement }) => tabsFit(canvasElement),
};

/** The compact density: the narrower rail still holds three tabs. */
export const TabsCompact: Story = {
  args: { tabs: sampleTabs, sections: sharedSections, size: 'compact', activeKey: 'home' },
  parameters: { contentOffset: 240 },
  play: async ({ canvasElement }) => tabsFit(canvasElement),
};

/** Compact and collapsed: the circle sits on the compact rail's axis. */
export const TabsCompactCollapsed: Story = {
  args: { tabs: sampleTabs, size: 'compact', defaultExpanded: false, activeKey: 'home' },
  play: async ({ canvasElement }) => {
    const circle = canvasElement.querySelector('.ds-app-sidebar__tabs-strip--collapsed button') as HTMLElement;
    const rail = canvasElement.querySelector('.ds-app-sidebar') as HTMLElement;
    const c = circle.getBoundingClientRect();
    const r = rail.getBoundingClientRect();
    await expect(Math.abs(c.left + c.width / 2 - (r.left + r.width / 2))).toBeLessThan(2);
  },
};

/** Settings picked in place (`subNav: 'menu'`): each row opens its choices as a dropdown at the row's width, and the account (`profile.actions`) is a switcher card like a top-slot switcher's, its commands in its panel. On the collapsed rail the menus open beside the row; the drawer drills in. */
export const MenuRowsAndAccount: Story = {
  args: {
    layout: 'inset',
    subNav: 'panel',
    sections: [
      ...sampleSections,
      {
        category: 'Appearance',
        placement: 'end',
        items: [
          {
            key: 'mode',
            label: 'Mode',
            icon: 'contrast',
            value: 'System',
            subNav: 'menu',
            children: [
              { key: 'mode-system', label: 'System', selected: true },
              { key: 'mode-light', label: 'Light', selected: false },
              { key: 'mode-dark', label: 'Dark', selected: false },
            ],
          },
        ],
      },
    ],
    profile: {
      ...sampleProfile,
      actions: [
        { id: 'settings', label: 'Account settings', icon: 'manage_accounts', onSelect: () => {} },
        { id: 'sign-out', label: 'Log out', icon: 'logout', destructive: true, onSelect: () => {} },
      ],
    },
  },
  play: async ({ canvas, canvasElement }) => {
    const row = canvas.getByRole('button', { name: /Mode/ });
    await userEvent.click(row);
    const body = within(canvasElement.ownerDocument.body);
    const dark = await body.findByRole('menuitemradio', { name: /Dark/ });
    await waitFor(() => expect(dark).toBeVisible());
    // The menu is the row's own width.
    const panel = dark.closest<HTMLElement>('.ds-dropdown-menu__panel')!;
    await waitFor(() => expect(Math.round(panel.getBoundingClientRect().width)).toBe(Math.round(row.getBoundingClientRect().width)));
    await userEvent.keyboard('{Escape}');
    await expect(canvasElement.querySelector('.ds-app-sidebar__profile-switcher .ds-entity-switcher__trigger')).not.toBeNull();
  },
};

/** A setting that does not apply right now (`disabled`): the row keeps its place and its `value` says why, and its menu does not open. */
export const DisabledRow: Story = {
  args: {
    sections: [
      ...sampleSections,
      {
        category: 'Appearance',
        placement: 'end',
        items: [
          {
            key: 'background',
            label: 'Background',
            icon: 'wallpaper',
            value: 'Dark only',
            subNav: 'menu',
            disabled: true,
            children: [{ key: 'background-none', label: 'None', selected: true }],
          },
        ],
      },
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    const row = canvas.getByRole('button', { name: /Background/ });
    await expect(row).toBeDisabled();
    await userEvent.click(row, { pointerEventsCheck: 0 });
    await expect(within(canvasElement.ownerDocument.body).queryByRole('menuitemradio')).toBeNull();
  },
};

/** An item's `avatar` draws a person in the icon seat, held to the glyph's
    own box at either size, so a row for a person lines up with the rows for
    places above it and their labels start on one edge. */
export const WithPeople: Story = {
  args: {
    defaultExpanded: true,
    sections: [
      { items: [{ key: 'home', icon: 'home', label: 'Home' }, { key: 'accounts', icon: 'account_balance', label: 'Accounts' }] },
      {
        category: 'People',
        items: ['Ada Marsh', 'Ben Okoro', 'Cleo Vance'].map((name) => ({ key: name, label: name.split(' ')[0], avatar: <Avatar name={name} size="sm" round /> })),
      },
    ],
  },
  parameters: { contentOffset: 280 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const glyph = canvasElement.querySelector('.ds-app-sidebar__btn-icon.material-symbols-rounded')!.getBoundingClientRect();
    const person = canvasElement.querySelector('.ds-app-sidebar__person')!.getBoundingClientRect();
    /* The same box as a glyph: as wide, as tall, and starting on the same edge. */
    await expect(Math.round(person.width)).toBe(Math.round(glyph.width));
    await expect(Math.round(person.height)).toBe(Math.round(glyph.height));
    await expect(Math.round(person.left)).toBe(Math.round(glyph.left));
    await expect(canvas.getByRole('button', { name: 'Ada' })).toBeVisible();
  },
};
