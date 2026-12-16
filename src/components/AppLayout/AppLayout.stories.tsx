import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { AppLayout } from './AppLayout';
import { AppToolbar } from '../AppToolbar/AppToolbar';
import { Breadcrumb } from '../Breadcrumb/Breadcrumb';
import { DropdownMenu, type DropdownMenuEntry } from '../DropdownMenu/DropdownMenu';
import { IconButton } from '../IconButton/IconButton';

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
  title: 'Components/AppLayout',
  component: AppLayout,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
  argTypes: {
    defaultExpanded: { control: 'boolean' },
    layout: { control: 'inline-radio', options: ['flush', 'floating', 'inset'] },
    size: { control: 'inline-radio', options: ['default', 'compact'] },
    activeKey: { control: 'text' },
    activeSubKey: { control: 'text' },
    logoText: { control: 'text' },
  },
  args: {
    sections: sampleSections,
    profile: sampleProfile,
    activeKey: 'dashboard',
    logoText: 'Northlight',
    defaultExpanded: true,
  },
} satisfies Meta<typeof AppLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The defaults: the inset layout and the sidebar's panel mode, as the templates draw it. */
export const Default: Story = {
  args: {
    children: (
      <div>
        <h1 style={{ fontSize: 40, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 8 }}>
          Dashboard
        </h1>
        <p style={{ fontSize: 16, color: 'var(--color-text-tertiary)', maxWidth: 640 }}>
          This is the AppLayout template with a collapsible sidebar and centred content area.
          Click the collapse button in the sidebar to toggle between expanded and collapsed states.
        </p>
      </div>
    ),
  },
};

export const CollapsedByDefault: Story = {
  args: {
    defaultExpanded: false,
    children: (
      <div>
        <h1 style={{ fontSize: 40, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 8 }}>
          Dashboard
        </h1>
        <p style={{ fontSize: 16, color: 'var(--color-text-tertiary)', maxWidth: 640 }}>
          Sidebar starts collapsed. Click the sidebar to expand it.
        </p>
      </div>
    ),
  },
};

/** The rail floats as a card of the app surface; the content stays centred on the crisp surface. */
export const Floating: Story = {
  args: {
    layout: 'floating',
    children: (
      <div>
        <h1 style={{ fontSize: 40, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 8 }}>
          Dashboard
        </h1>
        <p style={{ fontSize: 16, color: 'var(--color-text-tertiary)', maxWidth: 640 }}>
          The rail floats off the viewport edges as a card of the app surface, and the content stays centred beside it on the crisp surface.
        </p>
      </div>
    ),
  },
};

/** The rail runs flush on the shell colour and the content sits in a
    surface inset from the other edges, scrolling inside itself, centred at
    the contained width like every mode. */
export const Inset: Story = {
  args: {
    layout: 'inset',
    children: (
      <div>
        <h1 style={{ fontSize: 40, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 8 }}>
          Dashboard
        </h1>
        <p style={{ fontSize: 16, color: 'var(--color-text-tertiary)', maxWidth: 640 }}>
          The rail sits flush on the shell colour, and the content sits in a raised surface that scrolls on its own.
        </p>
      </div>
    ),
  },
};

/** Any mode at full width: the width is its own choice, apart from the mode. */
export const InsetFullWidth: Story = {
  args: { ...Inset.args, layout: 'inset', width: 'full' },
};

/** `layout="flush"`: the rail edge to edge on the shell colour behind a hairline, the content crisp beside it, nothing raised. */
export const Flush: Story = {
  args: { ...Default.args, layout: 'flush' },
};

/** Flush at full width. */
export const FlushFullWidth: Story = {
  args: { ...Default.args, layout: 'flush', width: 'full' },
};

/** `sidebarProps` passes the rest of the rail's options through, so an app
    on AppLayout has the same rail as the templates: here its sections fold
    from a chevron at each heading, and a full-width action sits under the
    profile. */
export const WithSidebarProps: Story = {
  args: {
    sidebarProps: {
      collapsibleSections: true,
      footerAction: (
        <button type="button" style={{ width: '100%', height: 40, borderRadius: 999 }}>
          Upgrade plan
        </button>
      ),
    },
    children: (
      <div>
        <h1 style={{ fontSize: 40, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 8 }}>
          Dashboard
        </h1>
      </div>
    ),
  },
  play: async ({ canvasElement }) => {
    const fold = canvasElement.querySelector<HTMLButtonElement>('.ds-app-sidebar__fold');
    await expect(fold).not.toBeNull();
    await userEvent.click(fold!);
    await waitFor(() => expect(fold).toHaveAttribute('aria-expanded', 'false'));
    // Rest open, as the snapshot expects.
    await userEvent.click(fold!);
    await waitFor(() => expect(fold).toHaveAttribute('aria-expanded', 'true'));
    await expect(canvasElement.querySelector('.ds-app-sidebar__footer-action')).not.toBeNull();
  },
};

