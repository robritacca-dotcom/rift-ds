import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ActionCard, type ActionCardStatus } from './ActionCard';
import { Button } from '../Button/Button';
import { Prose } from '../Prose/Prose';

/* All content here is fictional set dressing. */

const meta = {
  title: 'Components/ActionCard',
  component: ActionCard,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    title: 'Archive projects: 12 projects',
    detail: 'Left as they are: 3 already archived',
    icon: 'inventory_2',
    receipt: '12 projects archived',
    onConfirm: fn(),
    onDismiss: fn(),
    onUndo: fn(),
  },
  argTypes: {
    status: { control: 'select', options: ['proposed', 'confirmed', 'dismissed', 'undone'] },
    layout: { control: 'inline-radio', options: ['card', 'row'] },
  },
} satisfies Meta<typeof ActionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Proposed: what the change does and what it leaves alone, waiting on the reader. */
export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Allow once' }));
    await expect(args.onConfirm).toHaveBeenCalledTimes(1);
  },
};

/** A change that takes something away draws Allow once in the destructive `tone`. */
export const Destructive: Story = {
  args: { title: 'Delete drafts: 4 drafts', detail: undefined, icon: 'delete', tone: 'destructive' },
};

/** Confirmed: the record of what happened, announced as a status, in the proposal's shape: where it stands is a badge at the title's end, in the icon's place, and the foot holds buttons alone, with Undo while it can be reversed. */
export const Confirmed: Story = {
  args: { status: 'confirmed' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('12 projects archived');
    /* The decision stands in the title row, never among the buttons. */
    await expect(canvasElement.querySelector('.ds-action-card__title .ds-badge')).toHaveTextContent('Allowed once');
    await expect(canvasElement.querySelector('.ds-chat-card-foot .ds-badge')).toBeNull();
    await expect(within(canvasElement.querySelector<HTMLElement>('.ds-chat-card-foot')!).getAllByRole('button')).toHaveLength(1);
  },
};

/** `layout="row"`: a confirmed card as one row, the height of a closed ToolCall: a check, what was done, and the way back at the row's end. For something done that moved no record, as a page the assistant opened. */
export const Row: Story = {
  args: {
    status: 'confirmed',
    layout: 'row',
    title: 'Navigated to Projects',
    receipt: undefined,
    confirmedLabel: 'Done',
    onUndo: undefined,
    actions: <Button variant="tertiary" tone="neutral" size="compact" iconLeft="arrow_back" label="Home" />,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('Navigated to Projects');
    await expect(canvas.getByRole('button', { name: 'Home' })).toBeVisible();
    /* One row: as tall as a closed tool call, never the stacked card. */
    await expect(canvasElement.querySelector('.ds-action-card')!.getBoundingClientRect().height).toBeLessThan(48);
  },
};

/** Several rows from one request stack, each with its own way back: the recipe's stack and its swatch, as the chat draws a theme and a density set together. */
export const RowsStacked: Story = {
  render: () => (
    <div className="ds-chat-card-stack">
      <ActionCard
        layout="row"
        status="confirmed"
        title={
          <>
            Theme changed to Signal
            <span className="ds-chat-card-swatch" style={{ backgroundColor: 'var(--color-action-primary-bg)' }} aria-hidden="true" />
          </>
        }
        aria-label="Theme changed to Signal"
        actions={<Button variant="tertiary" tone="neutral" size="compact" iconLeft="undo" label="Undo" />}
      />
      <ActionCard layout="row" status="confirmed" title="Density changed to Compact" actions={<Button variant="tertiary" tone="neutral" size="compact" iconLeft="undo" label="Undo" />} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole('button', { name: 'Undo' })).toHaveLength(2);
  },
};

/** With `facts`: the proposal lists what the change will do over its answers, so the reader confirms with the numbers in front of them. */
export const WithFacts: Story = {
  args: {
    detail: undefined,
    facts: [
      { label: 'Projects', value: 'Active 9 · Paused 3 → Archived 12' },
      { label: 'Owners', value: '5' },
      { label: 'Left alone', value: '3 already archived' },
    ],
  },
};

