import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ToggleGroup } from './ToggleGroup';

const meta = {
  title: 'Components/ToggleGroup',
  component: ToggleGroup,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: ['default', 'compact'] },
    tone: { control: 'select', options: ['default', 'neutral'] },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof ToggleGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TextItems: Story = {
  args: {
    items: [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ],
    value: 'center',
  },
};

export const IconItems: Story = {
  args: {
    items: [
      { value: 'bold', label: 'format_bold', icon: true },
      { value: 'italic', label: 'format_italic', icon: true },
      { value: 'underline', label: 'format_underlined', icon: true },
    ],
    value: ['bold'],
    multiple: true,
  },
};

export const Compact: Story = {
  args: {
    items: [
      { value: 'grid', label: 'grid_view', icon: true },
      { value: 'list', label: 'view_list', icon: true },
    ],
    value: 'grid',
    size: 'compact',
  },
};

export const Neutral: Story = {
  args: {
    items: [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ],
    value: 'center',
    tone: 'neutral',
  },
};

export const Disabled: Story = {
  args: {
    items: [
      { value: 'a', label: 'Option A' },
      { value: 'b', label: 'Option B' },
      { value: 'c', label: 'Option C' },
    ],
    value: 'a',
    disabled: true,
  },
};

/** No `value`: the group keeps its own selection, starting from `defaultValue`. */
export const Uncontrolled: Story = {
  args: {
    items: [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ],
    defaultValue: 'left',
    'aria-label': 'Alignment',
  },
  play: async ({ canvas, userEvent }) => {
    const right = canvas.getByRole('button', { name: 'Right' });
    await userEvent.click(right);
    await expect(right).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('button', { name: 'Left' })).toHaveAttribute('aria-pressed', 'false');
  },
};

/**
 * Keyboard focus draws the system ring outside the item. The strip does not
 * clip it, and a selected neighbour does not paint over it.
 */
export const KeyboardFocus: Story = {
  args: {
    items: [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ],
    defaultValue: 'center',
    'aria-label': 'Alignment',
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.tab();
    const left = canvas.getByRole('button', { name: 'Left' });
    await expect(left).toHaveFocus();
    const ring = getComputedStyle(left);
    await expect(ring.outlineStyle).toBe('solid');
    await expect(ring.outlineWidth).toBe('2px');
    const strip = canvasElement.querySelector('.ds-toggle-group') as HTMLElement;
    await expect(getComputedStyle(strip).overflow).toBe('visible');
  },
};

export const AllVariants: Story = {
  args: { items: [] },
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'flex-start' }}>
      <ToggleGroup
        items={[
          { value: 'left', label: 'Left' },
          { value: 'center', label: 'Center' },
          { value: 'right', label: 'Right' },
        ]}
        value="center"
      />
      <ToggleGroup
        items={[
          { value: 'bold', label: 'format_bold', icon: true },
          { value: 'italic', label: 'format_italic', icon: true },
          { value: 'underline', label: 'format_underlined', icon: true },
        ]}
        value={['bold', 'italic']}
        multiple
      />
      <ToggleGroup
        items={[
          { value: 'grid', label: 'grid_view', icon: true },
          { value: 'list', label: 'view_list', icon: true },
        ]}
        value="grid"
        size="compact"
      />
    </div>
  ),
};
