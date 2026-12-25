import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import {
  QuestionCard,
  QuestionSummary,
  type QuestionCardAnswer,
  type QuestionCardProps,
  type QuestionCardQuestion,
} from './QuestionCard';

const FRAMEWORK: QuestionCardQuestion = {
  id: 'framework',
  prompt: 'Which framework?',
  options: [
    { value: 'next', label: 'Next.js' },
    { value: 'vite', label: 'Vite' },
    { value: 'remix', label: 'Remix' },
  ],
  other: true,
};

const SURFACES: QuestionCardQuestion = {
  id: 'surfaces',
  prompt: 'Which parts will you use?',
  mode: 'multi',
  options: [
    { value: 'components', label: 'Components', description: 'The React library' },
    { value: 'tokens', label: 'Tokens', description: 'The CSS custom properties alone' },
    { value: 'chat', label: 'The chat widget', description: 'With its server handler' },
  ],
  other: true,
};

const THEME: QuestionCardQuestion = {
  id: 'theme',
  prompt: 'Which look?',
  options: [
    { value: 'base', label: 'The base theme' },
    { value: 'preset', label: 'A shipped preset' },
    { value: 'own', label: 'My own brand' },
  ],
};

const meta = {
  title: 'Components/QuestionCard',
  component: QuestionCard,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  args: {
    questions: [FRAMEWORK],
    onValuesChange: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ width: '480px', maxWidth: '100%' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof QuestionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Controlled wiring, so every story shows the answered state it leads to. */
const Controlled = (props: QuestionCardProps) => {
  const [value, setValue] = useState<QuestionCardAnswer[] | undefined>(props.values);
  return (
    <QuestionCard
      {...props}
      values={value}
      onValuesChange={(answers) => {
        props.onValuesChange?.(answers);
        setValue(answers);
      }}
      onSkip={
        props.onSkip
          ? () => {
              props.onSkip?.();
              setValue([]);
            }
          : undefined
      }
    />
  );
};

/** One question, one answer: the tap is the answer, and the row stays marked once it is given. */
export const Default: Story = {
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    await expect(await canvas.findByText('Choose one')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Vite' }));
    await expect(args.onValuesChange).toHaveBeenCalledWith([{ questionId: 'framework', values: ['vite'] }]);
    // Answered: the options stay as a record, no longer buttons.
    await expect(canvas.queryByRole('button', { name: 'Vite' })).toBeNull();
    await expect(canvas.getByText('Vite')).toBeVisible();
  },
};

/** "Something else" opens a field in place of the row; Enter sends what was written. */
export const SomethingElse: Story = {
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    const row = await canvas.findByRole('button', { name: 'Something else' });
    const height = row.offsetHeight;
    await userEvent.click(row);
    const field = canvas.getByRole('textbox', { name: 'Something else' });
    await expect(field).toHaveFocus();
    /* The row keeps its shape as it opens, empty or written in. */
    await expect(field.closest('form')!.offsetHeight).toBe(height);
    await userEvent.type(field, 'Astro{Enter}');
    await expect(args.onValuesChange).toHaveBeenCalledWith([
      { questionId: 'framework', values: [], other: 'Astro' },
    ]);
  },
};

/** No options: an answer only the person can write is a field, open from the start and named by the question. */
export const Written: Story = {
  args: {
    questions: [
      { id: 'name', prompt: 'Customer name?', options: [], other: true },
      { id: 'terms', prompt: 'Payment terms?', options: [{ value: '15', label: 'Net 15' }, { value: '30', label: 'Net 30' }] },
    ],
  },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    const field = await canvas.findByRole('textbox', { name: 'Customer name?' });
    await expect(canvas.queryByText('Choose one')).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
    await userEvent.type(field, 'Bluebird Bakery{Enter}');
    await userEvent.click(await canvas.findByRole('button', { name: 'Net 30' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    /* Back on the question, the field holds what was written and has focus. */
    await expect(canvas.getByRole('textbox', { name: 'Customer name?' })).toHaveValue('Bluebird Bakery');
    await expect(canvas.getByRole('textbox', { name: 'Customer name?' })).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(args.onValuesChange).toHaveBeenCalledWith([
      { questionId: 'name', values: [], other: 'Bluebird Bakery' },
      { questionId: 'terms', values: ['30'] },
    ]);
  },
};

/** Questions that can each be skipped, one with its usual answer already picked. A skipped one comes back empty. */
export const Optional: Story = {
  args: {
    questions: [
      { id: 'name', prompt: 'Customer name?', options: [], other: true },
      { id: 'segment', prompt: 'Segment?', optional: true, options: [{ value: 'smb', label: 'Small business' }, { value: 'ent', label: 'Enterprise' }] },
      { id: 'terms', prompt: 'Payment terms?', optional: true, defaultValue: '30', options: [{ value: '15', label: 'Net 15' }, { value: '30', label: 'Net 30' }] },
      { id: 'credit', prompt: 'Credit limit?', optional: true, defaultValue: '20', options: [{ value: '20', label: '$20,000' }, { value: '80', label: '$80,000' }] },
    ],
    onSkip: fn(),
  },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    await expect(await canvas.findByRole('button', { name: 'Skip all' })).toBeVisible();
    await userEvent.type(canvas.getByRole('textbox', { name: 'Customer name?' }), 'Bluebird Bakery{Enter}');
    await userEvent.click(await canvas.findByRole('button', { name: 'Skip' }));
    /* The usual answer is on show, picked and marked as a suggestion, and Next takes it. */
    await expect(await canvas.findByRole('button', { name: 'Net 30 Suggested' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    /* A usual answer can be skipped as well, and is then not given. */
    await userEvent.click(await canvas.findByRole('button', { name: 'Skip' }));
    await expect(args.onSkip).not.toHaveBeenCalled();
    await expect(args.onValuesChange).toHaveBeenCalledWith([
      { questionId: 'name', values: [], other: 'Bluebird Bakery' },
      { questionId: 'segment', values: [] },
      { questionId: 'terms', values: ['30'] },
      { questionId: 'credit', values: [] },
    ]);
  },
};

/** One written question on its own: its words are over the field, and the record keeps both. */
export const WrittenAlone: Story = {
  args: { questions: [{ id: 'name', prompt: 'Customer name?', options: [], other: true }] },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('Customer name?')).toBeVisible();
    await userEvent.type(canvas.getByRole('textbox', { name: 'Customer name?' }), 'Bluebird Bakery');
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(await canvas.findByText('Bluebird Bakery')).toBeVisible();
    await expect(canvas.getByText('Customer name?')).toBeVisible();
    await expect(canvas.queryByRole('textbox')).toBeNull();
  },
};

/** Several answers: each option toggles, and Send waits for the first pick. */
export const MultiSelect: Story = {
  args: { questions: [SURFACES] },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    await expect(await canvas.findByText('Choose one or more')).toBeVisible();
    const send = canvas.getByRole('button', { name: 'Send' });
    await expect(send).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: /Tokens/ }));
    await userEvent.click(canvas.getByRole('button', { name: /Components/ }));
    await expect(canvas.getByRole('button', { name: /Tokens/ })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(send);
    // Reported in the options' order, not the tap order.
    await expect(args.onValuesChange).toHaveBeenCalledWith([
      { questionId: 'surfaces', values: ['components', 'tokens'] },
    ]);
  },
};

