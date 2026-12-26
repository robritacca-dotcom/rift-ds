import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { LineChart } from './LineChart';

const monthlyData = [
  { month: 'Jan', desktop: 186, mobile: 80 },
  { month: 'Feb', desktop: 305, mobile: 200 },
  { month: 'Mar', desktop: 237, mobile: 120 },
  { month: 'Apr', desktop: 73, mobile: 190 },
  { month: 'May', desktop: 209, mobile: 130 },
  { month: 'Jun', desktop: 214, mobile: 140 },
];

const meta = {
  title: 'Components/LineChart',
  component: LineChart,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    height: { control: { type: 'range', min: 200, max: 600 } },
    title: { control: 'text' },
    subtitle: { control: 'text' },
  },
  args: {
    data: monthlyData,
    xKey: 'month',
    series: [
      { dataKey: 'desktop', label: 'Desktop' },
      { dataKey: 'mobile', label: 'Mobile' },
    ],
    title: 'Visitors by Device',
    subtitle: 'January - June 2024',
    height: 350,
  },
  decorators: [
    (Story) => (
      <div style={{ width: '100%', maxWidth: '700px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SingleSeries: Story = {
  args: {
    series: [{ dataKey: 'desktop', label: 'Desktop' }],
    title: 'Desktop Traffic',
    subtitle: undefined,
  },
};

export const WithSummary: Story = {
  args: {
    summaryItems: [
      { label: 'Total', value: '2,450' },
      { label: 'Avg', value: 408 },
    ],
  },
};

/** A chart with more than one line draws its legend by default, so the lines are keyed without any other work. */
export const Legend: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('.recharts-legend-item')).toHaveLength(2));
  },
};

/** `showLegend={false}` leaves the key to the header: a summary item that names a series through `seriesKey` carries that line's colour. */
export const SummaryKeyedToSeries: Story = {
  args: {
    showLegend: false,
    summaryItems: [
      { label: 'Desktop', value: 1224, seriesKey: 'desktop' },
      { label: 'Mobile', value: 860, seriesKey: 'mobile' },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('.ds-chart__summary-swatch')).toHaveLength(2);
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

/** A resize redraws the chart at its box's new width. One that is off screen waits until the resizing stops, so a page of charts keeps its frame rate while a window is dragged. */
export const Resized: Story = {
  render: (args) => (
    <div data-testid="column" style={{ width: 600 }}>
      <LineChart {...args} title="On screen" />
      <div style={{ height: '200vh' }} />
      <LineChart {...args} title="Below the fold" />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const column = canvas.getByTestId('column');
    const fits = () =>
      [...canvasElement.querySelectorAll<HTMLElement>('.recharts-responsive-container')].map(
        (box) => Math.abs((box.querySelector<HTMLElement>('.recharts-wrapper')?.offsetWidth ?? 0) - box.offsetWidth) <= 1,
      );
    await waitFor(() => expect(fits()).toEqual([true, true]));
    for (let width = 580; width >= 400; width -= 20) {
      column.style.width = `${width}px`;
      await new Promise(requestAnimationFrame);
    }
    await waitFor(() => expect(fits()).toEqual([true, true]));
    await expect(canvasElement.querySelector<HTMLElement>('.recharts-responsive-container')!.offsetWidth).toBeLessThanOrEqual(400);
  },
};

/** `markers` point at a place on the category axis: a dashed line across the plot with a few words over it, drawn once by the chart. */
export const WithMarker: Story = {
  args: { markers: [{ at: 'Apr', label: 'Today' }], title: 'Visitors by Device', subtitle: 'The months after April are a forecast' },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('Today')).toBeVisible();
    await waitFor(() => expect(canvasElement.querySelectorAll('.recharts-reference-line-line')).toHaveLength(1));
    /* The label sits over the plot, inside the drawing, and the line runs the plot's height. */
    const drawing = canvasElement.querySelector('.recharts-wrapper')!.getBoundingClientRect();
    const label = canvas.getByText('Today').getBoundingClientRect();
    await expect(label.top).toBeGreaterThanOrEqual(drawing.top);
    const line = canvasElement.querySelector('.recharts-reference-line-line')!.getBoundingClientRect();
    await expect(line.height).toBeGreaterThan(200);
  },
};
