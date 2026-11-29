import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { ThreadPanel } from './ThreadPanel';

/* All data here is fictional: Skylark is a made-up product, atlas-* are
   made-up repos. */

const GROUPS = [
  {
    label: 'atlas-app',
    threads: [
      { id: 'onboarding', title: 'Rework the onboarding flow' },
      { id: 'search', title: 'Speed up the search index' },
      { id: 'billing', title: 'Untangle the billing webhooks' },
      { id: 'flags', title: 'Retire the stale feature flags' },
    ],
  },
  {
    label: 'atlas-docs',
    threads: [
      { id: 'quickstart', title: 'Rewrite the quickstart guide' },
      { id: 'api-ref', title: 'Generate the API reference' },
      { id: 'broken-links', title: 'Fix the broken changelog links' },
    ],
  },
];

const CONTROLS = [
  { id: 'runs', icon: 'play_circle', label: 'Runs' },
  { id: 'automations', icon: 'schedule', label: 'Automations' },
  { id: 'settings', icon: 'settings', label: 'Settings' },
];

const PROJECTS = [
  { id: 'atlas-app', label: 'Atlas app', meta: '1m' },
  { id: 'atlas-docs', label: 'Atlas docs', meta: '2d' },
  { id: 'atlas-api', label: 'Atlas API', meta: '5d' },
];