/** The bar a working app keeps above its page, an AppToolbar. */
const sampleToolbar = (
  <AppToolbar
    onSearch={() => {}}
    actions={[
      { id: 'notifications', icon: 'notifications', label: 'Notifications', badge: 3 },
      { id: 'help', icon: 'help', label: 'Help' },
    ]}
    onChat={() => {}}
  />
);

/** Rows enough to scroll, so the pinned bar shows what passes under it. */
const longContent = (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--gap-500)' }}>
    <h1 style={{ fontSize: 40, fontWeight: 700, color: 'var(--color-text-primary)' }}>Dashboard</h1>
    <a href="#reports">All reports</a>
    {Array.from({ length: 16 }, (_, index) => (
      <p key={index} style={{ fontSize: 16, color: 'var(--color-text-tertiary)', maxWidth: 640 }}>
        Row {index + 1}. The toolbar stays pinned at the top of the content column while this scrolls under it.
      </p>
    ))}
  </div>
);

/** `toolbar` seats a bar at the top of the page, held while the content
    scrolls. Inset, the default, runs it across the whole raised surface as
    glass over the page: the scroller runs on under it, its content padded
    clear of the bar's line at rest; floating keeps it pinned in the column. */
export const WithToolbar: Story = {
  args: { toolbar: sampleToolbar, children: longContent },
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-layout__toolbar');
    await expect(bar).not.toBeNull();
    // The bar stands in the surface, outside the scroller, which runs on
    // under it (the glass chrome) with its content clear of the bar's line
    // at rest.
    await expect(bar!.parentElement).toHaveClass('ds-app-layout__surface');
    const scroller = canvasElement.querySelector<HTMLElement>('.ds-app-layout__scroller')!;
    await expect(scroller.contains(bar)).toBe(false);
    const content = scroller.firstElementChild as HTMLElement;
    await expect(content.getBoundingClientRect().top).toBeGreaterThanOrEqual(bar!.getBoundingClientRect().bottom - 1);
  },
};

/** `glass={false}`: the bar and an open side panel solid, on the mode's own
    surface, with no blur of the page under them. */
export const SolidChrome: Story = {
  args: { toolbar: sampleToolbar, children: longContent, glass: false },
  play: async ({ canvasElement }) => {
    const layout = canvasElement.querySelector<HTMLElement>('.ds-app-layout')!;
    await expect(layout).toHaveClass('ds-app-layout--solid');
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-layout__toolbar')!;
    const surface = bar.parentElement!;
    await expect(getComputedStyle(surface, '::before').backdropFilter).toBe('none');
  },
};

/** The toolbar in the flush layout, which lifts it out of the content
    column into an app bar: a band above the page on the rail's brand line,
    held still as the page scrolls. */
export const WithToolbarFlush: Story = {
  args: { ...WithToolbar.args, layout: 'flush' },
};

/** The flush app bar beside an open side panel: the rail's brand row, the
    panel's title and the bar share one line, with one hairline under all
    three, and the panel's rows start a padding step under it, where the
    rail's do. Below the mobile breakpoint the bar goes back into the page. */
export const FlushAppBar: Story = {
  args: {
    ...WithToolbar.args,
    layout: 'flush',
    activeKey: 'components',
    activeSubKey: 'buttons',
    sidebarProps: { defaultPanelOpen: true },
  },
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-layout__app-bar');
    await expect(bar).not.toBeNull();
    await expect(getComputedStyle(bar!).position).toBe('fixed');
    // The bar left the content column: there is no in-page toolbar.
    await expect(canvasElement.querySelector('.ds-app-layout__toolbar')).toBeNull();
    const panel = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__panel--visible');
    await expect(panel).not.toBeNull();
    // The band starts at the side panel's far edge.
    await waitFor(() =>
      expect(Math.round(bar!.getBoundingClientRect().left)).toBe(Math.round(panel!.getBoundingClientRect().right)),
    );
  },
};

