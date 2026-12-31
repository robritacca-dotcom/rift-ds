import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Button } from '../components/Button/Button';
import { PageOpenedCard } from './PageOpenedCard';
import { ScreenReceipt, ScreenReceiptStack } from './ScreenReceipt';

/**
 * The receipt for something done to the screen that changed no record and
 * asked no permission: one row, with a check, what was done and one way back.
 * A page opened and a control set are both this row, and several from one
 * request stack.
 */
const meta = {
  title: 'Chat/ScreenReceipt',
  component: ScreenReceipt,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  args: { line: 'Density changed to Compact', label: 'Density changed to Compact' },
} satisfies Meta<typeof ScreenReceipt>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A control set: what it reads now. */
export const Default: Story = {};

/** With its way back at the row's end: a compact tertiary Button, whose press is the person speaking. */
export const WithUndo: Story = {
  args: { onUndo: fn() } as never,
  render: ({ line, label, ...rest }) => (
    <ScreenReceipt
      line={line}
      label={label}
      action={
        <Button size="compact" variant="tertiary" tone="neutral" iconLeft="undo" onClick={(rest as { onUndo?: () => void }).onUndo}>
          Undo
        </Button>
      }
    />
  ),
  play: async ({ canvasElement, args }) => {
    const row = within(canvasElement).getByRole('group', { name: 'Density changed to Compact' });
    await userEvent.click(within(row).getByRole('button', { name: 'Undo' }));
    await expect((args as { onUndo?: unknown }).onUndo).toHaveBeenCalledTimes(1);
  },
};

/** A value with a colour of its own shows it as a swatch after its name: a theme, say. */
export const WithSwatch: Story = {
  args: { line: 'Theme changed to Signal', label: 'Theme changed to Signal', swatch: 'rebeccapurple' },
  play: async ({ canvasElement }) => {
    const swatch = canvasElement.querySelector('.ds-chat-card-swatch');
    await expect(swatch).not.toBeNull();
    await expect(swatch).toHaveAttribute('aria-hidden', 'true');
  },
};

/** A page opened: its name is a link to it, and its way back, named for the page they left, goes back. */
export const PageOpened: Story = {
  render: () => (
    <PageOpenedCard
      title="Accounts"
      path="/accounts"
      back={
        <Button size="compact" variant="tertiary" tone="neutral" iconLeft="arrow_back">
          Home
        </Button>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const row = within(canvasElement).getByRole('group', { name: 'Navigated to Accounts' });
    await expect(within(row).getByRole('link', { name: 'Accounts' })).toHaveAttribute('href', '/accounts');
    await expect(within(row).getByRole('button', { name: 'Home' })).toBeVisible();
  },
};

/** Several set in one request: a row each, as one group. */
export const Stacked: Story = {
  render: () => (
    <ScreenReceiptStack label="2 settings changed">
      <ScreenReceipt line="Theme changed to Signal" label="Theme changed to Signal" swatch="rebeccapurple" />
      <ScreenReceipt line="Density changed to Compact" label="Density changed to Compact" />
    </ScreenReceiptStack>
  ),
  play: async ({ canvasElement }) => {
    const stack = within(canvasElement).getByRole('group', { name: '2 settings changed' });
    await expect(within(stack).getAllByRole('group')).toHaveLength(2);
  },
};
