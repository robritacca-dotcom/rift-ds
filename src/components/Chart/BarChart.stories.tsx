import { useState } from 'react';
import { expect, fn, userEvent } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { BarChart } from './BarChart';
import { Button } from '../Button/Button';

/* ============================================
   Sample data — 3 months of page views
   ============================================ */
function generatePageViews() {
  const data: { label: string; value: number }[] = [];
  const start = new Date(2024, 3, 1); // Apr 1
  for (let i = 0; i < 90; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const value = Math.round(80 + Math.random() * 300);
    data.push({ label, value });
  }
  return data;
}

const pageViewData = generatePageViews();

const meta = {
  title: 'Components/BarChart',
  component: BarChart,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    height: { control: { type: 'range', min: 200, max: 600 } },
    barColor: { control: 'color' },
    title: { control: 'text' },
    subtitle: { control: 'text' },
  },
  args: {
    data: pageViewData,
    xKey: 'label',
    yKey: 'value',
    dataLabel: 'Page Views',
    title: 'Bar Chart - Interactive',
    subtitle: 'Showing total visitors for the last 3 months',
    summaryItems: [
      { label: 'Desktop', value: 24828 },
      { label: 'Mobile', value: 25010 },
    ],
    height: 350,
  },
  decorators: [
    (Story) => (
      <div style={{ width: '100%', maxWidth: '900px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Minimal: Story = {
  args: {
    data: [
      { label: 'Jan', value: 186 },
      { label: 'Feb', value: 305 },
      { label: 'Mar', value: 237 },
      { label: 'Apr', value: 73 },
      { label: 'May', value: 209 },
      { label: 'Jun', value: 214 },
    ],
    title: 'Monthly Revenue',
    subtitle: undefined,
    summaryItems: undefined,
    dataLabel: 'Revenue',
    height: 300,
  },
};

export const CustomColor: Story = {
  args: {
    data: [
      { label: 'React', value: 420 },
      { label: 'Vue', value: 310 },
      { label: 'Angular', value: 180 },
      { label: 'Svelte', value: 250 },
      { label: 'Solid', value: 140 },
    ],
    title: 'Framework Popularity',
    subtitle: 'GitHub stars (thousands)',
    summaryItems: undefined,
    dataLabel: 'Stars',
    barColor: '#06D6A0',
    height: 300,
  },
};

export const AllStates: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <BarChart
        data={pageViewData}
        title="Full Featured"
        subtitle="With summary stats and tooltip"
        dataLabel="Page Views"
        summaryItems={[
          { label: 'Desktop', value: 24828 },
          { label: 'Mobile', value: 25010 },
        ]}
      />
      <BarChart
        data={[
          { label: 'Mon', value: 120 },
          { label: 'Tue', value: 180 },
          { label: 'Wed', value: 95 },
          { label: 'Thu', value: 240 },
          { label: 'Fri', value: 310 },
        ]}
        title="Compact"
        dataLabel="Orders"
        height={250}
      />
      <BarChart
        data={[
          { label: 'Q1', value: 450 },
          { label: 'Q2', value: 620 },
          { label: 'Q3', value: 380 },
          { label: 'Q4', value: 710 },
        ]}
        title="Custom Colour"
        subtitle="Quarterly performance"
        dataLabel="Revenue"
        barColor="#9E47EF"
        height={250}
      />
    </div>
  ),
};

/* ============================================
   Resize and new data
   A chart animates its marks in on mount and again when its data
   changes. A container resize is a re-layout only: the bars take their
   new geometry in one step, without replaying the entrance. The two
   buttons exercise each case; the container also answers a direct
   style change, which is how a dragged panel resizes it.
   ============================================ */
function ResizeAndNewDataDemo(args: React.ComponentProps<typeof BarChart>) {
  const [narrow, setNarrow] = useState(false);
  const [data, setData] = useState(args.data);
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <Button
          variant="secondary"
          size="compact"
          data-testid="resize"
          onClick={() => setNarrow((n) => !n)}
        >
          Resize container
        </Button>
        <Button
          variant="secondary"
          size="compact"
          data-testid="new-data"
          onClick={() => setData(generatePageViews())}
        >
          New data
        </Button>
      </div>
      <div data-testid="container" style={{ width: narrow ? '60%' : '100%' }}>
        <BarChart {...args} data={data} />
      </div>
    </div>
  );
}

export const ResizeAndNewData: Story = {
  args: {
    title: 'Resize and new data',
    subtitle: 'A resize re-lays out the bars in one step; new data animates them in',
    summaryItems: undefined,
  },
  render: (args) => <ResizeAndNewDataDemo {...args} />,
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

/** A ranking of long names: each category takes a row, with its name in full beside its bar. */
export const Horizontal: Story = {
  args: {
    data: [
      { label: 'Northwind Logistics', value: 412800 },
      { label: 'Halcyon Partners', value: 365200 },
      { label: 'Aperture Labs', value: 298400 },
      { label: 'Vandelay Industries', value: 251900 },
      { label: 'Sterling Foods', value: 187300 },
    ],
    orientation: 'horizontal',
    dataLabel: 'Net revenue',
    title: 'Top customers',
    subtitle: 'Net revenue, last 12 months',
    summaryItems: undefined,
    height: 240,
    yAxisFormatter: (value: number) => `$${value / 1000}K`,
    valueFormatter: (value: number) => `$${value.toLocaleString('en-US')}`,
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Northwind Logistics')).toBeVisible();
    await expect(await canvas.findByText('Sterling Foods')).toBeVisible();
  },
};