/** Confirmed with `facts`: the record keeps them under the receipt, over the foot, with where it stands on the badge in its title, so the card the reader confirmed becomes the record of what it did. */
export const ConfirmedWithFacts: Story = {
  args: {
    ...WithFacts.args,
    status: 'confirmed',
    facts: [
      { label: 'Projects', value: 'Active 9 · Paused 3 → Archived 12' },
      { label: 'Owners', value: '5' },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('12 projects archived');
    await expect(within(canvasElement).getByText('Owners')).toBeVisible();
  },
};

/** With a body (`children`): what the change needs seen before it is confirmed, here a reminder as it will read. The confirmed card keeps it. */
export const WithBody: Story = {
  args: {
    title: 'Send reminder: INV-0142',
    detail: 'Firm template, to the client contact',
    icon: 'mail',
    children: (
      <Prose size="sm">
        <p>Hello Mira, invoice INV-0142 for $4,200.00 was due on Nov 30 and is now 16 days overdue. Could you let us know when we can expect payment?</p>
      </Prose>
    ),
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/16 days overdue/)).toBeVisible();
  },
};

/** With `actions`: a host's own buttons join the foot before Undo, here the way to the page the change landed on. A button is an icon and where it goes, with no verb in front. */
export const WithActions: Story = {
  args: {
    ...WithFacts.args,
    status: 'confirmed',
    facts: [{ label: 'Projects', value: 'Active 9 · Paused 3 → Archived 12' }],
    actions: <Button variant="secondary" tone="neutral" size="compact" iconLeft="arrow_forward" label="Projects" />,
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Projects' })).toBeVisible();
  },
};

