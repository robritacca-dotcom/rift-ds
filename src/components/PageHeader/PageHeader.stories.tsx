import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { BREAKPOINT_PHONE_PX, mediaBelow } from '../../tokens/breakpoints';
import { PageHeader } from './PageHeader';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import { Tooltip } from '../Tooltip/Tooltip';

const meta = {
  title: 'Components/PageHeader',
  component: PageHeader,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    headingLevel: { control: 'inline-radio', options: [1, 2] },
  },
  args: {
    title: 'Projects',
    description: 'Everything your team is working on, with who owns it and when it is due.',
    breadcrumb: [{ label: 'Workspace', href: '#' }, { label: 'Projects' }],
    actions: (
      <>
        <Button label="Export" variant="secondary" />
        <Button label="New project" iconLeft="add" />
      </>
    ),
  },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The full header: where the page sits, its title and purpose, and its actions. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Projects' })).toBeInTheDocument();
    await expect(canvas.getByRole('navigation')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'New project' })).toBeInTheDocument();
  },
};

/** Only a title: the rest is optional. */
export const TitleOnly: Story = {
  args: { breadcrumb: undefined, description: undefined, actions: undefined },
};

/** A mark before the title: the description sits under the title, never under the mark. */
export const WithMedia: Story = {
  args: { title: 'Northwind', description: 'Wholesale, customer since 2024', media: <Avatar name="Northwind" size="lg" /> },
  play: async ({ canvas }) => {
    const title = canvas.getByRole('heading', { level: 1, name: 'Northwind' }).getBoundingClientRect();
    const words = canvas.getByText('Wholesale, customer since 2024').getBoundingClientRect();
    await expect(Math.abs(title.left - words.left)).toBeLessThanOrEqual(1);
  },
};

/** In a narrow column the actions take the row under the text and share it. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '360px' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const text = canvasElement.querySelector('.ds-page-header__text')!.getBoundingClientRect();
    const actions = canvasElement.querySelector('.ds-page-header__actions')!.getBoundingClientRect();
    await expect(actions.top).toBeGreaterThanOrEqual(text.bottom - 1);
  },
};

/**
 * Narrow, with actions of mixed kinds: a button inside a Tooltip fills the
 * share its wrapper takes, and an icon-only action keeps its own box.
 */
export const NarrowMixedActions: Story = {
  args: {
    actions: (
      <>
        <Tooltip content="Download every project as a spreadsheet">
          <Button label="Export" variant="secondary" />
        </Tooltip>
        <Button label="New project" iconLeft="add" />
        <IconButton icon="more_horiz" label="More actions" />
      </>
    ),
  },
  decorators: Narrow.decorators,
  play: async ({ canvas, canvasElement }) => {
    const exportButton = canvas.getByRole('button', { name: 'Export' });
    const wrapper = exportButton.parentElement!;
    await expect(Math.abs(exportButton.getBoundingClientRect().width - wrapper.getBoundingClientRect().width)).toBeLessThan(1);
    const more = canvasElement.querySelector('.ds-icon-button')!.getBoundingClientRect();
    await expect(Math.abs(more.width - more.height)).toBeLessThan(1);
  },
};

/** Narrow, with a SegmentedControl: it keeps its own box and starts under the text. */
export const NarrowSegmentedControl: Story = {
  args: {
    actions: (
      <SegmentedControl
        aria-label="View"
        defaultValue="map"
        segments={[
          { value: 'map', label: 'Map' },
          { value: 'globe', label: 'Globe' },
        ]}
      />
    ),
  },
  decorators: Narrow.decorators,
  play: async ({ canvasElement }) => {
    const track = canvasElement.querySelector('.ds-segmented-control')!.getBoundingClientRect();
    const last = [...canvasElement.querySelectorAll('[role=tab], [role=radio]')].at(-1)!.getBoundingClientRect();
    await expect(track.right - last.right).toBeLessThan(8);
    await expect(Math.abs(track.left - canvasElement.querySelector('h1')!.getBoundingClientRect().left)).toBeLessThan(1);
  },
};

/** A header inside a tab or a pane, one level down the outline. */
export const SecondLevel: Story = {
  args: { headingLevel: 2, breadcrumb: undefined, title: 'Members', description: 'People with access to this project.' },
};

/** `breadcrumbFromBar`: the trail shows only while an app bar has handed it over (an AppToolbar with `leadingOverflow="page"` in the same AppLayout, too narrow to show it whole) and always on a phone. Alone and wider than a phone, as here, the header starts at its title. */
export const BreadcrumbFromBar: Story = {
  args: { breadcrumbFromBar: true },
  play: async ({ canvasElement }) => {
    const header = canvasElement.querySelector('.ds-page-header')!;
    await expect(header).toHaveClass('ds-page-header--breadcrumb-from-bar');
    const trail = canvasElement.querySelector<HTMLElement>('.ds-page-header__breadcrumb')!;
    const phone = window.matchMedia(mediaBelow(BREAKPOINT_PHONE_PX)).matches;
    await expect(getComputedStyle(trail).display === 'none').toBe(!phone);
  },
};