const meta = {
  title: 'Components/ThreadPanel',
  component: ThreadPanel,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    activeThreadId: { control: 'text' },
    logoText: { control: 'text' },
    newThreadLabel: { control: 'text' },
    moreLabel: { control: 'text' },
  },
  args: {
    groups: GROUPS,
    onThreadSelect: fn(),
    onNewThread: fn(),
    onControlSelect: fn(),
    onShowMore: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ width: 280, height: 560, display: 'flex' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ThreadPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The full anatomy: brand, new-thread action with its shortcut hint,
 *  standing controls, grouped history with an active row, and the footer
 *  profile. */
export const Default: Story = {
  args: {
    logoText: 'Skylark',
    activeThreadId: 'search',
    newThreadLabel: 'New thread',
    newThreadShortcut: ['Ctrl', 'N'],
    controls: CONTROLS,
    moreLabel: 'Show 12 more',
    profile: { name: 'Robin Vale', meta: 'Team' },
    onExpandedChange: fn(),
  },
};

/** Collapsed to the icon rail: the toggle, the new-thread and control
 *  icons, and the avatar; the history hides and every hidden label moves
 *  into its row's accessible name and tooltip. The host owns the state and
 *  the band's width. */
export const Collapsed: Story = {
  args: {
    logoText: 'Skylark',
    expanded: false,
    onExpandedChange: fn(),
    activeThreadId: 'search',
    newThreadLabel: 'New thread',
    controls: CONTROLS,
    profile: { name: 'Robin Vale', meta: 'Team' },
  },
};

/** The footer's two forms, AppSidebar's: collapsed, `collapsedFooterSlot`
 *  stands in for `footerSlot` with the same controls at their smallest,
 *  stacked on the rail's axis. Both share one cell and crossfade, and the
 *  hidden form is inert, so nothing invisible stays in the tab order. */
export const CollapsedFooter: Story = {
  args: {
    logoText: 'Skylark',
    expanded: false,
    onExpandedChange: fn(),
    newThreadLabel: 'New thread',
    profile: { name: 'Robin Vale', meta: 'Team' },
    footerSlot: <Button variant="secondary" size="compact" iconLeft="dark_mode" label="Dark mode" />,
    collapsedFooterSlot: <IconButton icon="dark_mode" variant="secondary" size="compact" label="Dark mode" />,
  },
  play: async ({ canvasElement }) => {
    const slots = [...canvasElement.querySelectorAll<HTMLElement>('.ds-thread-panel__footer-slot')];
    const mini = slots.find((slot) => slot.classList.contains('ds-thread-panel__footer-slot--collapsed'));
    const full = slots.find((slot) => slot !== mini);
    // Collapsed: the small form is live and the full form is inert.
    await expect(mini?.hasAttribute('inert')).toBe(false);
    await expect(full?.hasAttribute('inert')).toBe(true);
    await expect(mini?.querySelector('.ds-icon-button')).not.toBeNull();
    // The two share one cell, so the footer keeps one height.
    await expect(mini?.parentElement).toBe(full?.parentElement);
  },
};

/** Nothing but the history: every other section is optional and simply
 *  absent when its props are. */
export const ThreadsOnly: Story = {
  args: {
    activeThreadId: 'quickstart',
  },
};

/** Threads carrying `meta` timestamps at the trailing edge. */
export const WithMeta: Story = {
  args: {
    logoText: 'Skylark',
    activeThreadId: 'onboarding',
    groups: [
      {
        label: 'atlas-app',
        threads: [
          { id: 'onboarding', title: 'Rework the onboarding flow', meta: 'now' },
          { id: 'search', title: 'Speed up the search index', meta: '2h' },
          { id: 'billing', title: 'Untangle the billing webhooks', meta: '1d' },
          { id: 'flags', title: 'Retire the stale feature flags', meta: '3d' },
        ],
      },
    ],
  },
};

/** The full detail anatomy on thread rows: a status dot leads the title,
 *  a `description` takes a quiet second line under the same trailing fade,
 *  and the trailing cluster holds a session glyph beside the meta. One
 *  thread with a `status` seats a dot on every row — the rest read `idle`,
 *  a hollow ring — so the titles share a left edge. */
export const Details: Story = {
  args: {
    logoText: 'Skylark',
    activeThreadId: 'search',
    groups: [
      {
        label: 'Today',
        threads: [
          {
            id: 'onboarding',
            title: 'Rework the onboarding flow',
            description: 'atlas-app · main',
            status: 'working',
            icon: 'cloud',
            meta: '32m',
          },
          {
            id: 'search',
            title: 'Speed up the search index',
            description: 'atlas-app · perf/search-index',
            icon: 'cloud',
            meta: '1h',
          },
          {
            id: 'billing',
            title: 'Untangle the billing webhooks',
            description: 'atlas-app · fix/webhook-retries',
            status: 'unread',
            meta: '3h',
          },
        ],
      },
      {
        label: 'Yesterday',
        threads: [
          {
            id: 'quickstart',
            title: 'Rewrite the quickstart guide',
            description: 'atlas-docs · main',
            meta: '15h',
          },
        ],
      },
    ],
  },
};

/** The five thread statuses. Fill says whether a thread wants you, colour
 *  says what it wants, motion says it is live: `idle` is a hollow ring,
 *  `working` pulses in neutral, and `unread`, `waiting` and `error` are
 *  solid in the info, warning and error roles. */
export const Statuses: Story = {
  args: {
    logoText: 'Skylark',
    groups: [
      {
        label: 'Today',
        threads: [
          { id: 'idle', title: 'Rewrite the quickstart guide', status: 'idle', meta: '15h' },
          { id: 'working', title: 'Speed up the search index', status: 'working', meta: 'now' },
          { id: 'unread', title: 'Untangle the billing webhooks', status: 'unread', meta: '3h' },
          { id: 'waiting', title: 'Rework the onboarding flow', status: 'waiting', meta: '32m' },
          { id: 'error', title: 'Migrate the staging database', status: 'error', meta: '1h' },
        ],
      },
    ],
  },
};

/** Pinned threads: `pinned` marks a row with the pin glyph, and the host
 *  keeps pinned threads in their own leading group — pin and unpin travel
 *  through the row menu like every other thread action. */
export const Pinned: Story = {
  args: {
    activeThreadId: 'billing',
    groups: [
      {
        label: 'Pinned',
        threads: [
          { id: 'billing', title: 'Untangle the billing webhooks', pinned: true },
          { id: 'quickstart', title: 'Rewrite the quickstart guide', pinned: true },
        ],
      },
      {
        label: 'atlas-app',
        threads: [
          { id: 'onboarding', title: 'Rework the onboarding flow' },
          { id: 'search', title: 'Speed up the search index' },
          { id: 'flags', title: 'Retire the stale feature flags' },
        ],
      },
    ],
    threadActions: [
      { id: 'pin', label: 'Pin', icon: 'keep' },
      { id: 'rename', label: 'Rename', icon: 'edit' },
      { id: 'delete', label: 'Delete', icon: 'delete', destructive: true },
    ],
    onThreadAction: fn(),
  },
  // The pin glyph is decorative, so a pinned row says "Pinned" in its name
  // (`pinnedLabel`) and an unpinned row says nothing extra.
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Untangle the billing webhooks Pinned' }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole('button', { name: 'Rewrite the quickstart guide Pinned' }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole('button', { name: 'Rework the onboarding flow' }),
    ).toBeInTheDocument();
  },
};

