import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { StackedBarChart } from './StackedBarChart';

/* ============================================
   Sample data — monthly traffic by device
   ============================================ */
const trafficData = [
  { label: 'Jan', desktop: 186, mobile: 80, tablet: 24 },
  { label: 'Feb', desktop: 305, mobile: 200, tablet: 38 },
  { label: 'Mar', desktop: 237, mobile: 120, tablet: 30 },
  { label: 'Apr', desktop: 73, mobile: 190, tablet: 18 },
  { label: 'May', desktop: 209, mobile: 130, tablet: 26 },
  { label: 'Jun', desktop: 214, mobile: 140, tablet: 22 },
];

const trafficSeries = [
  { dataKey: 'desktop', label: 'Desktop' },
  { dataKey: 'mobile', label: 'Mobile' },
  { dataKey: 'tablet', label: 'Tablet' },
];

const meta = {
  title: 'Components/StackedBarChart',
  component: StackedBarChart,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    height: { control: { type: 'range', min: 200, max: 600 } },
    title: { control: 'text' },
    subtitle: { control: 'text' },
  },
  args: {
    data: trafficData,
    xKey: 'label',
    series: trafficSeries,
    title: 'Stacked Bar Chart',
    subtitle: 'Visitors by device, last 6 months',
    height: 350,
  },
  decorators: [
    (Story) => (
      <div style={{ width: '100%', maxWidth: '900px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StackedBarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TwoSeries: Story = {
  args: {
    series: [
      { dataKey: 'desktop', label: 'Desktop' },
      { dataKey: 'mobile', label: 'Mobile' },
    ],
    title: 'Desktop vs Mobile',
    subtitle: undefined,
    height: 300,
  },
};

/** With `stacked` off the series stand side by side, for amounts to compare rather than parts of a whole. */
export const SideBySide: Story = {
  args: {
    stacked: false,
    series: [
      { dataKey: 'desktop', label: 'This year' },
      { dataKey: 'mobile', label: 'Last year' },
    ],
    title: 'Visitors, this year against last',
    subtitle: undefined,
    height: 300,
  },
  play: async ({ canvasElement }) => {
    const first = (n: number) =>
      canvasElement.querySelectorAll('.recharts-bar')[n]?.querySelector('.recharts-bar-rectangle path')?.getBoundingClientRect();
    await waitFor(() => expect(first(1)?.width).toBeGreaterThan(0));
    await expect(first(1)!.left).toBeGreaterThanOrEqual(first(0)!.right - 1);
  },
};

export const WithSummary: Story = {
  args: {
    summaryItems: [
      { label: 'Desktop', value: 1224 },
      { label: 'Mobile', value: 860 },
      { label: 'Tablet', value: 158 },
    ],
  },
};

export const CustomColors: Story = {
  args: {
    series: [
      { dataKey: 'desktop', label: 'Desktop', color: '#118AB2' },
      { dataKey: 'mobile', label: 'Mobile', color: '#06D6A0' },
      { dataKey: 'tablet', label: 'Tablet', color: '#FFD166' },
    ],
    title: 'Custom Series Colours',
  },
};

/** A stacked chart draws its legend by default, one entry per series; `showLegend={false}` removes it. */
export const Legend: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('.recharts-legend-item')).toHaveLength(3));
  },
};

export const WithoutLegend: Story = {
  args: { showLegend: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.recharts-legend-item')).toBeNull();
  },
};

/** While the host is still fetching, the chart holds the outline of its own type in place of the drawing. */
export const Loading: Story = {
  args: { loading: true },
};

/** Nothing to draw: the body holds the chart's height with a quiet empty state instead of bare axes. */
export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No data to show')).toBeVisible();
  },
};

/** A failed load: the error tone, announced, with Try again when the host can retry. */
export const LoadError: Story = {
  args: { error: 'The server took too long to answer.', onRetry: fn() },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('alert')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(args.onRetry).toHaveBeenCalled();
  },
};

/** Long names: each category takes a row, with its name in full beside its bar. */
export const Horizontal: Story = {
  args: {
    data: [
      { label: 'North America', desktop: 482, mobile: 390, tablet: 61 },
      { label: 'Middle East & Africa', desktop: 214, mobile: 341, tablet: 38 },
      { label: 'Asia Pacific', desktop: 268, mobile: 255, tablet: 44 },
      { label: 'Latin America', desktop: 121, mobile: 236, tablet: 19 },
    ],
    orientation: 'horizontal',
    title: 'Visitors by region',
    subtitle: 'By device, last 6 months',
    height: 240,
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Middle East & Africa')).toBeVisible();
  },
};

/** `markers` on bars: the line stands on the category it names, whichever way the bars run. One that names no category draws nothing. */
export const WithMarker: Story = {
  args: { markers: [{ at: 'Mar', label: 'Today' }, { at: 'Nowhere', label: 'Never drawn' }] },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('Today')).toBeVisible();
    await waitFor(() => expect(canvasElement.querySelectorAll('.recharts-reference-line-line')).toHaveLength(1));
    await expect(canvas.queryByText('Never drawn')).toBeNull();
  },
};
