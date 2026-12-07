import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { PieChart } from './PieChart';

const browserData = [
  { name: 'Chrome', value: 275 },
  { name: 'Safari', value: 200 },
  { name: 'Firefox', value: 187 },
  { name: 'Edge', value: 173 },
  { name: 'Other', value: 90 },
];

const meta = {
  title: 'Components/PieChart',
  component: PieChart,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    height: { control: { type: 'range', min: 200, max: 600 } },
    innerRadius: { control: { type: 'range', min: 0, max: 120 } },
    outerRadius: { control: { type: 'range', min: 60, max: 180 } },
    showLegend: { control: 'boolean' },
    title: { control: 'text' },
    subtitle: { control: 'text' },
  },
  args: {
    data: browserData,
    title: 'Browser Share',
    subtitle: 'Visitor distribution by browser',
    height: 380,
    innerRadius: 0,
    outerRadius: 140,
    showLegend: true,
  },
  decorators: [
    (Story) => (
      <div style={{ width: '100%', maxWidth: '500px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PieChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Donut: Story = {
  args: {
    innerRadius: 80,
    title: 'Browser Share — Donut',
  },
};

/** A short donut: the default radius is a share of the room the plot has, so the ring fits its height and stays clear of the legend. A percentage hole scales with it. */
export const ShortDonut: Story = {
  args: {
    height: 240,
    innerRadius: '60%',
    outerRadius: undefined,
    title: 'Browser share',
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('.recharts-pie')).not.toBeNull());
    const pie = canvasElement.querySelector('.recharts-pie')!.getBoundingClientRect();
    const legend = canvasElement.querySelector('.recharts-legend-wrapper')!.getBoundingClientRect();
    const surface = canvasElement.querySelector('.recharts-wrapper > svg')!.getBoundingClientRect();
    await expect(pie.top).toBeGreaterThanOrEqual(surface.top - 1);
    await expect(pie.bottom).toBeLessThanOrEqual(legend.top + 1);
  },
};

export const CustomColors: Story = {
  args: {
    data: [
      { name: 'Completed', value: 72, color: '#06D6A0' },
      { name: 'In Progress', value: 18, color: '#FFD166' },
      { name: 'Failed', value: 10, color: '#EF476F' },
    ],
    title: 'Task Status',
    subtitle: undefined,
    innerRadius: 70,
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

/** The drawing is one tab stop, named by the title: the pie's slices add no second stop of their own. */
export const OneTabStop: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('.recharts-surface')).not.toBeNull());
    const stops = canvasElement.querySelectorAll('[tabindex]:not([tabindex="-1"])');
    await expect(stops).toHaveLength(1);
    await expect(stops[0]).toHaveAccessibleName();
  },
};
