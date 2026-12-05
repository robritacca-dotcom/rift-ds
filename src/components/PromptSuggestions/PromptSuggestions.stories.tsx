import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { PromptSuggestions } from './PromptSuggestions';
import { Textarea } from '../Textarea/Textarea';

const meta = {
  title: 'Components/PromptSuggestions',
  component: PromptSuggestions,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    layout: {
      control: 'inline-radio',
      options: ['scroll', 'wrap', 'stack', 'tiles', 'cards', 'list'],
    },
    size: {
      control: 'inline-radio',
      options: ['default', 'compact'],
    },
    'aria-label': {
      control: 'text',
    },
  },
  args: {
    suggestions: [
      { id: 'plan', label: 'Plan a weekend trip' },
      { id: 'recipe', label: 'Suggest a dinner recipe' },
      { id: 'email', label: 'Draft a polite follow-up' },
      { id: 'explain', label: 'Explain this like I am five' },
    ],
  },
} satisfies Meta<typeof PromptSuggestions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithIcons: Story = {
  args: {
    suggestions: [
      { id: 'ideas', label: 'Brainstorm ideas', icon: 'lightbulb' },
      { id: 'summarise', label: 'Summarise a document', icon: 'description' },
      { id: 'translate', label: 'Translate a phrase', icon: 'translate' },
      { id: 'code', label: 'Write a script', icon: 'code' },
    ],
  },
};

/** The quieter row, for placements alongside a live conversation. */
export const Compact: Story = {
  args: {
    size: 'compact',
    suggestions: [
      { id: 'shorter', label: 'Make it shorter' },
      { id: 'formal', label: 'More formal' },
      { id: 'example', label: 'Give an example' },
    ],
  },
};

/** Constrained width so the row scrolls and the edge fades show. */
export const Overflowing: Story = {
  args: {
    suggestions: [
      { id: 'trip', label: 'Plan a weekend trip' },
      { id: 'recipe', label: 'Suggest a dinner recipe' },
      { id: 'email', label: 'Draft a polite follow-up' },
      { id: 'quiz', label: 'Quiz me on capitals' },
      { id: 'poem', label: 'Write a short poem' },
      { id: 'budget', label: 'Sketch a monthly budget' },
      { id: 'workout', label: 'Build a workout plan' },
      { id: 'story', label: 'Tell me a bedtime story' },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '420px' }}>
        <Story />
      </div>
    ),
  ],
};

/**
 * One suggestion per line. For a narrow column, where a wrapped row breaks
 * wherever the labels run out of room and the ragged edge reads as an
 * accident rather than a list.
 */
export const Stacked: Story = {
  args: {
    layout: 'stack',
    suggestions: [
      { id: 'philosophy', label: "Describe the team's design philosophy" },
      { id: 'recent', label: 'What has the team shipped recently?' },
      { id: 'system', label: 'How does it work?' },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '420px' }}>
        <Story />
      </div>
    ),
  ],
};

/**
 * The row waiting for its suggestions: shimmer placeholder pills hold the
 * chips' place while they are generated, at exactly the height the real
 * chips will land at.
 */
export const Pending: Story = {
  args: {
    pending: true,
    layout: 'stack',
    suggestions: [],
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '420px' }}>
        <Story />
      </div>
    ),
  ],
};

/** The hero variant: wrapped and centred for an empty conversation. */
export const Wrapped: Story = {
  args: {
    layout: 'wrap',
    suggestions: [
      { id: 'ideas', label: 'Brainstorm ideas', icon: 'lightbulb' },
      { id: 'summarise', label: 'Summarise a document', icon: 'description' },
      { id: 'translate', label: 'Translate a phrase', icon: 'translate' },
      { id: 'trip', label: 'Plan a weekend trip', icon: 'flight' },
      { id: 'recipe', label: 'Suggest a dinner recipe', icon: 'restaurant' },
    ],
    style: { justifyContent: 'center' },
  },
  decorators: [
    (Story) => (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--gap-500)',
          maxWidth: '480px',
          margin: '0 auto',
          textAlign: 'center',
        }}
      >
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          What would you like to do today?
        </p>
        <Story />
      </div>
    ),
  ],
};

/** The row in its natural habitat, above a composer. */
export const AboveAComposer: Story = {
  render: (args) => (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--gap-200)',
        maxWidth: '520px',
      }}
    >
      <PromptSuggestions {...args} />
      <Textarea aria-label="Message" placeholder="Message the assistant" resize="none" />
    </div>
  ),
};