/** The toolbar in the inset layout beside an open side panel: the bar keeps
    its padding inside the raised surface, the rail's brand row and the
    panel's title come down to centre on its controls, and one hairline runs
    at the bar's foot across the rail, the panel and the surface. */
export const InsetBar: Story = {
  args: {
    ...WithToolbar.args,
    layout: 'inset',
    activeKey: 'components',
    activeSubKey: 'buttons',
    sidebarProps: { defaultPanelOpen: true },
  },
  play: async ({ canvasElement }) => {
    const layout = canvasElement.querySelector<HTMLElement>('.ds-app-layout')!;
    await expect(layout).toHaveClass('ds-app-layout--inset-bar');
    const middle = (el: Element) => {
      const box = el.getBoundingClientRect();
      return box.top + box.height / 2;
    };
    const logo = canvasElement.querySelector('.ds-app-sidebar__logo')!;
    const title = canvasElement.querySelector('.ds-sub-nav-panel__header')!;
    const control = canvasElement.querySelector('.ds-app-layout__toolbar .ds-app-toolbar')!;
    // The three rows share one centre line.
    await waitFor(() => expect(Math.abs(middle(logo) - middle(control))).toBeLessThan(1.5));
    await expect(Math.abs(middle(title) - middle(control))).toBeLessThan(1.5);
    // The hairline is painted on the rail and at the bar's foot in the surface.
    const rail = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar')!;
    await expect(getComputedStyle(rail).backgroundImage).toContain('gradient');
    const surface = canvasElement.querySelector<HTMLElement>('.ds-app-layout__surface')!;
    await expect(getComputedStyle(surface, '::after').backgroundImage).toContain('gradient');
  },
};

/** The flush band over a narrow page: the band runs wider than the page, but
    the bar answers to the page's content column, so beside a trail the search
    folds to its icon as it would in a bar seated in that column. */
export const FlushBarOverNarrowPage: Story = {
  args: {
    layout: 'flush',
    children: longContent,
    style: { '--ds-shell-contained-width': '960px' } as React.CSSProperties,
    toolbar: (
      <AppToolbar
        leading={<Breadcrumb items={[{ label: 'Larkspur', href: '#' }, { label: 'Sales', href: '#' }, { label: 'Orders' }]} />}
        searchPlacement="center"
        onSearch={() => {}}
        actions={[{ id: 'help', icon: 'help', label: 'Help' }]}
        onChat={() => {}}
      />
    ),
  },
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-layout__app-bar .ds-app-toolbar')!;
    const column = canvasElement.querySelector<HTMLElement>('.ds-app-layout__content')!;
    // Only meaningful while the page column is the narrower of the two.
    if (column.clientWidth < bar.clientWidth && column.clientWidth < 1080) {
      await waitFor(() => expect(bar.dataset.searchFit).toBe('icon'));
    }
  },
};

/** `height="viewport"`: the shell holds the window's height and the page never scrolls; the content's last child (a board whose panes scroll themselves) grows into the height the mode leaves. */
export const HeightViewport: Story = {
  args: {
    layout: 'flush',
    height: 'viewport',
    toolbar: sampleToolbar,
    children: (
      <div
        data-testid="board"
        style={{
          display: 'grid',
          gridTemplateColumns: '240px 1fr',
          gap: 16,
          minHeight: 0,
        }}
      >
        <div
          role="region"
          aria-label="Calendars"
          tabIndex={0}
          style={{ overflow: 'auto', border: '1px solid var(--color-bg-container-border)', borderRadius: 'var(--radius-400)' }}
        >
          {Array.from({ length: 40 }, (_, i) => (
            <p key={i} style={{ padding: '8px 12px', margin: 0, color: 'var(--color-text-secondary)' }}>Calendar {i + 1}</p>
          ))}
        </div>
        <div style={{ border: '1px solid var(--color-bg-container-border)', borderRadius: 'var(--radius-400)' }} />
      </div>
    ),
  },
  play: async ({ canvasElement }) => {
    const layout = canvasElement.querySelector<HTMLElement>('.ds-app-layout')!;
    await expect(layout).toHaveClass('ds-app-layout--height-viewport');
    const board = canvasElement.querySelector<HTMLElement>('[data-testid="board"]')!;
    // The board reaches the foot of the window, and nothing below it scrolls the page.
    await waitFor(() => expect(Math.abs(board.getBoundingClientRect().bottom - window.innerHeight)).toBeLessThan(80));
    await expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight + 1);
  },
};