/** The same row among several answers keeps its shape too, where it ends in a mark rather than Send. */
export const MultiSelectSomethingElse: Story = {
  args: { questions: [{ ...SURFACES, other: true }] },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent }) => {
    const row = await canvas.findByRole('button', { name: 'Something else' });
    const height = row.offsetHeight;
    await userEvent.click(row);
    const field = canvas.getByRole('textbox', { name: 'Something else' });
    await expect(field.closest('form')!.offsetHeight).toBe(height);
    await userEvent.type(field, 'Icons');
    await expect(field.closest('form')!.offsetHeight).toBe(height);
  },
};

/** A cap on the picks: once two are on, the rest wait until one comes off. */
export const MultiSelectWithCap: Story = {
  args: { questions: [{ ...SURFACES, max: 2, other: false }] },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText('Choose up to 2')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: /Components/ }));
    await userEvent.click(canvas.getByRole('button', { name: /Tokens/ }));
    await expect(canvas.getByRole('button', { name: /chat widget/ })).toBeDisabled();
  },
};

/** A set asks one question at a time, with a count and a way back; it folds to a summary once sent. */
export const QuestionSet: Story = {
  args: { questions: [FRAMEWORK, SURFACES, THEME] },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    await expect(await canvas.findByText('1 of 3')).toBeVisible();
    // A one-answer question in a set marks the pick and waits for Next.
    await userEvent.click(canvas.getByRole('button', { name: 'Next.js' }));
    await expect(canvas.getByText('1 of 3')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await expect(canvas.getByText('2 of 3')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: /The chat widget/ }));
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    // The digits pick by position.
    await userEvent.keyboard('2');
    await expect(canvas.getByRole('button', { name: 'A shipped preset' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(args.onValuesChange).toHaveBeenCalledWith([
      { questionId: 'framework', values: ['next'] },
      { questionId: 'surfaces', values: ['chat'] },
      { questionId: 'theme', values: ['preset'] },
    ]);
    await expect(canvas.getByText('Which parts will you use?')).toBeVisible();
    await expect(canvas.getByText('The chat widget')).toBeVisible();
  },
};

/** `onSkip` adds the way out, and a skipped card says so. */
export const Skippable: Story = {
  args: { questions: [FRAMEWORK, THEME], onSkip: fn() },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Skip all' }));
    await expect(args.onSkip).toHaveBeenCalled();
    await expect(args.onValuesChange).not.toHaveBeenCalled();
    await expect(canvas.getAllByText('Skipped')).toHaveLength(2);
  },
};

