import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { InterruptCard, type InterruptCardOption } from './InterruptCard';
import { Button } from '../Button/Button';
import { ToolCall } from '../ToolCall/ToolCall';
import { CodeBlock } from '../CodeBlock/CodeBlock';

const APPROVAL_OPTIONS: InterruptCardOption[] = [
  { value: 'allow-once', label: 'Allow once', icon: 'check', variant: 'primary', answeredLabel: 'Allowed once' },
  { value: 'allow-always', label: 'Always allow', icon: 'done_all', answeredVariant: 'positive', answeredLabel: 'Always allowed' },
  { value: 'deny', label: 'Deny', icon: 'block', answeredVariant: 'error', answeredLabel: 'Denied' },
];

const WRITE_ARGS = `{
  "path": "src/routes/checkout.ts",
  "bytes": 2048
}`;

const meta = {
  title: 'Components/InterruptCard',
  component: InterruptCard,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  argTypes: {
    icon: { control: 'text' },
    value: { control: 'text' },
  },
  args: {
    title: 'Allow file edit?',
    description: 'The agent wants to write to src/routes/checkout.ts.',
    options: APPROVAL_OPTIONS,
  },
  decorators: [
    (Story) => (
      <div style={{ width: '480px', maxWidth: '100%' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InterruptCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The intended pairing: a pending ToolCall in the detail slot showing what wants to run. */
export const WithToolCall: Story = {
  args: {
    children: (
      <ToolCall name="write_file" status="pending" summary="src/routes/checkout.ts">
        <CodeBlock code={WRITE_ARGS} language="json" />
      </ToolCall>
    ),
  },
};

/** A destructive approval takes `tone: 'destructive'`, which renders Button's destructive tone. */
export const DangerOption: Story = {
  args: {
    title: 'Delete 3 files?',
    description: 'This removes the generated fixtures and cannot be undone.',
    icon: 'warning',
    options: [
      { value: 'delete', label: 'Delete', variant: 'secondary', tone: 'destructive' },
      { value: 'cancel', label: 'Cancel' },
    ],
  },
};

/** With `value` set the decision is made: the buttons give way to a badge in the status the choice records. */
export const Answered: Story = {
  args: {
    value: 'allow-once',
  },
};

/** An answer that a settings page also shows: `answeredIcon` and `answeredVariant` give the read-out that page's own icon and colour. */
export const AnsweredAsSetting: Story = {
  args: {
    title: 'Let the agent send invoices?',
    description: 'Always allow stops it asking again.',
    value: 'once',
    options: [
      { value: 'once', label: 'Allow once', icon: 'check', variant: 'primary', answeredLabel: 'Allowed once', answeredVariant: 'warning', answeredIcon: 'check' },
      { value: 'always', label: 'Always allow', icon: 'done_all', answeredLabel: 'Always allowed', answeredVariant: 'positive', answeredIcon: 'done_all' },
      { value: 'no', label: 'Keep blocked', answeredLabel: 'Kept blocked', answeredVariant: 'error', answeredIcon: 'block' },
    ],
  },
};

/** Fully controlled wiring: `onValueChange` reports the choice and `value` renders it. */
const InteractiveDemo = () => {
  const [value, setValue] = useState<string | undefined>(undefined);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
      <InterruptCard
        title="Allow file edit?"
        description="The agent wants to write to src/routes/checkout.ts."
        options={APPROVAL_OPTIONS}
        value={value}
        onValueChange={setValue}
      />
      {value !== undefined && (
        <Button
          variant="tertiary"
          size="compact"
          label="Reset"
          onClick={() => setValue(undefined)}
        />
      )}
    </div>
  );
};

export const Interactive: Story = {
  render: () => <InteractiveDemo />,
};

/** Each option leads with its icon, drawn and never read, and the description is the card's body under the header's rule. */
export const OptionIcons: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buttons = ['Allow once', 'Always allow', 'Deny'].map((name) => canvas.getByRole('button', { name }));
    await expect(buttons.map((button) => button.querySelector('.material-symbols-rounded')?.textContent)).toEqual(['check', 'done_all', 'block']);
    for (const button of buttons) await expect(button.querySelector('.ds-button__icon')).toBeVisible();
    const header = canvasElement.querySelector<HTMLElement>('.ds-interrupt-card__header')!;
    const description = canvas.getByText('The agent wants to write to src/routes/checkout.ts.');
    await expect(header.contains(description)).toBe(false);
    await expect(description.getBoundingClientRect().top).toBeGreaterThanOrEqual(header.getBoundingClientRect().bottom);
  },
};

/** At a docked chat's resting width the options answer in words alone, on one line. */
export const OptionsInANarrowCard: Story = {
  decorators: [(Story) => <div style={{ inlineSize: 380 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole('button');
    for (const button of buttons) await expect(button.querySelector('.ds-button__icon')).not.toBeVisible();
    await expect(new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().top))).size).toBe(1);
  },
};

/** In a chat on a small phone, three options do not fit one line: the last takes a line of its own, and every button keeps its label whole. */
export const NarrowOptionsWrap: Story = {
  decorators: [(Story) => <div style={{ inlineSize: 256 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>('.ds-interrupt-card')!;
    const footer = card.querySelector<HTMLElement>('.ds-interrupt-card__options')!;
    const edge = card.getBoundingClientRect().right;
    for (const button of footer.querySelectorAll<HTMLElement>('button')) {
      await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
      const label = button.querySelector<HTMLElement>('.ds-button__text') ?? button;
      await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth + 1);
    }
  },
};
