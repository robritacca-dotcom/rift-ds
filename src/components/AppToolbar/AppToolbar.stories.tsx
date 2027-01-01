import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { BREAKPOINT_PHONE_PX, mediaBelow } from '../../tokens/breakpoints';
import { AppToolbar } from './AppToolbar';
import { Breadcrumb } from '../Breadcrumb/Breadcrumb';
import { NotificationCenter, NotificationItem } from '../NotificationCenter/NotificationCenter';
import { StatusDot } from '../StatusDot/StatusDot';

const meta = {
  title: 'Components/AppToolbar',
  component: AppToolbar,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  args: {
    onSearch: () => {},
    actions: [
      { id: 'notifications', icon: 'notifications', label: 'Notifications', badge: 3 },
      { id: 'calendar', icon: 'calendar_today', label: 'Calendar' },
      { id: 'help', icon: 'help', label: 'Help' },
      { id: 'settings', icon: 'settings', label: 'Settings', href: '#settings' },
    ],
    onChat: () => {},
  },
} satisfies Meta<typeof AppToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The search, space, then the borderless icon controls and the AI button. */
export const Default: Story = {
  play: async ({ canvas }) => {
    canvas.getByRole('group', { name: 'App toolbar' });
    // Each folding control shows one form at a time, so each is announced once.
    await expect(canvas.getAllByRole('button', { name: 'Search or ask anything' })).toHaveLength(1);
    await expect(canvas.getAllByRole('button', { name: /Ask AI/ })).toHaveLength(1);
    await expect(canvas.queryByRole('button', { name: 'More' })).toBeNull();
  },
};

