import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { Stat } from './Stat';
import { Panel } from '../Panel/Panel';
import { Sparkline } from '../Sparkline/Sparkline';

const meta = {
  title: 'Components/Stat',
  component: Stat,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    delta: { control: 'text' },
    trend: {
      control: 'select',
      options: ['up', 'down', 'neutral'],
    },
    sentiment: {
      control: 'select',
      options: [undefined, 'positive', 'negative', 'neutral'],
    },
    deltaPlacement: {
      control: 'select',
      options: ['stacked', 'inline', 'auto'],
    },
    size: {
      control: 'select',
      options: ['default', 'large'],
    },
    captionPlacement: {
      control: 'select',
      options: ['head', 'label'],
    },
  },
  args: {
    value: '~900%',
    label: 'Successful generations',
  },
} satisfies Meta<typeof Stat>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    value: '3.8M',
    label: 'Monthly customer interactions',
  },
};

export const WithTrendUp: Story = {
  args: {
    value: '~900%',
    label: 'Successful generations',
    delta: 'after clash visualisation',
    trend: 'up',
  },
};

export const WithTrendDown: Story = {
  args: {
    value: '42%',
    label: 'Time to outcome',
    delta: 'faster than baseline',
    trend: 'down',
  },
};

/**
 * `sentiment` colours the delta apart from the arrow: a fall that is good
 * news (a reply time) is a down arrow in the positive colour, and a rise that
 * is bad news (a churn rate) an up arrow in the negative one. Without it the
 * colour follows the arrow, as the third stat shows.
 */
export const Sentiment: Story = {
  args: { value: '', label: '' },
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--gap-1000)' }}>
      <Stat value="4m 12s" label="Median first reply" trend="down" sentiment="positive" delta="3 min faster" />
      <Stat value="2.8%" label="Monthly churn" trend="up" sentiment="negative" delta="+0.4 pts" />
      <Stat value="1,284" label="Open tasks" trend="down" delta="-6.2%" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const colourOf = (text: string) => getComputedStyle(canvas.getByText(text)).color;
    const arrowOf = (text: string) => canvas.getByText(text).querySelector('.material-symbols-rounded')?.textContent;
    // The arrow is the trend's; the colour is the sentiment's.
    await expect(arrowOf('3 min faster')).toBe('arrow_downward');
    await expect(arrowOf('+0.4 pts')).toBe('arrow_upward');
    // A plain falling delta is the negative colour: good news down departs
    // from it, and bad news up wears it.
    await expect(colourOf('3 min faster')).not.toBe(colourOf('-6.2%'));
    await expect(colourOf('+0.4 pts')).toBe(colourOf('-6.2%'));
  },
};

export const InlineDelta: Story = {
  args: {
    value: '$24,380',
    label: 'Ad spend',
    delta: '+8.4%',
    trend: 'up',
    deltaPlacement: 'inline',
  },
};

// The same stat at two widths: inline in the wide tile, the delta under
// the label in the narrow one (a two-up KPI grid on a phone).
export const AutoDelta: Story = {
  args: {
    value: '$24,380',
    label: 'Ad spend',
    delta: '+8.4%',
    trend: 'up',
    deltaPlacement: 'auto',
  },
  render: (args) => (
    <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
      <div style={{ width: '320px' }}>
        <Stat {...args} />
      </div>
      <div style={{ width: '160px' }}>
        <Stat {...args} />
      </div>
    </div>
  ),
};

export const Large: Story = {
  args: {
    value: '95%+',
    label: 'Reduction in modelling effort',
    size: 'large',
  },
};

/** A KPI tile: an icon and the period on top, the figures, then the metric's recent history. The tile's surface is a bordered Panel. */
export const KpiTile: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px', maxWidth: '760px' }}>
      <Panel bordered>
        <Stat icon="shopping_bag" caption="Last 30 days" value="1,284" label="Orders" trend="up" delta="+12% vs prior period">
          <Sparkline data={[8, 9, 7, 11, 12, 10, 14, 13, 16]} tone="positive" />
        </Stat>
      </Panel>
      <Panel bordered>
        <Stat icon="schedule" caption="Last 30 days" value="2.4 days" label="Average lead time" trend="down" delta="-0.3 days">
          <Sparkline data={[3.1, 2.9, 3, 2.8, 2.6, 2.7, 2.5, 2.4]} tone="neutral" />
        </Stat>
      </Panel>
    </div>
  ),
};

/** `captionPlacement="label"` puts the caption on a second line under the label, in each delta placement, leaving the head to the icon. */
export const CaptionUnderLabel: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px', maxWidth: '760px' }}>
      <Panel bordered>
        <Stat icon="shopping_bag" caption="Last 30 days" captionPlacement="label" value="1,284" label="Orders" trend="up" delta="+12% vs prior period" />
      </Panel>
      <Panel bordered>
        <Stat caption="Last 30 days" captionPlacement="label" deltaPlacement="inline" value="2.4 days" label="Average lead time" trend="down" delta="-0.3 days" />
      </Panel>
      <Panel bordered>
        <Stat icon="payments" caption="Since Jan 1" captionPlacement="label" deltaPlacement="auto" value="$48.2k" label="Revenue" trend="up" delta="+8%" />
      </Panel>
    </div>
  ),
};

// A metrics band as used on case-study pages
export const MetricsBand: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: '48px', flexWrap: 'wrap' }}>
      <Stat value="~900%" label="Successful generations" trend="up" delta="clash visualisation" />
      <Stat value="~400%" label="Solution analysis" trend="up" delta="same release" />
      <Stat value="42%" label="Faster outcomes" />
      <Stat value="95%+" label="Modelling effort reduced" />
    </div>
  ),
};

/** While its data is being fetched, the component holds a placeholder in its own shape. */
export const Loading: Story = {
  ...Default,
  args: { ...Default.args, loading: true },
};
