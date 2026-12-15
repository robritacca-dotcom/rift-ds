import type { Meta, StoryObj } from '@storybook/react-vite';
import { AiButton } from './AiButton';
import { InterruptCard } from '../InterruptCard/InterruptCard';
import { PixelAvatar } from '../PixelAvatar/PixelAvatar';

const meta = {
  title: 'Components/AiButton',
  component: AiButton,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
  argTypes: {
    size: { control: 'radio', options: ['default', 'compact'] },
    state: {
      control: 'select',
      options: [undefined, 'idle', 'thinking', 'working', 'waiting', 'done', 'error'],
    },
  },
} satisfies Meta<typeof AiButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {},
};

export const CustomLabel: Story = {
  args: { label: 'Chat with the agent', icon: 'forum' },
};

/** The button holding only its icon, for a tight bar; the label stays as its accessible name and its tooltip. */
export const IconOnly: Story = {
  args: { iconOnly: true },
};

/** Open: while the button's panel is open its ring stays awake, read from `aria-expanded`, which Popover sets on its trigger. */
export const Open: Story = {
  args: { 'aria-expanded': true },
};

export const Compact: Story = {
  args: { size: 'compact' },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const Working: Story = {
  args: { state: 'working', label: 'Agent', size: 'compact' },
};

export const Waiting: Story = {
  args: { state: 'waiting', label: 'Agent', size: 'compact' },
};

/** Every status side by side at both sizes. Done and error return to the resting icon after a beat. */
export const Statuses: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      {(['default', 'compact'] as const).map((size) => (
        <div key={size} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          {(['idle', 'thinking', 'working', 'waiting', 'done', 'error'] as const).map((status) => (
            <AiButton key={status} label="Agent" size={size} state={status} />
          ))}
        </div>
      ))}
    </div>
  ),
};

/** An agent connected from outside: `logo` puts its mark in the icon seat (a PixelAvatar here, or its host's logo), and every status becomes a ring round it. */
export const OutsideAgent: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      {(['default', 'compact'] as const).map((size) => (
        <div key={size} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          {(['idle', 'working', 'waiting', 'done', 'error'] as const).map((status) => (
            <AiButton key={status} label="Scout" size={size} state={status} logo={<PixelAvatar name="Scout" variant="tile" round />} />
          ))}
        </div>
      ))}
    </div>
  ),
};

/** Waiting with a request: an InterruptCard approval opens in a panel at the button. */
export const WithRequest: Story = {
  args: {
    label: 'Agent',
    state: 'waiting',
    requestPlacement: 'bottom',
    request: (
      <InterruptCard
        bare
        title="Allow file edit?"
        description="The agent wants to write to src/routes/checkout.ts."
        options={[
          { value: 'allow-once', label: 'Allow once', variant: 'primary' },
          { value: 'deny', label: 'Deny' },
        ]}
      />
    ),
  },
  parameters: { layout: 'padded' },
  decorators: [(Story) => <div style={{ paddingBottom: 240 }}><Story /></div>],
};

export const AsLink: Story = {
  args: { label: 'Open the chat', href: '#', icon: 'forum' },
};

const exampleSummary = {
  title: 'The Meridian workspace rebuild',
  caption: '6 min read',
  text: 'A fictional walkthrough of rebuilding a workspace product on token-owned foundations, with the decisions that made the difference.',
  suggestions: [
    { id: 'deeper', label: 'Go deeper on this page' },
    { id: 'decisions', label: 'What were the key decisions?' },
  ],
};

export const WithSummary: Story = {
  args: {
    label: 'Ask the agent',
    summary: exampleSummary,
    summaryPinned: true,
  },
  parameters: {
    // Reserve room for the panel, which opens above the button.
    layout: 'centered',
  },
};

export const SummaryBelow: Story = {
  args: {
    label: 'Ask the agent',
    summary: exampleSummary,
    summaryPlacement: 'bottom',
    summaryPinned: true,
  },
};

export const SummaryOnHover: Story = {
  args: {
    label: 'Hover me',
    summary: exampleSummary,
  },
};
