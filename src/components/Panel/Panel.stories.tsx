import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { Panel } from './Panel';
import { BarChart } from '../Chart/BarChart';
import { DataTable, type DataTableColumn, type DataTableRow } from '../DataTable/DataTable';
import { EmptyState } from '../EmptyState/EmptyState';

const meta = {
  title: 'Components/Panel',
  component: Panel,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    padding: {
      control: 'select',
      options: ['default', 'compact', 'none'],
    },
  },
  args: {
    padding: 'default',
  },
  decorators: [
    (Story) => (
      <div style={{ width: '480px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Panel>;

export default meta;
type Story = StoryObj<typeof meta>;

/* ============================================
   SHARED CONTENT
   ============================================ */

const sampleContent = (
  <>
    <h3 style={{ margin: 0 }}>Fleet overview</h3>
    <p style={{ margin: 0 }}>
      Twelve harvesters are active across three orchards, with two idle and one
      flagged for maintenance.
    </p>
  </>
);

/* ============================================
   STORIES
   ============================================ */

export const Default: Story = {
  args: {
    children: sampleContent,
  },
};

export const Compact: Story = {
  args: {
    padding: 'compact',
    children: (
      <>
        <h3 style={{ margin: 0 }}>Queue depth</h3>
        <p style={{ margin: 0 }}>
          Fourteen jobs are waiting, and the oldest has been queued for two
          minutes.
        </p>
      </>
    ),
  },
};

/** A visible edge, for a theme whose page fill matches the panel's, or a panel beside bordered Widget tiles. */
export const Bordered: Story = {
  args: {
    bordered: true,
    children: sampleContent,
  },
};

export const Flush: Story = {
  args: {
    padding: 'none',
    children: (
      <>
        <h3 style={{ margin: 0 }}>Signal strength</h3>
        <p style={{ margin: 0 }}>
          Edge-to-edge content: the panel adds no padding of its own, so media
          or tables can reach the rounded corners.
        </p>
      </>
    ),
  },
};

const cardColumns: DataTableColumn[] = [
  { key: 'region', header: 'Region' },
  { key: 'orders', header: 'Orders', align: 'end' },
];

const cardRows: DataTableRow[] = [
  { id: 'north', values: { region: 'North', orders: 412 } },
  { id: 'south', values: { region: 'South', orders: 287 } },
  { id: 'west', values: { region: 'West', orders: 356 } },
];

const cardSeries = [
  { region: 'North', orders: 412 },
  { region: 'South', orders: 287 },
  { region: 'West', orders: 356 },
];

/**
 * The content cards share one corner. A Panel, a chart in its own frame, a
 * table in its frame and a bordered empty state are the surfaces a screen's
 * content sits in, so they take the same radius and read as one family.
 */
export const ContentCards: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--gap-400)' }}>
      <Panel bordered data-testid="card-panel">
        <h3 style={{ margin: 0 }}>Orders by region</h3>
        <p style={{ margin: 0 }}>A plain panel beside a chart and a table.</p>
      </Panel>
      <BarChart data-testid="card-chart" title="Orders" data={cardSeries} xKey="region" yKey="orders" height={160} />
      <DataTable aria-label="Orders by region" columns={cardColumns} rows={cardRows} />
      <EmptyState data-testid="card-empty" variant="bordered" icon="inbox" title="No returns yet" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const radius = (node: Element | null) => {
      if (!node) throw new Error('A content card is missing from the story');
      return getComputedStyle(node).borderTopLeftRadius;
    };
    await waitFor(() => expect(canvasElement.querySelector('.ds-table__wrapper')).not.toBeNull());
    const panel = radius(canvasElement.querySelector('[data-testid="card-panel"]'));
    expect(panel).not.toBe('0px');
    expect(radius(canvasElement.querySelector('[data-testid="card-chart"]'))).toBe(panel);
    expect(radius(canvasElement.querySelector('.ds-table__wrapper'))).toBe(panel);
    expect(radius(canvasElement.querySelector('[data-testid="card-empty"]'))).toBe(panel);
  },
};

/** Glass over a scene: the fill is translucent and blurs what is behind it. */
export const Glass: Story = {
  args: { surface: 'glass', bordered: true, children: 'Over a map, a photo or a shader scene' },
  decorators: [
    (Story) => (
      <div style={{ padding: 'var(--padding-1000)', background: 'linear-gradient(90deg, var(--color-chart-series-1), var(--color-chart-series-2))' }}>
        <Story />
      </div>
    ),
  ],
};
