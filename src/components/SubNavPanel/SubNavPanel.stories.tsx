import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { SubNavPanel } from './SubNavPanel';

const reportItems = [
  { key: 'standard', label: 'Standard reports' },
  { key: 'custom', label: 'Custom reports' },
  { key: 'management', label: 'Management reports' },
  { key: 'kpis', label: 'KPIs', badge: 'New' },
  { key: 'sync', label: 'Spreadsheet sync' },
  { key: 'performance', label: 'Performance centre' },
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

const meta = {
  title: 'Components/SubNavPanel',
  component: SubNavPanel,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
    activeKey: { control: 'text' },
    backLabel: { control: 'text' },
  },
  args: {
    items: reportItems,
    title: 'Reports and analytics',
    activeKey: 'standard',
  },
  decorators: [
    (Story) => (
      <div style={{ height: '100vh', display: 'flex' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SubNavPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The compact size, the rail's: 32px rows and paragraph-sm labels. Inside an AppLayout the panel takes the layout's size on its own. */
export const Compact: Story = {
  args: { size: 'compact' },
  play: async ({ canvasElement }) => {
    const panel = canvasElement.querySelector('.ds-sub-nav-panel');
    await expect(panel).toHaveClass('ds-sub-nav-panel--compact');
    const row = canvasElement.querySelector<HTMLElement>('.ds-sub-nav-panel__row');
    await expect(Math.round(row!.getBoundingClientRect().height)).toBe(32);
  },
};

/** The current page sits inside an accordion, which starts open. */
export const ActiveInAccordion: Story = {
  args: {
    activeKey: 'budgets',
  },
};

/** Group headings split a long section into labelled runs. */
export const Grouped: Story = {
  args: {
    title: 'Settings',
    activeKey: 'profile',
    items: [
      { key: 'profile', label: 'Profile', group: 'Account' },
      { key: 'security', label: 'Security', group: 'Account' },
      { key: 'notifications', label: 'Notifications', group: 'Account', badge: 3 },
      { key: 'members', label: 'Members', group: 'Workspace' },
      { key: 'billing', label: 'Billing', group: 'Workspace' },
      { key: 'integrations', label: 'Integrations', group: 'Workspace' },
    ],
  },
};

/** The collapse control beside the heading. */
export const Collapsible: Story = {
  args: {
    onCollapse: () => {},
  },
};

/** `onClose`: an X beside the heading, for a panel laid over another (a setting's choices over a locked page panel), which closing dismisses rather than folds away. */
export const Closable: Story = {
  args: {
    onClose: fn(),
  },
  play: async ({ args, canvas }) => {
    const close = canvas.getByRole('button', { name: /^Close/ });
    await expect(canvas.queryByRole('button', { name: /^Collapse/ })).toBeNull();
    await userEvent.click(close);
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** The drill-in screen a drawer shows on small screens: a back row above the heading. */
export const WithBackRow: Story = {
  args: {
    onBack: () => {},
    backLabel: 'Menu',
  },
};

/** The accordion toggles, and a closed accordion takes its rows out of the tab order. */
export const AccordionBehaviour: Story = {
  args: {
    activeKey: 'standard',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('button', { name: 'Financial planning' });
    const region = canvasElement.querySelector<HTMLElement>(
      `#${CSS.escape(toggle.getAttribute('aria-controls') ?? '')}`,
    );
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(region).toHaveAttribute('inert');

    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(region).not.toHaveAttribute('inert');

    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(region).toHaveAttribute('inert');
  },
};
