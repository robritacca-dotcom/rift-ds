import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { InspectorSegmentedControl } from './InspectorSegmentedControl';

const meta = {
  title: 'Components/InspectorSegmentedControl',
  component: InspectorSegmentedControl,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: ['default', 'compact'] },
    disabled: { control: 'boolean' },
  },
  args: {
    label: 'Elevation',
    defaultValue: 'default',
    options: [
      { value: 'default', label: 'Default' },
      { value: 'flat', label: 'Flat' },
      { value: 'soft', label: 'Soft' },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ width: 280 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InspectorSegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Compact: Story = {
  args: { size: 'compact' },
};

export const TwoChoices: Story = {
  args: {
    label: 'Transport',
    defaultValue: 'sim',
    options: [
      { value: 'sim', label: 'Simulated' },
      { value: 'live', label: 'Live' },
    ],
  },
};

/** One radiogroup: arrow keys move the selection between segments. */
export const Keyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('radiogroup', { name: 'Elevation' })).toBeInTheDocument();
    const first = canvas.getByRole('radio', { name: 'Default' });
    await expect(first).toBeChecked();
    first.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('radio', { name: 'Flat' })).toBeChecked();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(first).toBeChecked();
  },
};

export const DisabledOption: Story = {
  args: {
    options: [
      { value: 'default', label: 'Default' },
      { value: 'flat', label: 'Flat' },
      { value: 'soft', label: 'Soft', disabled: true },
    ],
  },
};

export const Disabled: Story = {
  args: { disabled: true },
};

/** The rule that darkens the pill under a hovered chosen chip parses: a :has() nested in another would be thrown away whole. */
export const ChosenHover: Story = {
  name: 'Chosen chip hover',
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('.ds-inspector-segmented-control--pill-ready')).not.toBeNull());
    const selectors: string[] = [];
    const walk = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSStyleRule) selectors.push(rule.selectorText);
        if ('cssRules' in rule && (rule as CSSGroupingRule).cssRules) walk((rule as CSSGroupingRule).cssRules);
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try { walk(sheet.cssRules); } catch { /* a cross-origin sheet */ }
    }
    await expect(selectors.some((s) => s.includes('segment:hover :checked') && s.includes('__pill'))).toBe(true);
  },
};