/** The foot keeps to one line. The ways on from a change and Undo lead with their icons where the card has room for them; in a card short of it the icons step aside, measured against the buttons the card holds, and the words alone answer. */
export const FootInANarrowCard: Story = {
  args: {
    ...WithFacts.args,
    status: 'confirmed',
    confirmedLabel: 'Done',
    facts: [{ label: 'Phone', value: '647-555-0211 → 647-555-0199' }],
    title: 'Hana Kobayashi details updated',
    receipt: undefined,
    actions: (
      <>
        <Button variant="secondary" tone="neutral" size="compact" iconLeft="arrow_forward" label="Hana Kobayashi" />
        <Button variant="secondary" tone="neutral" size="compact" iconLeft="history" label="Activity" />
      </>
    ),
  },
  decorators: [(Story) => <div style={{ inlineSize: 340 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole('button');
    await expect(buttons).toHaveLength(3);
    await waitFor(() => expect(canvasElement.querySelector('.ds-chat-card-foot')).toHaveAttribute('data-bare'));
    for (const button of buttons) await expect(button.querySelector('.ds-button__icon')).not.toBeVisible();
    /* One line: every button shares a top. */
    const tops = buttons.map((button) => Math.round(button.getBoundingClientRect().top));
    await expect(new Set(tops).size).toBe(1);
  },
};

/** The same card with room: every button leads with its icon, still on one line. */
export const FootInAWideCard: Story = {
  ...FootInANarrowCard,
  decorators: [(Story) => <div style={{ inlineSize: 480 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole('button');
    await waitFor(() => expect(canvasElement.querySelector('.ds-chat-card-foot')).not.toHaveAttribute('data-bare'));
    for (const button of buttons) await expect(button.querySelector('.ds-button__icon')).toBeVisible();
    const tops = buttons.map((button) => Math.round(button.getBoundingClientRect().top));
    await expect(new Set(tops).size).toBe(1);
  },
};

/** A destination is a name someone else wrote: past the foot's measure it ends in an ellipsis, so one long name never takes the row to a second line. Its accessible name is still the whole of it. */
export const LongDestination: Story = {
  ...FootInANarrowCard,
  args: {
    ...FootInANarrowCard.args,
    actions: (
      <>
        <Button variant="secondary" tone="neutral" size="compact" iconLeft="arrow_forward" label="Northern Harbour Trail Conservancy and Volunteers Association" />
        <Button variant="secondary" tone="neutral" size="compact" iconLeft="history" label="Activity" />
      </>
    ),
  },
  decorators: [(Story) => <div style={{ inlineSize: 480 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const long = canvas.getByRole('button', { name: 'Northern Harbour Trail Conservancy and Volunteers Association' });
    const text = long.querySelector<HTMLElement>('.ds-button__text')!;
    await expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    const tops = canvas.getAllByRole('button').map((button) => Math.round(button.getBoundingClientRect().top));
    await expect(new Set(tops).size).toBe(1);
  },
};

/** Dismissed: nothing changed, and the card says so. */
export const Dismissed: Story = {
  args: { status: 'dismissed' },
};

/** Undone: reversed after it was made. */
export const Undone: Story = {
  args: { status: 'undone' },
};

/** Asking permission for this very change: allowing it is the confirm, so there is one question and three answers to it. */
export const AsksPermission: Story = {
  args: {
    title: 'Allow the assistant to archive 3 projects?',
    detail: 'They leave the list, and nothing in them is deleted. Always allow stops it asking for Archive projects.',
    confirmLabel: 'Allow once',
    dismissLabel: 'Don’t allow',
    onAlwaysAllow: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    /* Each behind the Permissions page's own icon, which is drawn and never read: the names are the words alone. */
    for (const name of ['Allow once', 'Always allow', 'Don’t allow']) await expect(canvas.getByRole('button', { name })).toBeVisible();
    await expect(canvas.getAllByRole('button').map((button) => button.querySelector('.material-symbols-rounded')?.textContent)).toEqual(['check', 'done_all', 'block']);
    await userEvent.click(canvas.getByRole('button', { name: 'Always allow' }));
    await expect(args.onAlwaysAllow).toHaveBeenCalledOnce();
  },
};

/** The answers' icons are the host's to change: another name on any of them, or `null` for none. */
export const OtherAnswerIcons: Story = {
  args: {
    title: 'Send the invoice to Acme Supply?',
    confirmLabel: 'Send',
    dismissLabel: 'Not now',
    confirmIcon: 'send',
    dismissIcon: null,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Send' }).querySelector('.material-symbols-rounded')?.textContent).toBe('send');
    await expect(canvas.getByRole('button', { name: 'Not now' }).querySelector('.material-symbols-rounded')).toBeNull();
  },
};

/** In a card too narrow for three answers with icons (a docked chat at its resting width), the words alone answer: the foot measures its buttons against the card and sets the icons aside before it would wrap. */
export const AnswersInANarrowCard: Story = {
  ...AsksPermission,
  decorators: [(Story) => <div style={{ inlineSize: 380 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole('button');
    await expect(buttons).toHaveLength(3);
    /* The icons step aside; whether the words then share one line is the typeface's to say, so it is not held here. */
    await waitFor(() => expect(canvasElement.querySelector('.ds-chat-card-foot')).toHaveAttribute('data-bare'));
    for (const button of buttons) await expect(button.querySelector('.ds-button__icon')).not.toBeVisible();
  },
};

/** The same card with room: each answer leads with its icon. */
export const AnswersInAWideCard: Story = {
  ...AsksPermission,
  decorators: [(Story) => <div style={{ inlineSize: 480 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole('button');
    for (const button of buttons) await expect(button.querySelector('.ds-button__icon')).toBeVisible();
  },
};

/** Allowed for good: the record's mark is the one Always allow wore (`confirmedIcon`). */
export const ConfirmedAlways: Story = {
  args: { status: 'confirmed', confirmedLabel: 'Always allowed', confirmedIcon: 'done_all' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.ds-action-card__status .material-symbols-rounded')?.textContent).toBe('done_all');
  },
};

/** Blocked: the reader's own settings stop it, so there is nothing to confirm, only the way to those settings. */
export const Blocked: Story = {
  args: {
    title: 'Archive projects is blocked',
    detail: 'Nothing has changed. You can allow it on the Permissions page.',
    status: 'blocked',
    actions: <Button variant="secondary" tone="neutral" size="compact" iconLeft="shield_person" label="Permissions" />,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('Archive projects is blocked');
    await expect(canvas.getAllByRole('button')).toHaveLength(1);
    await expect(canvas.getByRole('button', { name: 'Permissions' })).toBeVisible();
    /* Blocked is a line of the card's content, in the error status. */
    await expect(canvasElement.querySelector('.ds-action-card__title .ds-badge--error')).toHaveTextContent('Blocked');
  },
};

/** The host owns the status: Allow once makes the change, then Undo reverses it. */
export const Lifecycle: Story = {
  render: function Render(args) {
    const [status, setStatus] = useState<ActionCardStatus>('proposed');
    return (
      <ActionCard
        {...args}
        status={status}
        onConfirm={() => setStatus('confirmed')}
        onDismiss={() => setStatus('dismissed')}
        onUndo={() => setStatus('undone')}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Allow once' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('12 projects archived');
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Undone');
  },
};

/** The host settles the card at once, or after its work (`delay`), and offers Undo or not. */
function SettledByTheHost({ delay = 0, undoable = true, asks = false }: { delay?: number; undoable?: boolean; asks?: boolean }) {
  const [status, setStatus] = useState<ActionCardStatus>('proposed');
  const [allowed, setAllowed] = useState(false);
  const settle = (next: ActionCardStatus) => () => {
    if (delay) setTimeout(() => setStatus(next), delay);
    else setStatus(next);
  };
  return (
    <>
      <ActionCard
        title="Archive projects: 12 projects"
        status={status}
        onConfirm={settle('confirmed')}
        onDismiss={settle('dismissed')}
        onAlwaysAllow={
          asks && !allowed
            ? () => {
                setAllowed(true);
                settle('confirmed')();
              }
            : undefined
        }
        onUndo={undoable ? settle('undone') : undefined}
      />
      <input aria-label="Message" />
    </>
  );
}

const pressKey = async (canvasElement: HTMLElement, name: string) => {
  within(canvasElement).getByRole('button', { name }).focus();
  await userEvent.keyboard('{Enter}');
};
const onCard = (status: ActionCardStatus) => waitFor(() => expect(document.activeElement).toHaveClass(`ds-action-card--${status}`));
const onUndo = (canvasElement: HTMLElement) => waitFor(() => expect(within(canvasElement).getByRole('button', { name: 'Undo' })).toHaveFocus());

/** A press takes its own button away, and the card takes the focus on: Allow once hands it to Undo, and Undo to the record. */
export const FocusFollowsThePress: Story = {
  render: () => <SettledByTheHost />,
  play: async ({ canvasElement }) => {
    await pressKey(canvasElement, 'Allow once');
    await onUndo(canvasElement);
    await userEvent.keyboard('{Enter}');
    await onCard('undone');
  },
};

/** With nothing to undo, or nothing changed, the card itself holds the focus. */
export const FocusStaysOnTheRecord: Story = {
  render: () => (
    <>
      <div data-testid="confirmed"><SettledByTheHost undoable={false} /></div>
      <div data-testid="dismissed"><SettledByTheHost /></div>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressKey(canvas.getByTestId('confirmed'), 'Allow once');
    await onCard('confirmed');
    await pressKey(canvas.getByTestId('dismissed'), 'Don’t allow');
    await onCard('dismissed');
  },
};

/** The host's work takes a moment: Always allow goes first and the card waits in its place, then Undo takes over. */
export const FocusWaitsForTheHost: Story = {
  render: () => <SettledByTheHost delay={200} asks />,
  play: async ({ canvasElement }) => {
    await pressKey(canvasElement, 'Always allow');
    await onCard('proposed');
    await onUndo(canvasElement);
  },
};

/** A reader who moved on while the host worked is left where they are, in a field or on nothing at all. */
export const FocusLeavesTheReaderAlone: Story = {
  render: () => (
    <>
      <div data-testid="typing"><SettledByTheHost delay={200} /></div>
      <div data-testid="away"><SettledByTheHost delay={200} /></div>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const typing = canvas.getByTestId('typing');
    await pressKey(typing, 'Allow once');
    within(typing).getByRole('textbox').focus();
    await within(typing).findByRole('button', { name: 'Undo' });
    await expect(within(typing).getByRole('textbox')).toHaveFocus();
    const away = canvas.getByTestId('away');
    await pressKey(away, 'Allow once');
    (document.activeElement as HTMLElement).blur();
    await within(away).findByRole('button', { name: 'Undo' });
    await expect(document.body).toHaveFocus();
  },
};

/** Every word on the card, localised through its props: here in Spanish. */
export const LocalisedCopy: Story = {
  args: {
    title: 'Archivar proyectos: 12 proyectos',
    detail: 'Sin cambios: 3 ya archivados',
    confirmLabel: 'Confirmar',
    dismissLabel: 'Descartar',
  },
};

const STEPS = [
  { title: 'Archive Harbour redesign', facts: [{ label: 'Status', value: 'Active → Archived' }] },
  { title: 'Move 4 tasks to Spring launch', facts: [{ label: 'Project', value: 'Harbour redesign → Spring launch' }, { label: 'Left alone', value: '2 already done' }] },
];

/** Several changes asked for at once: one card, a section for each in the order they are made, and one answer for all of them. */
export const SeveralChanges: Story = {
  args: {
    title: 'Allow the assistant to make these 2 changes?',
    detail: 'Always allow stops it asking for Archive projects and Move tasks.',
    icon: 'playlist_play',
    steps: STEPS,
    facts: undefined,
    confirmLabel: 'Allow once',
    dismissLabel: 'Don’t allow',
    onAlwaysAllow: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    await expect(canvas.getAllByRole('button')).toHaveLength(3);
    /* One seam everywhere: the space above and below each line, and off the title and the buttons, is the same. */
    const card = canvasElement.querySelector('.ds-action-card')!;
    const box = (selector: string) => card.querySelector(selector)!.getBoundingClientRect();
    const list = box('.ds-chat-card-steps');
    const step = getComputedStyle(card.querySelector('.ds-chat-card-step')!);
    const gaps = [list.top - box('.ds-action-card__detail').bottom, parseFloat(step.paddingBlockStart), parseFloat(step.paddingBlockEnd), box('.ds-action-card__actions').top - list.bottom];
    for (const gap of gaps) await expect(gap).toBeCloseTo(gaps[0], 0);
  },
};

/** The same card once made: each section says what it did, and one Undo takes back all of them. */
export const SeveralChangesMade: Story = {
  args: { status: 'confirmed', title: '2 changes made', icon: 'playlist_play', facts: undefined, steps: STEPS, confirmedLabel: 'Allowed once', undoLabel: 'Undo both', onUndo: fn() },
};

/** One of several is blocked, so none is made: the card marks which, and leads to the settings. */
export const SeveralChangesOneBlocked: Story = {
  args: {
    status: 'blocked',
    title: '1 of these 2 changes is blocked',
    detail: 'Nothing has changed. You can allow Archive projects in Settings.',
    icon: 'shield_person',
    facts: undefined,
    steps: [{ ...STEPS[0], facts: undefined, blocked: true }, STEPS[1]],
    actions: <Button variant="secondary" tone="neutral" size="compact" iconLeft="settings" label="Settings" />,
  },
  play: async ({ canvasElement }) => {
    const steps = within(canvasElement).getAllByRole('listitem');
    await expect(within(steps[0]).getByText('Blocked')).toBeVisible();
    await expect(within(steps[1]).queryByText('Blocked')).toBeNull();
  },
};
