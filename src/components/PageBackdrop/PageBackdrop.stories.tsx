import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { PageBackdrop } from './PageBackdrop';
import { Globe } from '../Globe/Globe';
import { MapLegend } from '../MapLegend/MapLegend';
import { PageHeader } from '../PageHeader/PageHeader';
import { Panel } from '../Panel/Panel';
import { Text } from '../Text/Text';
import { WorldMap } from '../WorldMap/WorldMap';

const OFFICES = [
  { id: 'lisbon', lat: 38.72, lng: -9.14, label: 'Lisbon', color: 'var(--color-chart-series-1)' },
  { id: 'nairobi', lat: -1.29, lng: 36.82, label: 'Nairobi', color: 'var(--color-chart-series-2)' },
  { id: 'osaka', lat: 34.69, lng: 135.5, label: 'Osaka', color: 'var(--color-chart-series-1)' },
];

const opening = (
  <>
    <PageHeader title="Offices" />
    <MapLegend title="Offices" items={[{ glyph: '●', label: 'Open now' }]} style={{ alignSelf: 'flex-start', marginBlockStart: 'auto' }} />
  </>
);

const meta = {
  title: 'Components/PageBackdrop',
  component: PageBackdrop,
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
  argTypes: {
    fade: { control: 'select', options: ['edges', 'none'] },
    parallax: { control: 'boolean' },
  },
  args: {
    scene: <WorldMap points={OFFICES} fit="cover" showLabels graticuleStep={0} label="Offices by city" />,
    children: opening,
  },
  decorators: [
    (Story) => (
      <div style={{ position: 'relative', padding: 'var(--padding-500)', overflow: 'hidden' }}>
        <Story />
        <Panel surface="glass" bordered style={{ position: 'relative' }}>
          <Text>What follows rises over the foot of the scene.</Text>
        </Panel>
      </div>
    ),
  ],
} satisfies Meta<typeof PageBackdrop>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The scene bleeds to the column’s edges and dissolves into the page, with the title and the key over it. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    /* The gaps pass presses to the scene; what stands over it takes its own. */
    const content = canvasElement.querySelector('.ds-page-backdrop__content')!;
    await expect(getComputedStyle(content).pointerEvents).toBe('none');
    await expect(getComputedStyle(content.firstElementChild!.firstElementChild!).pointerEvents).toBe('auto');
  },
};

/** A globe ends on its own, so nothing fades it. */
export const Whole: Story = {
  args: {
    fade: 'none',
    scene: (
      <div style={{ display: 'flex', justifyContent: 'center', height: '100%' }}>
        <Globe points={OFFICES} autoRotate={0} label="Offices by city" style={{ height: '100%', width: 'auto' }} />
      </div>
    ),
  },
};