/** The projects section: rows under their own group heading between the
 *  standing controls and the history, with a quiet new-project button. Each
 *  project wears its generated pixel avatar, the inks spread so neighbours
 *  differ. The active project renders filled and carries `aria-current`. */
export const Projects: Story = {
  args: {
    logoText: 'Skylark',
    activeThreadId: 'search',
    newThreadLabel: 'New thread',
    projects: PROJECTS,
    activeProjectId: 'atlas-app',
    onProjectSelect: fn(),
    onProjectCreate: fn(),
    profile: { name: 'Robin Vale', meta: 'Team' },
  },
  play: async ({ args, canvas, userEvent }) => {
    // A project row's accessible name carries its meta caption too.
    await userEvent.click(canvas.getByRole('button', { name: /Atlas docs/ }));
    await expect(args.onProjectSelect).toHaveBeenCalledWith('atlas-docs');

    await userEvent.click(canvas.getByRole('button', { name: 'New project' }));
    await expect(args.onProjectCreate).toHaveBeenCalled();

    const active = canvas.getByRole('button', { name: /Atlas app/ });
    await expect(active).toHaveAttribute('aria-current', 'true');

    // Rest the pointer off the rows so hover styling stays out of snapshots.
    await userEvent.click(canvas.getByRole('navigation'));
  },
};

/** Rows as real links: with an `href` each thread renders as an anchor and
 *  the active row announces `aria-current="page"`. */
export const AsLinks: Story = {
  args: {
    activeThreadId: 'search',
    groups: [
      {
        label: 'atlas-app',
        threads: [
          { id: 'onboarding', title: 'Rework the onboarding flow', href: '#onboarding' },
          { id: 'search', title: 'Speed up the search index', href: '#search' },
          { id: 'billing', title: 'Untangle the billing webhooks', href: '#billing' },
        ],
      },
    ],
    newThreadLabel: 'New thread',
    newThreadHref: '#new',
  },
};

/** Every row can carry an overflow menu — the library's DropdownMenu at
 *  compact size behind a trailing trigger revealed only on hover or
 *  keyboard focus, and held while its menu is open. `threadActions` is
 *  the shared set, a thread's own `actions` overrides it, and the
 *  destructive flag styles delete-like rows. */
export const ThreadMenu: Story = {
  args: {
    activeThreadId: 'search',
    threadActions: [
      { id: 'rename', label: 'Rename', icon: 'edit' },
      { id: 'delete', label: 'Delete', icon: 'delete', destructive: true },
    ],
    onThreadAction: fn(),
  },
  play: async ({ args, canvas, userEvent }) => {
    // The trigger rests hidden; keyboard focus reveals it (the hover
    // reveal is CSS the synthetic pointer cannot exercise).
    const trigger = canvas.getByRole('button', {
      name: 'Thread options: Speed up the search index',
    });
    trigger.focus();
    await userEvent.click(trigger);
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Delete' }));
    await expect(args.onThreadAction).toHaveBeenCalledWith('search', 'delete');

    // Rest the pointer off the rows so hover styling stays out of snapshots.
    await userEvent.click(canvas.getByRole('navigation'));
  },
};

/** The naming state: a `pending` thread holds its title's place with a
 *  shimmer bar while the host generates a name; the given title (here
 *  "New chat") stays as the row's accessible name and tooltip, and the
 *  row shows no menu until the name lands. */
export const Naming: Story = {
  args: {
    activeThreadId: 'fresh',
    groups: [
      {
        label: 'atlas-app',
        threads: [
          { id: 'fresh', title: 'New chat', pending: true },
          ...GROUPS[0].threads,
        ],
      },
    ],
    threadActions: [{ id: 'delete', label: 'Delete', destructive: true }],
    onThreadAction: fn(),
  },
};

/** Inline rename, controlled like everything else: `renamingThreadId`
 *  swaps that row to a prefilled, selected text field. Enter commits the
 *  trimmed value through `onThreadRename`; Escape, an empty value, or an
 *  unchanged title fire `onRenameCancel` instead. */
