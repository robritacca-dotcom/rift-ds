import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Breadcrumb } from './Breadcrumb';

const meta = {
  title: 'Components/Breadcrumb',
  component: Breadcrumb,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    maxItems: { control: { type: 'number', min: 2, max: 10 } },
  },
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    items: [
      { label: 'Home', href: '/' },
      { label: 'Components', href: '/components' },
      { label: 'Breadcrumb' },
    ],
  },
};

/** The nav is as wide as its trail, so a host can centre it. */
export const Centred: Story = {
  args: {
    items: [
      { label: 'Home', href: '/' },
      { label: 'Components', href: '/components' },
      { label: 'Breadcrumb' },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const nav = canvasElement.querySelector('.ds-breadcrumb')!.getBoundingClientRect();
    const host = canvasElement.querySelector('.ds-breadcrumb')!.parentElement!.getBoundingClientRect();
    await expect(nav.width).toBeLessThan(host.width);
    await expect(Math.abs(nav.left - host.left - (host.right - nav.right))).toBeLessThan(2);
  },
};

export const Long: Story = {
  args: {
    items: [
      { label: 'Home', href: '/' },
      { label: 'Products', href: '/products' },
      { label: 'Category', href: '/products/category' },
      { label: 'Subcategory', href: '/products/category/sub' },
      { label: 'Item detail' },
    ],
  },
};

export const Collapsed: Story = {
  args: {
    items: [
      { label: 'Home', href: '/' },
      { label: 'Section', href: '/section' },
      { label: 'Category', href: '/section/category' },
      { label: 'Components', href: '/section/category/components' },
      { label: 'Breadcrumb' },
    ],
    maxItems: 3,
  },
};

/** On one line in a narrow row: the middle levels fold behind a button that lists them. */
export const OverflowCollapse: Story = {
  args: {
    items: [
      { label: 'Orders', href: '/orders', icon: 'receipt_long' },
      { label: 'Northwind Traders', href: '/customers/northwind' },
      { label: 'Standing desk', href: '/products/standing-desk' },
      { label: 'Order 10482' },
    ],
    overflow: 'collapse',
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: 280 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole('navigation');
    await expect(within(nav).getByText('Order 10482')).toHaveAttribute('aria-current', 'page');
    await expect(nav.getBoundingClientRect().height).toBeLessThan(40);
    await userEvent.click(await canvas.findByRole('button', { name: 'Show the levels between' }));
    const folded = await within(document.body).findByRole('link', { name: 'Northwind Traders' });
    await waitFor(() => expect(folded).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Show the levels between' })).toHaveFocus());
  },
};

/** In the narrowest row the first level keeps its icon, named by its label, and `moreLabel` names the button that lists the rest. */
export const OverflowToIcon: Story = {
  args: { ...OverflowCollapse.args, items: OverflowCollapse.args!.items!, moreLabel: 'Levels between' },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: 150 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const root = await canvas.findByRole('link', { name: 'Orders' });
    await expect(root).toHaveAttribute('href', '/orders');
    await expect(within(root).queryByText('Orders')).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Levels between' })).toBeVisible();
  },
};

export const TwoItems: Story = {
  args: {
    items: [
      { label: 'Home', href: '/' },
      { label: 'Current page' },
    ],
  },
};

export const AllVariants: Story = {
  args: { items: [] },
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Each nav is a landmark, so several on one page need distinct names —
          exactly what a consumer rendering more than one has to do. */}
      <Breadcrumb
        aria-label="Two levels"
        items={[
          { label: 'Home', href: '/' },
          { label: 'Breadcrumb' },
        ]}
      />
      <Breadcrumb
        aria-label="Three levels"
        items={[
          { label: 'Home', href: '/' },
          { label: 'Components', href: '/components' },
          { label: 'Breadcrumb' },
        ]}
      />
      <Breadcrumb
        items={[
          { label: 'Home', href: '/' },
          { label: 'Section', href: '/section' },
          { label: 'Category', href: '/section/category' },
          { label: 'Components', href: '/section/category/components' },
          { label: 'Breadcrumb' },
        ]}
        maxItems={3}
        aria-label="Collapsed to three"
      />
    </div>
  ),
};