/** With the page's primary action last, a primary Button with a leading icon at the AI button's size. */
export const WithPrimaryAction: Story = {
  args: { primaryAction: { label: 'Move money', icon: 'swap_horiz' } },
  play: async ({ canvas }) => {
    const ai = canvas.getByRole('button', { name: /Ask AI/ });
    const primary = canvas.getByRole('button', { name: 'Move money' });
    await expect(primary.getBoundingClientRect().height).toBe(ai.getBoundingClientRect().height);
    // The primary action comes last.
    await expect(ai.compareDocumentPosition(primary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
};

/** With a secondary action just before the AI button: a secondary Button at its size, here opening a panel, as a demo's connect-an-agent control does. */
export const WithSecondaryAction: Story = {
  args: {
    secondaryAction: {
      label: 'MCP',
      icon: 'add_link',
      panelLabel: 'Connect an agent over MCP',
      panel: <div style={{ padding: 16 }}>Paste the prompt into your agent.</div>,
    },
  },
  play: async ({ canvas }) => {
    const ai = canvas.getByRole('button', { name: /Ask AI/ });
    // Its name is the panel's, which holds the visible label (label in name).
    const secondary = canvas.getByRole('button', { name: 'Connect an agent over MCP' });
    await expect(secondary.getBoundingClientRect().height).toBe(ai.getBoundingClientRect().height);
    // The secondary action comes just before the AI button.
    await expect(secondary.compareDocumentPosition(ai) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await userEvent.click(secondary);
    const panel = await within(document.body).findByRole('dialog', { name: 'Connect an agent over MCP' });
    await waitFor(() => expect(panel).toBeVisible());
  },
};

/** With an outside agent on the secondary action: `agent` draws it as an AiButton wearing the agent's mark (a status dot here, for an agent with no logo), its state on the ring in the agent's colour. */
export const WithOutsideAgent: Story = {
  args: {
    secondaryAction: {
      label: 'MCP',
      icon: 'link',
      agent: { logo: <StatusDot variant="info" pulse decorative />, state: 'working', ringColor: 'var(--color-text-primary)' },
      panelLabel: 'An agent is working over MCP',
      panel: <div style={{ padding: 16 }}>The agent is working on your orders.</div>,
    },
  },
  play: async ({ canvas }) => {
    const ai = canvas.getByRole('button', { name: /Ask AI/ });
    const agent = canvas.getByRole('button', { name: 'An agent is working over MCP' });
    // An AiButton at the bar's height, busy while the agent works.
    await expect(agent).toHaveClass('ds-ai-button', 'ds-ai-button--outside');
    await expect(agent).toHaveAttribute('aria-busy', 'true');
    await expect(agent.getBoundingClientRect().height).toBe(ai.getBoundingClientRect().height);
    await userEvent.click(agent);
    const panel = await within(document.body).findByRole('dialog', { name: 'An agent is working over MCP' });
    await waitFor(() => expect(panel).toBeVisible());
  },
};

/** Led by the page's trail, with the search held at the bar's middle: the form a bar takes above the page, where the page header leaves its trail to it. */
export const WithBreadcrumb: Story = {
  args: {
    leading: <Breadcrumb items={[{ label: 'Larkspur', href: '#' }, { label: 'Sales' }]} />,
    searchPlacement: 'center',
  },
  decorators: [(Story) => <div style={{ inlineSize: 1120 }}><Story /></div>],
  play: async ({ canvas, canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar')!;
    const search = canvas.getByRole('button', { name: 'Search or ask anything' });
    const barBox = bar.getBoundingClientRect();
    const searchBox = search.getBoundingClientRect();
    // The search's middle is the bar's, within a pixel.
    await expect(Math.abs(searchBox.left + searchBox.width / 2 - (barBox.left + barBox.width / 2))).toBeLessThan(1.5);
    // The trail leads the bar.
    const trail = canvas.getByRole('navigation');
    await expect(trail.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
};

/** `leadingOverflow="page"` with room: the trail leads the bar whole, so it stays in the bar. */
export const TrailInBar: Story = {
  args: {
    leading: <Breadcrumb items={[{ label: 'Larkspur', href: '#' }, { label: 'Sales', href: '#' }, { label: 'Orders' }]} />,
    leadingOverflow: 'page',
  },
  decorators: [(Story) => <div style={{ inlineSize: 1120 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar')!;
    await expect(bar).toHaveClass('ds-app-toolbar--leading-in-page');
    const phone = window.matchMedia(mediaBelow(BREAKPOINT_PHONE_PX)).matches;
    if (!phone) await waitFor(() => expect(bar.dataset.leading).toBeUndefined());
  },
};

/** `leadingOverflow="page"` too tight to show the trail whole: the bar gives it up to the page (a PageHeader with `breadcrumbFromBar` shows it there) and keeps it laid out, unseen, so it can take it back when there is room. */
export const TrailToPageWhenTight: Story = {
  args: {
    leading: (
      <Breadcrumb
        items={[{ label: 'Larkspur Holdings', href: '#' }, { label: 'Sales and fulfilment', href: '#' }, { label: 'Orders awaiting dispatch' }]}
      />
    ),
    leadingOverflow: 'page',
    onSearch: () => {},
    actions: [
      { id: 'notifications', icon: 'notifications', label: 'Notifications' },
      { id: 'help', icon: 'help', label: 'Help' },
    ],
    onChat: () => {},
  },
  decorators: [(Story) => <div style={{ inlineSize: 420 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar')!;
    await waitFor(() => expect(bar.dataset.leading).toBe('page'));
    const leading = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar__leading')!;
    await expect(getComputedStyle(leading).visibility).toBe('hidden');
    /* Unseen, it takes no width, so a long name can't widen the page. */
    await expect(leading.getBoundingClientRect().width).toBe(0);
  },
};

/** `chatIcon` gives the AI button the product's own glyph or mark in place of `auto_awesome`. */
export const ChatIcon: Story = {
  args: { onChat: () => {}, chatLabel: 'Assistant', chatIcon: 'smart_toy' },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Assistant' });
    await expect(button.textContent).toContain('smart_toy');
  },
};

/** A deep trail: the bar measures it, and once the trail would reach the search, the search folds to its icon at the start of the icon controls, while the trail stays on one line. */
export const DeepTrail: Story = {
  args: {
    leading: (
      <Breadcrumb
        items={[
          { label: 'Larkspur', href: '#' },
          { label: 'Sales', href: '#' },
          { label: 'Fulfilment', href: '#' },
          { label: 'Returns and exchanges' },
        ]}
      />
    ),
    searchPlacement: 'center',
  },
  decorators: [(Story) => <div style={{ inlineSize: 760 }}><Story /></div>],
  play: async ({ canvas, canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar')!;
    await waitFor(() => expect(bar).toHaveAttribute('data-search-fit', 'icon'));
    const search = canvas.getByRole('button', { name: 'Search or ask anything' });
    await expect(search).toHaveClass('ds-icon-button--tertiary');
    // Folded, the search sits with the icon controls at the bar's end, after the trail.
    await expect(search.closest('.ds-app-toolbar__end')).not.toBeNull();
    // The trail stays on one line: no taller than one of its links.
    const trail = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar__leading')!;
    const link = trail.querySelector<HTMLElement>('a')!;
    await expect(trail.getBoundingClientRect().height).toBeLessThan(link.getBoundingClientRect().height * 1.6);
  },
};

/** Under 800px the AI button and the primary action fold to their icons. */
export const Medium: Story = {
  args: { primaryAction: { label: 'Move money', icon: 'swap_horiz' } },
  decorators: [(Story) => <div style={{ inlineSize: 640 }}><Story /></div>],
};

/** Under 600px the search folds to its icon too. */
export const Narrow: Story = {
  decorators: [(Story) => <div style={{ inlineSize: 480 }}><Story /></div>],
  play: async ({ canvas }) => {
    // Folded, the search is a borderless icon control among the others.
    const search = canvas.getByRole('button', { name: 'Search or ask anything' });
    await expect(search).toHaveClass('ds-icon-button--tertiary');
    await expect(search.closest('.ds-app-toolbar__end')).not.toBeNull();
  },
};

/** Under 420px every icon control after the first moves into the More menu. */
export const Phone: Story = {
  decorators: [(Story) => <div style={{ inlineSize: 340 }}><Story /></div>],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'More' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Help' })).toBeNull();
  },
};

const pick = (icon: string, label: string, options: string[]) => ({
  id: label.toLowerCase(),
  icon,
  label: `${label}: ${options[0]}`,
  menu: options.map((option, index) => ({ label: option, selected: index === 0 })),
});
const settingMenus = [
  { id: 'notifications', icon: 'notifications', label: 'Notifications' },
  pick('dark_mode', 'Mode', ['Dark', 'Light', 'System']),
  pick('dock_to_right', 'Shell', ['Classic', 'Modern', 'Floating']),
  pick('density_small', 'Density', ['Compact', 'Default']),
  pick('width', 'Content', ['Contained', 'Full width']),
  { ...pick('diamond', 'Background', ['On', 'Off']), disabled: true },
  { id: 'reset', icon: 'restart_alt', label: 'Reset' },
];

/** An action with a `menu` opens its choices below it, for the settings an app keeps in its bar. */
export const WithMenus: Story = {
  args: { actions: settingMenus },
  decorators: [(Story) => <div style={{ inlineSize: 1100 }}><Story /></div>],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Background: On' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Mode: Dark' }));
    await expect(await within(document.body).findByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{Escape}');
  },
};

/** More controls than the bar has room for fold into the More menu before they run over, each menu a sub-menu of its row. */
export const WithMenusFolded: Story = {
  args: { actions: settingMenus },
  decorators: [(Story) => <div style={{ inlineSize: 620 }}><Story /></div>],
  play: async ({ canvas }) => {
    const bar = canvas.getByRole('group', { name: 'App toolbar' });
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Mode: Dark' })).toBeNull());
    // Waited for, since a loaded machine can read the bar before its fold lands. One that never fits still fails.
    // An icon is its name in words until the icon font lands, and the words run past the bar: on a loaded machine the font can take longer than the wait below.
    await document.fonts.ready;
    await waitFor(() => expect(bar.scrollWidth).toBeLessThanOrEqual(bar.clientWidth), { timeout: 5000 });
    await userEvent.click(canvas.getByRole('button', { name: 'More' }));
    await userEvent.click(await within(document.body).findByRole('menuitem', { name: /Mode: Dark/ }));
    // The sub-menu fades in, so wait for it to show.
    await waitFor(() => expect(within(document.body).getByRole('menuitemradio', { name: 'Light' })).toBeVisible());
    await userEvent.keyboard('{Escape}');
  },
};

/** One control and nothing else: the start stays empty and the end holds its place. */
export const Minimal: Story = {
  args: {
    onSearch: undefined,
    onChat: undefined,
    actions: [{ id: 'settings', icon: 'settings', label: 'Settings' }],
  },
};

/** `size="compact"`: every control at the 32px row height, still one height across the bar. */
export const Compact: Story = {
  args: { size: 'compact', primaryAction: { label: 'Move money', icon: 'swap_horiz' } },
};

/** `loading`: each control a placeholder of its size, folding as the control would, with one status naming the wait. */
export const Loading: Story = {
  args: { loading: true, primaryAction: { label: 'Move money', icon: 'swap_horiz' } },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('group', { name: 'App toolbar' })).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading');
    // No control is live while it loads.
    await expect(canvas.queryAllByRole('button')).toHaveLength(0);
    const shape = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar__control .ds-app-toolbar__skeleton--icon');
    await expect(Math.round(shape!.getBoundingClientRect().height)).toBe(40);
  },
};

/** Compact and loading: the placeholders on the 32px step. */
export const LoadingCompact: Story = {
  args: { loading: true, size: 'compact' },
  play: async ({ canvasElement }) => {
    const shape = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar__control .ds-app-toolbar__skeleton--icon');
    await expect(Math.round(shape!.getBoundingClientRect().height)).toBe(32);
  },
};

/** `searchGlass` frosts the search, for a bar riding over a map or a shader. */
export const SearchGlass: Story = {
  args: { searchGlass: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Search or ask anything' })).toHaveClass('ds-command-palette-trigger--glass');
  },
};

/** An icon control that opens a panel: the bell opens a NotificationCenter below it. */
export const WithNotifications: Story = {
  args: {
    actions: [
      {
        id: 'notifications',
        icon: 'notifications',
        label: 'Notifications',
        badge: 2,
        panel: (
          <NotificationCenter unreadCount={2} seeAllHref="#all-notifications">
            <NotificationItem title="Payment received" time="2m" unread>
              Northwind Supply paid invoice 1042.
            </NotificationItem>
            <NotificationItem title="Statement ready" time="Mon">
              Your October statement is ready to download.
            </NotificationItem>
          </NotificationCenter>
        ),
      },
      { id: 'help', icon: 'help', label: 'Help' },
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    const bell = canvas.getByRole('button', { name: /Notifications/ });
    await userEvent.click(bell);
    await waitFor(() => expect(canvasElement.querySelector('.ds-popover__panel--open')).not.toBeNull());
    await waitFor(() => expect(canvas.getByText('Payment received')).toBeVisible());
    // A link in the panel closes it, as the page it opens may keep this bar mounted.
    // The press is held to this page, as a client router's is: following it would take the test's own page away.
    const seeAll = canvas.getByRole('link', { name: 'See all' });
    seeAll.addEventListener('click', (event) => event.preventDefault(), { once: true });
    await userEvent.click(seeAll);
    await waitFor(() => expect(canvasElement.querySelector('.ds-popover__panel--open')).toBeNull());
    await userEvent.click(bell);
    await waitFor(() => expect(canvasElement.querySelector('.ds-popover__panel--open')).not.toBeNull());
    // Rest closed, as the snapshot expects.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvasElement.querySelector('.ds-popover__panel--open')).toBeNull());
  },
};

/** The search at the end (`searchPlacement="end"`), just before the icon controls where its folded icon goes, one step from them, as a site's header carries its search. */
export const SearchAtEnd: Story = {
  args: { searchPlacement: 'end' },
  play: async ({ canvas, canvasElement }) => {
    const search = canvas.getByRole('button', { name: 'Search or ask anything' });
    const first = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar__controls > .ds-app-toolbar__control')!;
    // Every gap along the end is the same step, the search's included.
    const gap = first.getBoundingClientRect().left - search.getBoundingClientRect().right;
    await expect(gap).toBeGreaterThan(0);
    await expect(gap).toBeLessThan(24);
  },
};

/** A phone's bar from its first paint: the trail is clipped from its start behind a fade, so the page it ends on stays in view. The bar folds its search on the same first measure, and the trail narrowing after that is measured too. */
export const PhoneTrailClippedOnLoad: Story = {
  args: {
    leading: (
      <Breadcrumb
        items={[
          { label: 'Larkspur', href: '#' },
          { label: 'Sales', href: '#' },
          { label: 'Fulfilment', href: '#' },
          { label: 'Returns and exchanges' },
        ]}
      />
    ),
    searchPlacement: 'center',
  },
  decorators: [(Story) => <div style={{ inlineSize: 288 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const trail = canvasElement.querySelector<HTMLElement>('.ds-app-toolbar__leading')!;
    const inner = trail.querySelector<HTMLElement>('.ds-app-toolbar__leading-inner')!;
    await waitFor(() => expect(trail).toHaveAttribute('data-clipped'));
    // Clipped from its start: the trail's end, the current page, sits at the box's end.
    await expect(Math.abs(inner.getBoundingClientRect().right - trail.getBoundingClientRect().right)).toBeLessThanOrEqual(1);
  },
};