/** Tiles: an even row of quiet blocks, each an icon over a label and what it leads to. */
export const Tiles: Story = {
  args: {
    layout: 'tiles',
    suggestions: [
      { id: 'reports', icon: 'bar_chart', label: 'Reports', description: 'Revenue and margin' },
      { id: 'invoices', icon: 'receipt_long', label: 'Invoices', description: '23 open' },
      { id: 'pipeline', icon: 'filter_alt', label: 'Pipeline', description: '$1.2M in play' },
      { id: 'team', icon: 'group', label: 'Team', description: '3 out this week' },
    ],
  },
};

/** Cards: each suggestion under a tinted cover, the label over the question it asks. */
export const Cards: Story = {
  args: {
    layout: 'cards',
    suggestions: [
      {
        id: 'quarter',
        icon: 'insights',
        label: 'Sum up the quarter',
        description: 'How did we do this quarter against plan?',
      },
      {
        id: 'invoices',
        icon: 'receipt_long',
        label: 'Chase what is owed',
        description: 'Which invoices are overdue, and who should I nudge?',
      },
      {
        id: 'forecast',
        icon: 'trending_up',
        label: 'Forecast next month',
        description: 'What does next month look like?',
      },
    ],
  },
};

/** List: one panel of example rows, each a dot, a label and its description; `numbered` adds keycaps and lets 1 to 9 pick a row outside a text field, and `title` names the set. Pressing a digit picks its row. */
export const List: Story = {
  args: {
    layout: 'list',
    numbered: true,
    title: 'Start from an example',
    onValueChange: fn(),
    suggestions: [
      { id: 'quarter', label: 'Sum up the quarter', description: 'Revenue against plan' },
      { id: 'invoices', label: 'Chase what is owed', description: 'Overdue invoices and who to nudge' },
      { id: 'hiring', label: 'Plan the next hire', description: 'Budget, role and timing' },
    ],
  },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole('list', { name: 'Start from an example' })).toBeInTheDocument();
    const second = canvas.getByRole('button', { name: /Chase what is owed/ });
    await expect(second).toHaveAttribute('aria-keyshortcuts', '2');
    await userEvent.keyboard('2');
    await waitFor(() => expect(args.onValueChange).toHaveBeenCalledWith('invoices'));
  },
};

/** Stacked list rows: `listRows="stacked"` sets each label over its description on every width, and without a `title` the list is named by `aria-label`. */
export const ListStacked: Story = {
  args: {
    layout: 'list',
    listRows: 'stacked',
    numbered: true,
    'aria-label': 'Examples',
    onValueChange: fn(),
    suggestions: [
      { id: 'quarter', label: 'Sum up the quarter', description: 'Revenue against plan' },
      { id: 'invoices', label: 'Chase what is owed', description: 'Overdue invoices and who to nudge' },
      { id: 'hiring', label: 'Plan the next hire', description: 'Budget, role and timing' },
    ],
  },
  play: async ({ canvas }) => {
    const list = canvas.getByRole('list', { name: 'Examples' });
    await expect(list).toHaveClass('ds-prompt-suggestions--stacked-rows');
    const text = list.querySelector('.ds-prompt-suggestions__text');
    await expect(text && getComputedStyle(text).flexDirection).toBe('column');
  },
};

/** The list at a small phone's width: a description that does not fit beside its label drops to its own line, never cut. */
export const ListNarrow: Story = {
  args: { ...List.args, onValueChange: undefined },
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const description = canvas.getByText('Overdue invoices and who to nudge');
    await expect(description.scrollWidth).toBeLessThanOrEqual(description.clientWidth);
  },
};

/** Blocks hold their place while generating, the same as the chips. */
export const CardsPending: Story = {
  args: {
    layout: 'cards',
    pending: true,
    suggestions: [],
  },
};


/** `value` keeps the choice on screen: the taken suggestion checked, the rest dimmed, none tappable. */
export const Kept: Story = {
  args: { layout: 'stack', value: 'recipe' },
  play: async ({ canvas }) => {
    await expect(canvas.queryAllByRole('button')).toHaveLength(0);
    await expect(canvas.getByText('(chosen)', { exact: false })).toBeInTheDocument();
  },
};