/** Skip passes over the one question on show, whatever kind each is: answers to a checklist, a pick-one and a typed question are kept and sent, whichever is skipped. */
export const SkipKeepsAnswers: Story = {
  args: { questions: [{ ...SURFACES, min: 1 }, FRAMEWORK, { id: 'name', prompt: 'What is it called?', options: [], other: true }, THEME], onSkip: fn() },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    const press = async (name: string | RegExp) => userEvent.click(await canvas.findByRole('button', { name }));
    const [first, second] = SURFACES.options;
    await press(new RegExp(`^${first.label}`));
    await press(new RegExp(`^${second.label}`));
    await press('Next');
    /* A pick made and then skipped is not an answer. */
    await press('Vite');
    await press('Skip');
    await userEvent.type(await canvas.findByRole('textbox', { name: 'What is it called?' }), 'Harbour{Enter}');
    await expect(await canvas.findByText('4 of 4')).toBeVisible();
    await press('Skip');
    await expect(args.onSkip).not.toHaveBeenCalled();
    await expect(args.onValuesChange).toHaveBeenCalledWith([
      { questionId: SURFACES.id, values: [first.value, second.value] },
      { questionId: 'framework', values: [] },
      { questionId: 'name', values: [], other: 'Harbour' },
      { questionId: 'theme', values: [] },
    ]);
    await expect(canvas.getAllByText('Skipped')).toHaveLength(2);
  },
};

/** Every question skipped one by one is the same as declining the set. */
export const SkipEach: Story = {
  args: { questions: [SURFACES, FRAMEWORK], onSkip: fn() },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Skip' }));
    await expect(await canvas.findByText('2 of 2')).toBeVisible();
    await expect(args.onSkip).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Skip' }));
    await expect(args.onSkip).toHaveBeenCalledOnce();
    await expect(args.onValuesChange).not.toHaveBeenCalled();
  },
};

/** The answered record of one question: the pick marked, the rest dimmed. */
export const Answered: Story = {
  args: { values: [{ questionId: 'framework', values: ['vite'] }] },
};

/** The answered record of a set. */
export const AnsweredSet: Story = {
  args: {
    questions: [FRAMEWORK, SURFACES, THEME],
    values: [
      { questionId: 'framework', values: [], other: 'Astro' },
      { questionId: 'surfaces', values: ['components', 'tokens'] },
      { questionId: 'theme', values: ['own'] },
    ],
  },
};

/** The conversation moved on without an answer: the options stay, inert. */
export const Unanswered: Story = {
  args: { disabled: true },
};

/** A written answer carries the same mark as a picked option, and clearing it clears the mark. */
export const SomethingElseMarked: Story = {
  args: { questions: [SURFACES] },
  render: (args) => <Controlled {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Something else' }));
    const field = canvas.getByRole('textbox', { name: 'Something else' });
    const row = field.closest('.ds-question-card__other') as HTMLElement;
    // The mark is the real checkbox indicator, so its state is the box's
    // own checked modifier rather than a glyph name.
    const mark = () => row.querySelector('.ds-question-card__mark') as HTMLElement;
    await userEvent.type(field, 'Billing');
    await expect(mark()).toHaveClass('ds-checkbox__box--checked');
    await userEvent.clear(field);
    await expect(mark()).not.toHaveClass('ds-checkbox__box--checked');
  },
};

/** QuestionSummary on its own: the frameless variant a chat draws inside the bubble that sent the answers. */
export const SummaryPlain: Story = {
  render: () => (
    <div
      style={{
        padding: 'var(--padding-300) var(--padding-400)',
        borderRadius: 'var(--radius-600)',
        background: 'var(--color-chat-bubble-sent-bg)',
        color: 'var(--color-chat-bubble-sent-text)',
      }}
    >
      <QuestionSummary
        variant="plain"
        items={[
          { prompt: 'Which framework?', answers: ['Next.js'] },
          { prompt: 'Which parts will you use?', answers: ['Components', 'Tokens'] },
          { prompt: 'Which look?', answers: [] },
        ]}
      />
    </div>
  ),
};