/** The toolbar in the floating layout, beside the floating rail: the one
    layout whose bar runs at the content's width, in the content column. */
export const WithToolbarFloating: Story = {
  args: { ...WithToolbar.args, layout: 'floating' },
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-layout__toolbar');
    await expect(bar!.parentElement).toHaveClass('ds-app-layout__content');
  },
};

/** `size="compact"` draws the rail and the bar at one density: the toolbar
    in the slot is given no size of its own and takes the layout's, so the
    two are always in step. */
export const Compact: Story = {
  args: { ...WithToolbar.args, size: 'compact' },
  // The rail's footer carries the Layout menu as the site header draws
  // it: a round trigger wearing the current pick's icon, a menu of choices
  // with a line on each and a check on the current one. Here it holds the
  // width (the header's Contained and Full width) and, as an experiment,
  // the density: the rail and the bar follow it together.
  render: function Render(args) {
    const [size, setSize] = React.useState(args.size ?? 'default');
    const [width, setWidth] = React.useState(args.width ?? 'contained');
    const items: DropdownMenuEntry[] = [
      {
        type: 'group',
        label: 'Width',
        items: [
          {
            label: 'Contained',
            description: 'Centred on the page, the sidebar beside it',
            icon: 'width_normal',
            selected: width === 'contained',
            onClick: () => setWidth('contained'),
          },
          {
            label: 'Full width',
            description: 'Edge to edge, the whole width the rail leaves',
            icon: 'width_full',
            selected: width === 'full',
            onClick: () => setWidth('full'),
          },
        ],
      },
      { type: 'separator' },
      {
        type: 'group',
        label: 'Density',
        items: [
          {
            label: 'Default',
            description: 'Rows and controls at 40px',
            icon: 'density_medium',
            selected: size === 'default',
            onClick: () => setSize('default'),
          },
          {
            label: 'Compact',
            description: 'Rows and controls at 32px, a narrower rail',
            icon: 'density_small',
            selected: size === 'compact',
            onClick: () => setSize('compact'),
          },
        ],
      },
    ];
    const menu = (
      <DropdownMenu
        size={size}
        align="start"
        items={items}
        trigger={
          <IconButton
            icon={width === 'full' ? 'width_full' : 'width_normal'}
            label={`Layout: ${width === 'full' ? 'Full width' : 'Contained'}, ${size === 'compact' ? 'Compact' : 'Default'}`}
            variant="tertiary"
            size={size}
          />
        }
      />
    );
    return (
      <AppLayout
        {...args}
        size={size}
        width={width}
        sidebarProps={{ ...args.sidebarProps, footerSlot: menu, collapsedFooterSlot: menu }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector<HTMLElement>('.ds-app-sidebar__btn');
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar');
    await expect(canvasElement.querySelector('.ds-app-sidebar')).toHaveClass('ds-app-sidebar--compact');
    await expect(bar).toHaveClass('ds-app-toolbar--compact');
    const control = bar!.querySelector<HTMLElement>('.ds-app-toolbar__control .ds-icon-button');
    await expect(Math.round(control!.getBoundingClientRect().height)).toBe(Math.round(row!.getBoundingClientRect().height));
  },
};

/** Compact in the flush layout: the app bar's controls on the 32px step. */
export const CompactFlush: Story = {
  args: { ...WithToolbar.args, layout: 'flush', size: 'compact' },
};

/** Compact in the floating layout. */
export const CompactFloating: Story = {
  args: { ...WithToolbar.args, layout: 'floating', size: 'compact' },
};

/** The bar over the side panel's top row (`toolbarOverPanel`): it starts at the rail's edge whether a panel is open or not, so what leads it holds one place between pages; the panel's title gives way to it. */
export const ToolbarOverPanel: Story = {
  args: { ...FlushAppBar.args, toolbarOverPanel: true },
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-layout__app-bar');
    const rail = canvasElement.querySelector<HTMLElement>('nav.ds-app-sidebar');
    await expect(bar).not.toBeNull();
    await waitFor(() =>
      expect(Math.abs(bar!.getBoundingClientRect().left - rail!.getBoundingClientRect().right)).toBeLessThanOrEqual(1),
    );
    const title = canvasElement.querySelector<HTMLElement>('.ds-sub-nav-panel__title');
    if (title) await expect(getComputedStyle(title).visibility).toBe('hidden');
  },
};