export const Renaming: Story = {
  args: {
    activeThreadId: 'search',
    renamingThreadId: 'search',
    onThreadRename: fn(),
    onRenameCancel: fn(),
  },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Rename thread' });
    await expect(input).toHaveFocus();
    await userEvent.clear(input);
    await userEvent.type(input, 'Ship the search rewrite{enter}');
    await expect(args.onThreadRename).toHaveBeenCalledWith(
      'search',
      'Ship the search rewrite',
    );
  },
};

/** Long titles fade out under a trailing mask rather than clipping to an
 *  ellipsis; the full text stays available in the native tooltip. */
export const LongTitles: Story = {
  args: {
    activeThreadId: 'long-2',
    groups: [
      {
        label: 'atlas-app',
        threads: [
          {
            id: 'long-1',
            title:
              'Investigate why the nightly import job quietly drops rows when the upstream feed stalls mid-file',
          },
          {
            id: 'long-2',
            title:
              'Draft the migration plan for moving every workspace onto the new permission model without downtime',
          },
          { id: 'short', title: 'Fix the favicon' },
        ],
      },
    ],
  },
};

/** Selection is the host's: clicking a row fires `onThreadSelect` with the
 *  row's id, and the controlled `activeThreadId` carries `aria-current`. */
export const Selection: Story = {
  args: {
    activeThreadId: 'billing',
    newThreadLabel: 'New thread',
    controls: CONTROLS,
    moreLabel: 'Show 12 more',
    onExpandedChange: fn(),
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Collapse the panel' }),
    );
    await expect(args.onExpandedChange).toHaveBeenCalledWith(false);

    await userEvent.click(
      canvas.getByRole('button', { name: 'Speed up the search index' }),
    );
    await expect(args.onThreadSelect).toHaveBeenCalledWith('search');

    await userEvent.click(canvas.getByRole('button', { name: 'New thread' }));
    await expect(args.onNewThread).toHaveBeenCalled();

    await userEvent.click(canvas.getByRole('button', { name: 'Automations' }));
    await expect(args.onControlSelect).toHaveBeenCalledWith('automations');

    await userEvent.click(canvas.getByRole('button', { name: 'Show 12 more' }));
    await expect(args.onShowMore).toHaveBeenCalled();

    const active = canvas.getByRole('button', {
      name: 'Untangle the billing webhooks',
    });
    await expect(active).toHaveAttribute('aria-current', 'true');

    // Rest the pointer off the rows so hover styling stays out of snapshots.
    await userEvent.click(canvas.getByRole('navigation'));
  },
};

/** The rail's toggle from the keyboard: Enter asks the host to collapse it, as a click does. */
export const Keyboard: Story = {
  args: { ...Default.args, onExpandedChange: fn() },
  play: async ({ args, canvasElement }) => {
    const toggle = canvasElement.querySelector<HTMLElement>('button[aria-expanded]')!;
    toggle.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(args.onExpandedChange).toHaveBeenCalled());
  },
};

/** `collapsibleSections` lets the reader fold the projects and each
 *  labelled history group under its heading. ThreadPanel is stateless, so
 *  the host keeps the folded list (`collapsedSections`) and hears each
 *  press through `onCollapsedSectionsChange`; ChatThreads keeps it for a
 *  chat. Off by default, where the headings stay plain labels. */
export const CollapsibleSections: Story = {
  args: {
    logoText: 'Skylark',
    projects: PROJECTS,
    onProjectSelect: fn(),
    collapsibleSections: true,
  },
  render: function Render(args) {
    const [collapsed, setCollapsed] = useState<string[]>([]);
    return <ThreadPanel {...args} collapsedSections={collapsed} onCollapsedSectionsChange={setCollapsed} />;
  },
  play: async ({ canvas, userEvent }) => {
    const heading = canvas.getByRole('button', { name: 'Projects' });
    await expect(heading).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(heading);
    await expect(heading).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(heading.closest('.ds-thread-panel__projects-header')!.nextElementSibling).toHaveAttribute('inert'));

    // Rest open, as the snapshot expects.
    await userEvent.click(heading);
    await expect(heading).toHaveAttribute('aria-expanded', 'true');
  },
};

/** While its data is being fetched, the component holds a placeholder in its own shape. */
export const Loading: Story = {
  ...Default,
  args: { ...Default.args, loading: true },
};
