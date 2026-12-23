import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Icon } from './Icon';

const meta = {
  title: 'Components/Icon',
  component: Icon,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['500', '600', '800', '1200'] },
    tone: { control: 'inline-radio', options: ['default', 'neutral', 'inherit'] },
    round: { control: 'boolean' },
  },
  args: { name: 'settings' },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Decorative by default: hidden from assistive tech, since the text beside it says what it means. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.ds-icon')).toHaveAttribute('aria-hidden', 'true');
  },
};

/** Every step of the icon scale. */
export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--gap-400)' }}>
      {(['500', '600', '800', '1200'] as const).map((size) => (
        <Icon key={size} {...args} size={size} />
      ))}
    </div>
  ),
};

/** The tones: the primary icon colour, the quieter secondary, and the colour of the text around it. */
export const Tones: Story = {
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--gap-400)' }}>
      <Icon {...args} tone="default" />
      <Icon {...args} tone="neutral" />
      <span style={{ color: 'var(--color-status-error-text)' }}>
        <Icon {...args} name="error" tone="inherit" /> Inherits
      </span>
    </div>
  ),
};

/** The filled form, as a selected item draws it. */
export const Filled: Story = {
  args: { name: 'star', filled: true },
};

/** On a round tile: the mark at the head of a stat card or a list row. */
export const Tile: Story = {
  args: { name: 'payments', tile: true, size: '500' },
};

/** A tile as a true circle whatever the theme's radius. */
export const RoundTile: Story = {
  args: { name: 'payments', tile: true, round: true, size: '500' },
};

/** `inline` draws the tile as a small mark beside a name: the icon's own size across, the glyph two thirds of it, and no underline on the glyph inside a link. */
export const InlineTile: Story = {
  args: { name: 'storefront', tile: true, inline: true, accent: 'cobalt' },
  render: (args) => (
    <a href="#clients" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--gap-200)', textDecoration: 'underline' }}>
      <Icon {...args} />
      Harbour and Pine
    </a>
  ),
  play: async ({ canvasElement }) => {
    const tile = canvasElement.querySelector('.ds-icon--inline') as HTMLElement;
    const glyph = tile.querySelector('.ds-icon__glyph') as HTMLElement;
    // The tile is the icon's size across, and the glyph two thirds of it, centred.
    await expect(tile.offsetWidth).toBe(24);
    await expect(glyph.offsetWidth).toBe(16);
    const [outer, inner] = [tile.getBoundingClientRect(), glyph.getBoundingClientRect()];
    await expect(Math.abs(outer.left + outer.width / 2 - (inner.left + inner.width / 2))).toBeLessThan(1);
    await expect(Math.abs(outer.top + outer.height / 2 - (inner.top + inner.height / 2))).toBeLessThan(1);
    // Out of the flow, so the link's underline never reaches it.
    await expect(getComputedStyle(glyph).position).toBe('absolute');
  },
};

/** `accent` colours a tile in one of the ambient accent roles: the accent as a soft fill and the glyph in the accent. A mark for one of a set of things, never an action. */
export const AccentTiles: Story = {
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--gap-300)' }}>
      {(['coral', 'violet', 'cobalt', 'amber', 'gold', 'mint'] as const).map((accent) => (
        <Icon key={accent} {...args} name="language" tile accent={accent} size="500" />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const tiles = canvasElement.querySelectorAll('.ds-icon--accent');
    await expect(tiles).toHaveLength(6);
    // The glyph wears the accent, not the tile's default ink.
    const tile = tiles[0] as HTMLElement;
    await expect(getComputedStyle(tile).color).not.toBe(getComputedStyle(tile).backgroundColor);
  },
};

const LOGO = 'M12 2 22 20H2z';

/** `path` draws a logo in place of a symbol, and `tileColor` its own colour: a tint, or `solid` as an app's icon is. */
export const LogoTiles: Story = {
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--gap-300)' }}>
      <Icon {...args} name={undefined} path={LOGO} />
      <Icon {...args} name={undefined} path={LOGO} tile inline size="800" tileColor="var(--color-core-accent-violet)" />
      <Icon {...args} name={undefined} path={LOGO} tile inline size="800" tileColor="var(--color-core-accent-violet)" solid />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [plain, tint, solid] = [...canvasElement.querySelectorAll<HTMLElement>('.ds-icon')];
    await expect(plain.querySelector('svg')!.getBoundingClientRect().width).toBe(24);
    await expect(tint.offsetWidth).toBe(32);
    // The tint's logo wears the colour the solid tile is filled with.
    await expect(getComputedStyle(solid).backgroundColor).toBe(getComputedStyle(tint).color);
  },
};

/** With a label it is an image with that name, for an icon that carries meaning on its own. */
export const Labelled: Story = {
  args: { name: 'lock', label: 'Private' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Private' })).toBeInTheDocument();
  },
};
