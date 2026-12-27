import { useEffect, useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { ChatProvider } from './ChatProvider';
import { ChatWidget, type ChatContext, type ChatWidgetProps } from './ChatWidget';
import { ChatLauncher } from './ChatLauncher';
import { useChatWidget } from './context';
import { useTurnAwaiting } from './awaiting';
import { useChatAgentState } from './agentState';
import { scriptChat } from './sim';
import { ARTIFACT_CARD_KIND, type ChatCard, type ChatModelOption, type ChatTransport } from './types';
import {
  DEMO_ARTIFACT_RENDERERS,
  DEMO_MENTIONS,
  DEMO_MODELS,
  DEMO_RENDERERS,
  DEMO_SCRIPT,
  DEMO_STARTERS,
  DEMO_THREADS,
  DemoWelcome,
  createDemoTransport,
  demoAgentTabs,
} from './demo';
import { ModelPicker } from '../components/ModelPicker/ModelPicker';
import { Button } from '../components/Button/Button';
import { Dialog } from '../components/Dialog/Dialog';
import { Drawer } from '../components/Drawer/Drawer';
import { Toast } from '../components/Toast/Toast';
import { AppLayout } from '../components/AppLayout/AppLayout';
import { AppToolbar } from '../components/AppToolbar/AppToolbar';

/* The stories run the widget on the demo script, at fast beats, so a play
   function sees a reply within the test runner's patience. Each story gets
   its own provider, so the conversations never share state. */
const FAST = { statusMs: 60, handoffMs: 20, streamMs: 2 };

/* A viewport past the dock threshold (BREAKPOINT_CHAT_DOCK_PX), so a
   launcher story opens its panel docked: the test runner's default is
   narrower, and would only ever show the modal overlay. The story tests size
   the browser from these, so the axe pass reads the docked panel too. */
const DOCK_VIEWPORT = {
  parameters: {
    viewport: {
      options: {
        chatDock: { name: 'Chat dock', styles: { width: '1600px', height: '1000px' }, type: 'desktop' },
      },
    },
  },
  globals: { viewport: { value: 'chatDock', isRotated: false } },
} as const;

/** Opens the provider's panel on mount: the widget renders nothing useful closed. */
function OpenOnMount({ children }: { children: ReactNode }) {
  const { setOpen } = useChatWidget();
  useEffect(() => {
    setOpen(true);
  }, [setOpen]);
  return <>{children}</>;
}

/** A sized card for the widget to fill, the way a host's panel or stage would. */
function Stage({ width = 420, height = 720, children }: { width?: number; height?: number; children: ReactNode }) {
  return (
    <div
      style={{
        width,
        height,
        display: 'flex',
        border: 'var(--border-025) solid var(--color-bg-container-border)',
        borderRadius: 'var(--radius-600)',
        background: 'var(--color-bg-container)',
        overflow: 'hidden',
      }}
    >
      {children}
    </div>
  );
}

const meta = {
  title: 'Chat/ChatWidget',
  component: ChatWidget,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: {
    title: 'Acme Assistant',
    starters: DEMO_STARTERS,
    tagline: 'How can we help you today?',
    closeEnabled: false,
    fullscreenEnabled: false,
  },
  argTypes: {
    widgetsLayout: { control: 'select', options: ['fit', 'scroll'] },
    widgetsWidth: { control: 'select', options: ['column', 'wide'] },
  },
  render: (args) => (
    <ChatProvider
      transport={createDemoTransport(FAST)}
      renderers={DEMO_RENDERERS}
      followups={false}
      feedback={false}
      threads={DEMO_THREADS}
    >
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
} satisfies Meta<typeof ChatWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The widget in a panel-sized card on the scripted transport: greeting, starters, composer, disclaimer. */
export const Default: Story = {};

/** No disclaimer line, for a host that links its policy elsewhere: the composer keeps the same inset from the floor as from the sides. */
export const NoDisclaimer: Story = {
  args: { disclaimer: false },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('.ds-chat-widget__bottom')).not.toBeNull());
    expect(canvasElement.querySelector('.ds-chat-widget__disclaimer')).toBeNull();
    expect(canvasElement.querySelector('.ds-chat-widget__bottom--bare')).not.toBeNull();
  },
};

/** A starter sends its label; the user bubble lands and a reply streams in. */
export const Conversation: Story = {
  render: (args) => (
    <ChatProvider
      transport={createDemoTransport(FAST)}
      renderers={DEMO_RENDERERS}
      followups={false}
      feedback={false}
    >
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const starter = await canvas.findByRole('button', { name: 'How do I get started?' }, { timeout: 4000 });
    await userEvent.click(starter);
    await waitFor(
      () => expect(canvas.getByText('How do I get started?')).toBeInTheDocument(),
      { timeout: 4000 }
    );
    // The scripted reply arrives after the status beats and the word reveal.
    await waitFor(
      () => expect(canvas.getByText(/Create a workspace from the dashboard/)).toBeInTheDocument(),
      { timeout: 15000 }
    );
    // Follow-ups come with the reply on a scripted transport.
    await waitFor(
      () => expect(canvas.getByRole('button', { name: 'Set it all up for me' })).toBeInTheDocument(),
      { timeout: 4000 }
    );
    // Sending one keeps the row as the record: no chip in it is a button any
    // more, and the sent one is named as chosen.
    await userEvent.click(canvas.getByRole('button', { name: 'What do the plans include?' }));
    await waitFor(
      () => {
        const row = canvasElement.querySelector('.ds-prompt-suggestions--kept');
        expect(row).not.toBeNull();
        expect(within(row as HTMLElement).queryAllByRole('button')).toHaveLength(0);
        expect(row?.querySelector('.ds-prompt-suggestions__item--kept')?.textContent).toContain(
          'What do the plans include?'
        );
      },
      { timeout: 4000 }
    );
  },
};

/** The agent asks: one tap answers, the card keeps the record, and the answer is sent as the next message. */
export const Questions: Story = {
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const ask = async (prompt: string) => {
      await userEvent.type(canvas.getByRole('textbox'), `${prompt}{Enter}`);
    };
    await ask('Plan our launch kickoff');
    // A set holds the composer until it is answered.
    await waitFor(() => expect(canvas.getByText('1 of 3')).toBeInTheDocument(), { timeout: 15000 });
    await expect(canvas.getByRole('textbox')).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Skip all' }));
    await expect(canvas.getAllByText('Skipped')).toHaveLength(3);
    await expect(canvas.getByRole('textbox')).not.toBeDisabled();
    // Focus comes back to the composer, rather than falling to the page.
    await waitFor(() => expect(canvas.getByRole('textbox')).toHaveFocus());

    await ask('Help me pick a plan');
    const option = await canvas.findByRole('button', { name: 'Just me' }, { timeout: 15000 });
    await userEvent.click(option);
    await waitFor(
      () => expect(canvas.getByText(/the Starter plan covers you/)).toBeInTheDocument(),
      { timeout: 15000 }
    );
    // The card stays as the record, no longer a set of buttons.
    await expect(canvas.queryByRole('button', { name: 'Just me' })).toBeNull();
  },
};

/* A transport that sends rich content, then holds the reply open until the
   play function lets it go, so the story can check the content is already
   drawn while the reply is still streaming. */
let releaseLiveReply: (() => void) | undefined;
const heldTransport: ChatTransport = async function* () {
  yield { type: 'status', label: 'Looking up your tasks' };
  yield { type: 'content', node: <div data-testid="live-tool-result">Three open tasks</div> };
  await new Promise<void>((resolve) => {
    releaseLiveReply = resolve;
  });
  yield { type: 'delta', text: 'You have three open tasks this week.' };
  yield { type: 'done' };
};

/** Rich content draws on the live reply as it arrives, before the prose, not only when the turn ends. */
export const LiveContent: Story = {
  render: (args) => (
    <ChatProvider transport={heldTransport} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} starters={[{ id: 'tasks', label: 'What is open this week?' }]} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'What is open this week?' }, { timeout: 4000 }));
    // The tool's result is on screen while the reply is still held open.
    await expect(await canvas.findByTestId('live-tool-result', {}, { timeout: 4000 })).toBeInTheDocument();
    await expect(canvas.queryByText(/three open tasks this week/)).toBeNull();
    releaseLiveReply?.();
    await waitFor(() => expect(canvas.getByText(/three open tasks this week/)).toBeInTheDocument(), { timeout: 8000 });
    // And it stays with the committed turn, drawn once.
    await expect(canvas.getAllByTestId('live-tool-result')).toHaveLength(1);
  },
};

/** With nothing to seat in the footer the composer is one row, growing as a long question wraps. */
export const ComposerOneRow: Story = {
  play: async ({ canvasElement }) => {
    const composer = canvasElement.querySelector('.ds-composer') as HTMLElement;
    await expect(composer.className).toContain('ds-composer--inline-chat');
    const resting = composer.getBoundingClientRect().height;
    await userEvent.type(within(canvasElement).getByRole('textbox'), 'One{Shift>}{Enter}{/Shift}Two{Shift>}{Enter}{/Shift}Three');
    await waitFor(() => expect(composer.getBoundingClientRect().height).toBeGreaterThan(resting));
  },
};

/* A host whose context follows the reader: ticked rows in front of the chat, with a way back to the page. */
function FocusedContextStage(args: ChatWidgetProps) {
  const [focused, setFocused] = useState(true);
  const context: ChatContext = focused
    ? { label: 'ORD-1000116', note: 'Looking at ORD-1000116', icon: 'table_rows', onClear: () => setFocused(false), sent: true }
    : { label: 'Sales' };
  return (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} context={context} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  );
}

/** The context follows what the reader put in front of the chat: a message sent over it carries it as a chip above the bubble, and the note's clear button goes back to the page. */
export const ContextFollowsTheReader: Story = {
  render: (args) => <FocusedContextStage {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvasElement.querySelector('.ds-composer__context')?.textContent).toContain('Looking at ORD-1000116'));
    await userEvent.click(await canvas.findByRole('button', { name: 'How do I get started?' }, { timeout: 4000 }));
    await waitFor(
      () => expect(canvasElement.querySelector('.ds-chat-widget__sent-context')?.textContent).toContain('ORD-1000116'),
      { timeout: 4000 }
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Clear context' }));
    await waitFor(() => expect(canvasElement.querySelector('.ds-composer__context')?.textContent).toContain('Looking at “Sales”'));
    await expect(canvas.queryByRole('button', { name: 'Clear context' })).toBeNull();
    // The change is spoken once it settles, without moving focus.
    await waitFor(() => expect(canvasElement.querySelector('.ds-chat-widget [aria-live="polite"]')?.textContent).toBe('Looking at “Sales”'), { timeout: 2000 });
  },
};

/* A transport whose first reply fails, recording the history each request carries. */
const SEEN_HISTORIES: string[][] = [];
function failingOnceTransport(seen: string[][]): ChatTransport {
  let calls = 0;
  return async function* failingOnce(messages) {
    calls += 1;
    seen.push(messages.map((message) => `${message.role}: ${message.content}`));
    if (calls === 1) {
      yield { type: 'error', message: 'Something went wrong reaching the model.' };
      yield { type: 'done' };
      return;
    }
    yield { type: 'delta', text: 'Here is the answer.' };
    yield { type: 'done' };
  };
}

/** A failure message is the host speaking, never the model: the next request's history leaves it out, so the model is never told it said it. */
export const FailedReplyStaysOutOfHistory: Story = {
  render: function Render(args) {
    const [transport] = useState(() => {
      SEEN_HISTORIES.length = 0;
      return failingOnceTransport(SEEN_HISTORIES);
    });
    return (
      <ChatProvider transport={transport} followups={false} feedback={false}>
        <OpenOnMount>
          <Stage>
            <ChatWidget {...args} />
          </Stage>
        </OpenOnMount>
      </ChatProvider>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = await canvas.findByRole('textbox');
    await userEvent.type(field, 'First question{Enter}');
    await waitFor(() => expect(canvas.getByText('Something went wrong reaching the model.')).toBeInTheDocument(), { timeout: 4000 });
    await userEvent.type(field, 'Second question{Enter}');
    await waitFor(() => expect(canvas.getByText('Here is the answer.')).toBeInTheDocument(), { timeout: 4000 });
    await expect(SEEN_HISTORIES[1]).toEqual(['user: First question', 'user: Second question']);
  },
};

/** `startersPreview` rolls the starter under the pointer into the empty composer, and the placeholder back once it leaves. */
export const StartersPreview: Story = {
  args: { startersPreview: true, placeholder: 'Ask anything' },
  play: async ({ canvasElement }) => {
    const words = () => canvasElement.querySelector('.ds-composer__placeholder .ds-text-swap__text:not([aria-hidden])')?.textContent;
    await waitFor(() => expect(canvasElement.querySelector('.ds-prompt-suggestions button')).toBeTruthy(), { timeout: 5000 });
    const starter = canvasElement.querySelector('.ds-prompt-suggestions button') as HTMLElement;
    await expect(words()).toBe('Ask anything');
    await userEvent.hover(starter);
    await waitFor(() => expect(starter.textContent).toContain(words()));
    await userEvent.unhover(starter);
    await waitFor(() => expect(words()).toBe('Ask anything'));
  },
};

/** Starters a host is still writing hold the shimmer, for as long as `startersPending` is on. */
export const StartersPending: Story = {
  args: { startersPending: true, startersKey: 'held' },
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Past the staged beat, a held set still shows no chips.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await expect(canvas.queryByRole('button', { name: 'How do I get started?' })).toBeNull();
  },
};

/** The starters as a numbered list of rows rather than chips: the same set and the same staged reveal, skeleton rows first, then the rows with their digit keycaps. */
export const StartersList: Story = {
  args: { startersLayout: 'list', startersNumbered: true, startersKey: 'list' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = await canvas.findByRole('list', { name: 'Conversation starters' });
    await expect(list).toHaveClass('ds-prompt-suggestions--list');
    const first = await canvas.findByRole('button', { name: new RegExp(DEMO_STARTERS[0].label) }, { timeout: 3000 });
    await expect(first).toHaveAttribute('aria-keyshortcuts', '1');
  },
};

/** A context note alone does not bring the footer: it takes a line of its own over the one-row composer. */
export const ComposerContextInside: Story = {
  args: { context: { label: 'Sales' }, contextPlacement: 'inside' },
  play: async ({ canvasElement }) => {
    const composer = canvasElement.querySelector('.ds-composer') as HTMLElement;
    await expect(composer.className).toContain('ds-composer--inline-chat');
    await expect(composer.querySelector('.ds-composer__context')).not.toBeNull();
  },
};

/** A model picker or attachments need the footer, so either one brings the two-row composer. */
export const ComposerWithFooter: Story = {
  args: { fileAttachments: true },
  play: async ({ canvasElement }) => {
    await expect((canvasElement.querySelector('.ds-composer') as HTMLElement).className).not.toContain('ds-composer--inline');
  },
};

const NOTE_RENDERERS = {
  note: (data: unknown) => <div data-testid="note-card">{String(data)}</div>,
};

/* A reply of two cards and no words, and a turn of nothing at all, picked by
   what the visitor asked. */
const cardTransport: ChatTransport = async function* (messages) {
  yield { type: 'status', label: 'Working' };
  if (messages[messages.length - 1].content === 'Two cards') {
    yield { type: 'card', card: { kind: 'note', data: 'First card' } };
    yield { type: 'card', card: { kind: 'note', data: 'Second card' } };
  }
  yield { type: 'done' };
};

/** A card is a reply on its own: several draw in order, with no failure line. A turn with nothing at all still gets one. */
export const CardsWithoutText: Story = {
  render: (args) => (
    <ChatProvider transport={cardTransport} renderers={NOTE_RENDERERS} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox'), 'Two cards{Enter}');
    await waitFor(() => expect(canvas.getAllByTestId('note-card')).toHaveLength(2), { timeout: 4000 });
    await waitFor(() => expect(canvas.getByRole('textbox')).not.toBeDisabled(), { timeout: 4000 });
    const cards = canvas.getAllByTestId('note-card');
    await expect(cards[0]).toHaveTextContent('First card');
    await expect(cards[1]).toHaveTextContent('Second card');
    await expect(canvas.queryByText(/came back empty/)).toBeNull();

    await userEvent.type(canvas.getByRole('textbox'), 'Nothing{Enter}');
    await waitFor(() => expect(canvas.getByText(/came back empty/)).toBeInTheDocument(), { timeout: 4000 });
  },
};

/* The host's own opening, sent before the model has thought anything, then
   a trace point and the words: the shape of a confirmed change's reply. */
const leadTransport: ChatTransport = async function* () {
  yield { type: 'card', card: { kind: 'note', data: 'Lead card', lead: true } };
  yield { type: 'status', label: 'Thinking', point: 'Checking what changed' };
  yield { type: 'delta', text: 'Those orders are cancelled.' };
  yield { type: 'done' };
};

/** A `lead` card opens the reply under the status line, which stays one row: the trace arriving after it never opens on its own, so nothing above the card moves. */
export const LeadCard: Story = {
  render: (args) => (
    <ChatProvider transport={leadTransport} renderers={NOTE_RENDERERS} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox'), 'Yes, cancel them{Enter}');
    await waitFor(() => expect(canvas.getByText('Those orders are cancelled.')).toBeInTheDocument(), { timeout: 4000 });
    const card = canvas.getByTestId('note-card');
    const response = card.closest('.ds-chat-widget__response') as HTMLElement;
    const reasoning = response.querySelector('.ds-reasoning') as HTMLElement;
    const prose = canvas.getByText('Those orders are cancelled.');
    /* The line, then the card, then the words. */
    await expect(reasoning.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expect(card.compareDocumentPosition(prose) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expect(reasoning.className).not.toContain('ds-reasoning--open');
  },
};

/* A reply with no trace at all: a status, then the words. */
const plainTransport: ChatTransport = async function* () {
  yield { type: 'status', label: 'Thinking' };
  yield { type: 'delta', text: 'Here is the answer.' };
  yield { type: 'done' };
};

/** The status line is a fixed part of a reply: with no trace to open it stays as a plain line, the matrix drawing the tick beside how long the thinking took. */
export const StatusLineStays: Story = {
  render: (args) => (
    <ChatProvider transport={plainTransport} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox'), 'Hello{Enter}');
    await waitFor(() => expect(canvas.getByText('Here is the answer.')).toBeInTheDocument(), { timeout: 4000 });
    const line = await canvas.findByText(/^Thought for \d+s$/, undefined, { timeout: 4000 });
    const reasoning = line.closest('.ds-reasoning') as HTMLElement;
    await expect(reasoning.querySelector('.ds-agent-status--done')).not.toBeNull();
    /* Nothing behind the line, so nothing to press. */
    await expect(reasoning.querySelector('button')).toBeNull();
  },
};

/* A card that waits on the reader until Confirm is pressed, the shape of a
   proposed change: it reports its wait under its own key. */
function ApprovalCard({ id }: { id: string }) {
  const [confirmed, setConfirmed] = useState(false);
  useTurnAwaiting(!confirmed, id);
  return (
    <div data-testid="approval-card">
      {confirmed ? (
        'Confirmed'
      ) : (
        <button type="button" onClick={() => setConfirmed(true)}>
          Confirm
        </button>
      )}
    </div>
  );
}

const APPROVAL_RENDERERS = {
  approval: (data: unknown) => <ApprovalCard id={String(data)} />,
};

const approvalTransport: ChatTransport = async function* () {
  yield { type: 'status', label: 'Thinking' };
  yield { type: 'card', card: { kind: 'approval', data: 'change-1' } };
  yield { type: 'delta', text: 'Nothing changes until you confirm.' };
  yield { type: 'done' };
};

/** What `useChatAgentState` reports, printed beside the panel as an opener's button would show it. */
function AgentStateReadout() {
  return <output data-testid="agent-state">{useChatAgentState()}</output>;
}

const builtInCardsTransport: ChatTransport = async function* () {
  yield { type: 'status', label: 'Thinking' };
  yield { type: 'card', card: { kind: 'chat-readout', data: { title: 'The latest 2 changes', icon: 'history', steps: [{ title: 'Mug updated', facts: [{ label: 'Price', value: '$15.00 → $18.00' }] }, { title: 'Poster updated', facts: [{ label: 'Stock', value: '12 → 3' }] }] } } };
  yield { type: 'card', card: { kind: 'chat-plan', data: { title: 'Restock plan', steps: [{ label: 'Count the shelf', status: 'completed' }, { label: 'Order what is short', status: 'active' }, { label: 'Tell the team', status: 'pending' }] } } };
  yield { type: 'card', card: { kind: 'chat-sources', data: { items: [{ title: 'Returns policy', href: '/policies/returns', detail: 'Read in full' }] } } };
  yield { type: 'card', card: { kind: 'chat-tool-call', data: { name: 'find_records', summary: 'Looked through products', detail: '3 products matched.' } } };
  yield { type: 'card', card: { kind: 'chat-usage', data: { title: 'Usage', items: [{ label: 'Messages today', value: 42, max: 60, valueText: '42 of 60' }] } } };
  yield { type: 'card', card: { kind: 'chat-message', data: { title: 'Shipping update', description: 'Two parcels leave on Monday.', meta: 'Fulfilment' } } };
  yield { type: 'card', card: { kind: 'chat-interrupt', data: { title: 'Send the reminder now?', options: [{ value: 'send', label: 'Send it', variant: 'primary' }, { value: 'wait', label: 'Wait' }] } } };
  yield { type: 'delta', text: 'Each of these is drawn by the chat itself.' };
  yield { type: 'done' };
};

/** The chat draws each of the library's AI cards by a kind of its own, with no renderer registered: a tool returns the card's props and the reply shows it. */
export const BuiltInCards: Story = {
  render: (args) => (
    <ChatProvider transport={builtInCardsTransport} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByRole('textbox', { name: 'Message' }), 'Show me every card{Enter}');
    for (const words of ['The latest 2 changes', 'Restock plan', 'Returns policy', 'find_records', 'Messages today', 'Shipping update', 'Send the reminder now?']) {
      /* The cards' code loads with the first of them, which a loaded runner takes its time over. */
      await waitFor(() => expect(canvas.queryAllByText(words).length).toBeGreaterThan(0), { timeout: 10000 });
    }
  },
};

/** A card that calls `useTurnAwaiting` holds its reply's status line on "Waiting for approval", and `useChatAgentState` reports `waiting` from the same record, so the line and the chat's opener always agree; pressing Confirm settles both. */
export const AwaitingApproval: Story = {
  render: (args) => (
    <ChatProvider transport={approvalTransport} renderers={APPROVAL_RENDERERS} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} />
        </Stage>
        <AgentStateReadout />
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox'), 'Cancel the order{Enter}');
    await waitFor(() => expect(canvas.getByText('Nothing changes until you confirm.')).toBeInTheDocument(), {
      timeout: 4000,
    });
    const card = canvas.getByTestId('approval-card');
    const reasoning = (card.closest('.ds-chat-widget__response') as HTMLElement).querySelector(
      '.ds-reasoning',
    ) as HTMLElement;
    await waitFor(() => expect(within(reasoning).getByText('Waiting for approval')).toBeInTheDocument(), {
      timeout: 4000,
    });
    await expect(reasoning.querySelector('.ds-agent-status--waiting')).not.toBeNull();
    await waitFor(() => expect(canvas.getByTestId('agent-state')).toHaveTextContent('waiting'), { timeout: 4000 });

    await userEvent.click(within(card).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(within(reasoning).getByText(/^Thought for \d+s$/)).toBeInTheDocument(), {
      timeout: 4000,
    });
    await expect(reasoning.querySelector('.ds-agent-status--done')).not.toBeNull();
    await waitFor(() => expect(canvas.getByTestId('agent-state')).not.toHaveTextContent('waiting'), { timeout: 4000 });
  },
};

/** A reply carrying a card: the plan renders inside the turn through the provider's renderers. */
export const RichContent: Story = {
  render: (args) => (
    <ChatProvider
      transport={createDemoTransport(FAST)}
      renderers={DEMO_RENDERERS}
      followups={false}
      feedback={false}
    >
      <OpenOnMount>
        <Stage>
          <ChatWidget {...args} starters={[{ id: 'plan', label: 'Set it all up for me' }]} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Set it all up for me' }, { timeout: 4000 }));
    await waitFor(
      () => expect(canvas.getByText('Invite the three teammates')).toBeInTheDocument(),
      { timeout: 15000 }
    );
  },
};

/* One card of every kind the demo renders, lifted from the script itself so
   a renderer added to the demo without a reply that carries it fails here,
   and every kind is rendered and axe-checked on every change. */
const EVERY_CARD = (() => {
  const seen = new Map<string, ChatCard>();
  for (const reply of [...DEMO_SCRIPT.nodes, ...DEMO_SCRIPT.fallbacks]) {
    if (reply.card && !seen.has(reply.card.kind)) seen.set(reply.card.kind, reply.card);
  }
  /* A renderer the demo still exports but the story no longer plays: the
     calendar permission is asked as a question now, in the conversation's
     own flow. Its card stays here, so the renderer is still drawn and
     axe-checked. */
  const unscripted: ChatCard[] = [
    {
      kind: 'interrupt',
      data: {
        title: 'Connect the shared calendar?',
        description: 'The assistant wants read access to the team calendar to suggest meeting times.',
        options: [
          { value: 'allow', label: 'Allow once', icon: 'check', variant: 'primary', answeredLabel: 'Allowed once' },
          { value: 'deny', label: 'Not now', variant: 'secondary', answeredLabel: 'Not now', answeredVariant: 'neutral' },
        ],
      },
    },
  ];
  for (const card of unscripted) if (!seen.has(card.kind)) seen.set(card.kind, card);
  return [...seen.values()];
})();

function InjectEveryCard({ children }: { children: ReactNode }) {
  const { injectTurn, turns } = useChatWidget();
  useEffect(() => {
    if (turns.length > 0) return;
    for (const card of EVERY_CARD) {
      injectTurn({ role: 'assistant', text: `A ${card.kind} card.`, card });
    }
  }, [injectTurn, turns.length]);
  return <>{children}</>;
}

/** Every card kind the demo ships, one turn each, rendered through the provider's renderers. */
export const EveryCard: Story = {
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <OpenOnMount>
        <InjectEveryCard>
          <Stage height={900}>
            <ChatWidget {...args} />
          </Stage>
        </InjectEveryCard>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The script (or the unscripted fixtures above) must carry a card for
    // every renderer the demo exports, plus the one kind the widget draws
    // itself: the artifact's tile.
    const kinds = EVERY_CARD.map((card) => card.kind).sort();
    expect(kinds).toEqual([...Object.keys(DEMO_RENDERERS), ARTIFACT_CARD_KIND].sort());
    for (const kind of kinds) {
      await waitFor(() => expect(canvas.getByText(`A ${kind} card.`)).toBeInTheDocument(), { timeout: 4000 });
    }
  },
};

/** The phone layout: greeting centred in the thread, starters over a bottom-pinned composer. */
export const Phone: Story = {
  args: { phone: true, compact: true },
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage width={390} height={760}>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
};

/** Every slot staged at once on a wide card: the built-in threads rail, the tab strip, the agent pane, attachments, mentions and a model picker. */
export const Rails: Story = {
  args: {
    threads: true,
    threadsProps: { defaultExpanded: true, profile: { name: 'Jordan Reyes', meta: 'jordan@acme.example' } },
    tabs: true,
    fileAttachments: true,
    mentions: DEMO_MENTIONS,
    placeholder: 'Ask anything, @ for entities or / for commands',
  },
  render: (args) => (
    <ChatProvider
      transport={createDemoTransport(FAST)}
      renderers={DEMO_RENDERERS}
      followups={false}
      feedback={false}
      threads={DEMO_THREADS}
    >
      <OpenOnMount>
        <Stage width={1100} height={760}>
          <ChatWidget
            {...args}
            agent={{ tabs: demoAgentTabs(args.title ?? 'Assistant') }}
            composerActions={<ModelPicker models={DEMO_MODELS} placement="top" />}
          />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The history rail is inline at this width; the agent pane opens from the header.
    await canvas.findByText('Compare the plan limits', undefined, { timeout: 4000 });
    await userEvent.click(canvas.getByRole('button', { name: 'Show the agent panel' }));
    await waitFor(() => expect(canvas.getByText('Watch the Q3 invoices')).toBeInTheDocument(), { timeout: 4000 });
    await userEvent.click(canvas.getByRole('button', { name: 'Hide the agent panel' }));
    // A conversation births a thread into the rail and a tab into the strip.
    // The starters stage a short shimmer before the chips arrive.
    await userEvent.click(
      await canvas.findByRole('button', { name: 'How do I get started?' }, { timeout: 4000 })
    );
    await waitFor(() => expect(canvas.getAllByText('New chat').length).toBeGreaterThan(0), { timeout: 4000 });
  },
};

/** The history rail as an app rail: a settings section at its foot (`placement: 'end'`) whose rows open their choices as menus, and the profile as an account card (`profile.actions`). */
export const RailSettingsAndAccount: Story = {
  args: {
    threads: true,
    threadsProps: {
      defaultExpanded: true,
      profile: {
        name: 'Jordan Reyes',
        meta: 'jordan@acme.example',
        actions: [
          { id: 'settings', label: 'Account settings', icon: 'manage_accounts', onSelect: fn() },
          { id: 'sign-out', label: 'Log out', icon: 'logout', destructive: true, onSelect: fn() },
        ],
      },
      sections: [
        {
          category: 'Appearance',
          placement: 'end',
          items: [
            {
              key: 'density',
              label: 'Density',
              icon: 'density_medium',
              value: 'Default',
              subNav: 'menu',
              children: [
                { key: 'density-default', label: 'Default', selected: true },
                { key: 'density-compact', label: 'Compact' },
              ],
            },
          ],
        },
      ],
    },
  },
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false} threads={DEMO_THREADS}>
      <OpenOnMount>
        <Stage width={1100} height={760}>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    // The settings row opens its choices as a menu from the row.
    await userEvent.click(await canvas.findByRole('button', { name: /Density/ }, { timeout: 4000 }));
    const compact = await body.findByRole('menuitemradio', { name: /Compact/ });
    await waitFor(() => expect(compact).toBeVisible());
    await userEvent.keyboard('{Escape}');
    // The profile is the account card: its menu holds the account's commands.
    await userEvent.click(canvas.getByRole('button', { name: /Jordan Reyes/ }));
    const logOut = await body.findByRole('menuitem', { name: /Log out/ });
    await waitFor(() => expect(logOut).toBeVisible());
  },
};

/** As a page, in the inset app shell mode: the history rail flush on the shell colour, the conversation and the agent pane in raised surfaces, the header controls in the pane's top row. */
export const InsetShell: Story = {
  args: {
    layout: 'inset',
    threads: true,
    threadsProps: { defaultExpanded: true, profile: { name: 'Jordan Reyes', meta: 'jordan@acme.example' } },
  },
  render: (args) => (
    <ChatProvider
      transport={createDemoTransport(FAST)}
      renderers={DEMO_RENDERERS}
      followups={false}
      feedback={false}
      threads={DEMO_THREADS}
    >
      <OpenOnMount>
        <Stage width={1100} height={760}>
          <ChatWidget {...args} agent={{ tabs: demoAgentTabs(args.title ?? 'Assistant'), defaultOpen: true }} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText('Watch the Q3 invoices', undefined, { timeout: 4000 });
    // The pane's own close gives way to the header toggle in its top row.
    await userEvent.click(canvas.getByRole('button', { name: 'Hide the agent panel' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Show the agent panel' })).toBeInTheDocument(), { timeout: 4000 });
  },
};

/** The compact shell density: the header's controls at 32px, the history rail's rows with them, and in flush the controls centred on the rail's logo row. */
export const CompactShell: Story = {
  args: {
    layout: 'flush',
    size: 'compact',
    threads: true,
    threadsProps: { defaultExpanded: true, profile: { name: 'Jordan Reyes', meta: 'jordan@acme.example' } },
  },
  render: (args) => (
    <ChatProvider
      transport={createDemoTransport(FAST)}
      renderers={DEMO_RENDERERS}
      followups={false}
      feedback={false}
      threads={DEMO_THREADS}
    >
      <OpenOnMount>
        <Stage width={1100} height={760}>
          <ChatWidget {...args} agent={{ tabs: demoAgentTabs(args.title ?? 'Assistant') }} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const toggle = await within(canvasElement).findByRole('button', { name: 'Show the agent panel' });
    expect(toggle.getBoundingClientRect().height).toBe(32);
    const rails = canvasElement.querySelector('.ds-chat-widget__rails') as HTMLElement;
    expect(rails.querySelector('.ds-app-sidebar--compact')).not.toBeNull();
    // The controls centre on the history rail's logo row.
    const logo = rails.querySelector('.ds-app-sidebar__logo')!.getBoundingClientRect();
    const box = toggle.getBoundingClientRect();
    expect(Math.abs(box.top + box.height / 2 - (logo.top + logo.height / 2))).toBeLessThan(0.5);
  },
};

/** The artifact panel: a reply that makes something opens it beside the conversation, and the header toggle closes and reopens it. */
export const Artifacts: Story = {
  args: { artifacts: true },
  render: (args) => (
    <ChatProvider
      transport={createDemoTransport(FAST)}
      renderers={DEMO_RENDERERS}
      artifactRenderers={DEMO_ARTIFACT_RENDERERS}
      followups={false}
      feedback={false}
    >
      <OpenOnMount>
        <Stage width={1100} height={760}>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Before the conversation has made anything, the toggle opens an empty state.
    await userEvent.click(await canvas.findByRole('button', { name: 'Show the artifact panel' }));
    await waitFor(() => expect(canvas.getByText('Nothing here yet')).toBeInTheDocument(), { timeout: 4000 });
    await userEvent.click(canvas.getByRole('button', { name: 'Hide the artifact panel' }));
    // An artifact that arrives at this width opens itself beside the chat.
    await userEvent.type(canvas.getByRole('textbox'), 'Draft the launch page{Enter}');
    const tile = await canvas.findByRole('button', { name: /Launch page/, pressed: true }, { timeout: 15000 });
    await waitFor(() => expect(canvas.getByTitle('Launch page')).toBeVisible(), { timeout: 4000 });
    // The tile is the one control both ways.
    await userEvent.click(tile);
    await waitFor(() => expect(tile).toHaveAttribute('aria-pressed', 'false'), { timeout: 4000 });
    await userEvent.click(canvas.getByRole('button', { name: 'Show the artifact panel' }));
    await waitFor(() => expect(tile).toHaveAttribute('aria-pressed', 'true'), { timeout: 4000 });
  },
};

/**
 * Clicks `button` and samples the conversation's width every frame for
 * longer than the glide: the samples must only move one way (a bow in the
 * split reads as a bounce), and each run ends where the other began.
 */
async function sampleGlide(conversation: HTMLElement, button: HTMLElement) {
  const widths = [conversation.getBoundingClientRect().width];
  await userEvent.click(button);
  const start = performance.now();
  while (performance.now() - start < 700) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    widths.push(conversation.getBoundingClientRect().width);
  }
  return widths;
}

const monotonic = (widths: number[], direction: 1 | -1) =>
  widths.every((width, i) => i === 0 || direction * (width - widths[i - 1]) >= -0.5);

/** The expand round trip both expand stories run. */
async function expandAndBack(canvasElement: HTMLElement, checkExpanded?: () => Promise<void>) {
  const canvas = within(canvasElement);
  const history = await canvas.findByText('Plan the launch week', undefined, { timeout: 4000 });
  const composer = canvas.getByRole('textbox');
  const conversation = canvasElement.querySelector<HTMLElement>('.ds-chat-widget__rails > .ds-chat-widget')!;
  await userEvent.type(composer, 'Draft the launch page{Enter}');
  await waitFor(() => expect(canvas.getByTitle('Launch page')).toBeVisible(), { timeout: 15000 });
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Expand the artifact' })).toBeVisible(), { timeout: 4000 });
  await new Promise((resolve) => setTimeout(resolve, 600));
  // The conversation folds without first swelling, and leaves once its fold has finished; the history never does.
  const out = await sampleGlide(conversation, canvas.getByRole('button', { name: 'Expand the artifact' }));
  await expect(monotonic(out, -1)).toBe(true);
  await waitFor(() => expect(composer).not.toBeVisible(), { timeout: 4000 });
  await expect(history).toBeVisible();
  await checkExpanded?.();
  // The way back is the same glide reversed, to the same width.
  const back = await sampleGlide(conversation, canvas.getByRole('button', { name: 'Collapse the artifact' }));
  await expect(monotonic(back, 1)).toBe(true);
  await expect(Math.abs(back[back.length - 1] - out[0])).toBeLessThan(1);
  await waitFor(() => expect(composer).toBeVisible(), { timeout: 4000 });
  // Escape steps an expanded card back too.
  await userEvent.click(canvas.getByRole('button', { name: 'Expand the artifact' }));
  await waitFor(() => expect(composer).not.toBeVisible(), { timeout: 4000 });
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(composer).toBeVisible(), { timeout: 4000 });
  await expect(history).toBeVisible();
}

/* Narrow enough that the card's resting width is over half the row, where
   a basis gliding against a grow share would bow the split. */
function ExpandStage(args: ChatWidgetProps) {
  return (
    <ChatProvider
      transport={createDemoTransport(FAST)}
      renderers={DEMO_RENDERERS}
      artifactRenderers={DEMO_ARTIFACT_RENDERERS}
      followups={false}
      feedback={false}
      threads={DEMO_THREADS}
    >
      <OpenOnMount>
        <Stage width={1180} height={760}>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  );
}

/**
 * Expanded, the artifact takes the conversation's room and nothing else:
 * the history rail keeps its place, the conversation folds out of the row
 * and the tab order in one smooth glide, and Escape gives it back.
 */
export const ArtifactExpanded: Story = {
  args: { artifacts: true, threads: true, threadsProps: { defaultExpanded: true } },
  render: (args) => <ExpandStage {...args} />,
  play: async ({ canvasElement }) => expandAndBack(canvasElement),
};

/**
 * The same in the inset shell mode: the card's header keeps room for
 * exactly the controls floating over it, and expanded, the card takes the
 * raised conversation's seat, flush to the history rail.
 */
export const ArtifactExpandedInset: Story = {
  args: { artifacts: true, threads: true, layout: 'inset', threadsProps: { defaultExpanded: true } },
  render: (args) => <ExpandStage {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expandAndBack(canvasElement, async () => {
      // Measured afresh on every try: the panel may still be sliding when the first one runs.
      await waitFor(
        () => {
          const rail = canvasElement.querySelector('.ds-chat-widget__history')!.getBoundingClientRect();
          const seat = canvasElement.querySelector('.ds-chat-widget__artifact-rail--open')!.getBoundingClientRect();
          expect(Math.abs(seat.left - rail.right)).toBeLessThan(1);
          // The card's own expand sits the controls' gap from the floating panel toggle.
          const expand = canvas.getByRole('button', { name: 'Collapse the artifact' }).getBoundingClientRect();
          const toggle = canvas.getByRole('button', { name: 'Hide the artifact panel' }).getBoundingClientRect();
          const controls = canvasElement.querySelector('.ds-artifact-panel__controls')!;
          const gap = parseFloat(getComputedStyle(controls).columnGap) || 0;
          expect(Math.abs(toggle.left - expand.right - gap)).toBeLessThan(1);
        },
        { timeout: 2000 },
      );
    });
  },
};

/* The stage both copy stories share: every slot that writes visible English
   switched on, so each string can be found on screen. */
function CopyStage(args: ChatWidgetProps) {
  return (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage width={1100} height={760}>
          <ChatWidget
            {...args}
            artifacts
            fileAttachments
            placementEnabled
            context={args.context ?? { label: 'Pricing' }}
            agent={{ tabs: demoAgentTabs(args.title ?? 'Assistant') }}
          />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  );
}

/** Opens each surface that writes copy and checks what it says, in the order the visitor meets it. */
async function expectCopy(
  canvasElement: HTMLElement,
  copy: {
    greetings: string[];
    context: string;
    hint: string;
    agentStatus: string;
    placements: string[];
    panelTitle: string;
    emptyTitle: string;
    emptyDescription: string;
  },
  names: { showAgent: string; hideAgent: string; placement: string; showArtifact: string }
) {
  const canvas = within(canvasElement);
  await waitFor(() =>
    expect(copy.greetings).toContain(canvasElement.querySelector('.ds-chat-widget__hello')?.textContent)
  );
  await expect(canvas.getByText(copy.context)).toBeInTheDocument();
  await expect(canvasElement.querySelector('.ds-attachment-drop-zone__hint')?.textContent).toBe(copy.hint);
  await userEvent.click(canvas.getByRole('button', { name: names.showAgent }));
  await waitFor(() => expect(canvas.getByText(copy.agentStatus)).toBeInTheDocument(), { timeout: 4000 });
  await userEvent.click(canvas.getByRole('button', { name: names.hideAgent }));
  await userEvent.click(canvas.getByRole('button', { name: names.placement }));
  for (const placement of copy.placements) {
    await expect(await screen.findByText(placement, undefined, { timeout: 2000 })).toBeInTheDocument();
  }
  await userEvent.keyboard('{Escape}');
  await userEvent.click(canvas.getByRole('button', { name: names.showArtifact }));
  await waitFor(() => expect(canvas.getByText(copy.emptyTitle)).toBeInTheDocument(), { timeout: 4000 });
  await expect(canvas.getByText(copy.panelTitle)).toBeInTheDocument();
  await expect(canvas.getByText(copy.emptyDescription)).toBeInTheDocument();
}

/** The widget's visible English at its defaults: the context note, the drop hint, the agent's status, the placement rows and the artifact panel's empty state. */
export const DefaultCopy: Story = {
  render: (args) => <CopyStage {...args} />,
  play: async ({ canvasElement }) => {
    await expectCopy(
      canvasElement,
      {
        greetings: ['Good morning', 'Good afternoon', 'Good evening'],
        context: 'Looking at “Pricing”',
        hint: 'Up to 50 MB each · 10 files max',
        agentStatus: 'Connected',
        placements: ['Dock right', 'Dock left', 'Floating'],
        panelTitle: 'Artifacts',
        emptyTitle: 'Nothing here yet',
        emptyDescription: 'What the chat makes for you, like a dashboard or a page, opens in this panel.',
      },
      {
        showAgent: 'Show the agent panel',
        hideAgent: 'Hide the agent panel',
        placement: 'Chat position',
        showArtifact: 'Show the artifact panel',
      }
    );
  },
};

/** A host that offers fewer seats: `placements` on the ChatProvider, here the two an app shell keeps (dock right and floating, since the rail holds the left edge). The position menu lists only those. */
export const OfferedPlacements: Story = {
  render: (args) => (
    <ChatProvider
      transport={createDemoTransport(FAST)}
      renderers={DEMO_RENDERERS}
      followups={false}
      feedback={false}
      placements={['right', 'floating']}
    >
      <OpenOnMount>
        <Stage width={900} height={640}>
          <ChatWidget {...args} placementEnabled />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Chat position' }));
    await expect(await screen.findByText('Dock right', undefined, { timeout: 2000 })).toBeInTheDocument();
    await expect(screen.getByText('Floating')).toBeInTheDocument();
    await expect(screen.queryByText('Dock left')).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
  },
};

/** Every string the widget writes, localised through its props: here in Spanish. */
export const LocalisedCopy: Story = {
  args: {
    title: 'Asistente Acme',
    tagline: '¿En qué podemos ayudarte hoy?',
    placeholder: 'Pregunta lo que quieras',
    disclaimer: 'Las respuestas pueden contener errores.',
    greetings: { morning: 'Buenos días', afternoon: 'Buenas tardes', evening: 'Buenas noches' },
    context: { label: 'Pricing', note: 'Viendo «Pricing»' },
    attachHint: (maxSize: string, maxFiles: number) => `Hasta ${maxSize} cada uno · ${maxFiles} archivos como máximo`,
    agentStatus: 'Conectado',
    placementLabels: { right: 'Acoplar a la derecha', left: 'Acoplar a la izquierda', floating: 'Flotante' },
    artifactPanelTitle: 'Artefactos',
    artifactEmptyTitle: 'Aún no hay nada',
    artifactEmptyDescription: 'Lo que el chat crea para ti, como un panel o una página, se abre aquí.',
    showAgentLabel: 'Mostrar el panel del agente',
    hideAgentLabel: 'Ocultar el panel del agente',
    placementLabel: 'Posición del chat',
    showArtifactLabel: 'Mostrar el panel de artefactos',
  },
  render: (args) => <CopyStage {...args} />,
  play: async ({ canvasElement }) => {
    await expectCopy(
      canvasElement,
      {
        greetings: ['Buenos días', 'Buenas tardes', 'Buenas noches'],
        context: 'Viendo «Pricing»',
        hint: 'Hasta 50 MB cada uno · 10 archivos como máximo',
        agentStatus: 'Conectado',
        placements: ['Acoplar a la derecha', 'Acoplar a la izquierda', 'Flotante'],
        panelTitle: 'Artefactos',
        emptyTitle: 'Aún no hay nada',
        emptyDescription: 'Lo que el chat crea para ti, como un panel o una página, se abre aquí.',
      },
      {
        showAgent: 'Mostrar el panel del agente',
        hideAgent: 'Ocultar el panel del agente',
        placement: 'Posición del chat',
        showArtifact: 'Mostrar el panel de artefactos',
      }
    );
  },
};

/* The composed-copy stories' conversation: the demo script, plus one reply
   that carries a trace and a fenced block, so the reasoning summary and a
   reply's CodeBlock both draw. */
const INSTALL_PROMPT = 'Show the install command';
function composedCopyTransport(): ChatTransport {
  const install = scriptChat()
    .user(INSTALL_PROMPT)
    .assistant('Run this in your project:\n\n```bash\nnpm install rift-ds\n```', {
      steps: [{ status: 'Reading the docs', point: 'Found the install line.' }],
      followups: ['How do I get started?'],
    })
    .transport(FAST);
  const demo = createDemoTransport(FAST);
  return (messages, signal) => {
    const last = [...messages].reverse().find((message) => message.role === 'user');
    return last?.content === INSTALL_PROMPT ? install(messages, signal) : demo(messages, signal);
  };
}

const COPY_MODELS: ChatModelOption[] = [
  { value: 'fast', id: 'model-fast', label: 'Fast', description: 'Quick answers', adaptiveThinking: false },
  { value: 'deep', id: 'model-deep', label: 'Deep', description: 'Careful answers', adaptiveThinking: true },
];

/* Every composed component that writes words switched on: the threads
   rail, the tab strip, the agent pane, the artifact panel, attachments and
   the model picker. */
function ComposedCopyStage(args: ChatWidgetProps) {
  return (
    <ChatProvider
      transport={composedCopyTransport()}
      renderers={DEMO_RENDERERS}
      artifactRenderers={DEMO_ARTIFACT_RENDERERS}
      followups={false}
      feedback={false}
      threads={DEMO_THREADS}
    >
      <OpenOnMount>
        <Stage width={1100} height={760}>
          <ChatWidget
            {...args}
            threads
            tabs
            artifacts
            fileAttachments
            models={COPY_MODELS}
            agent={{ tabs: demoAgentTabs(args.title ?? 'Assistant') }}
          />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  );
}

type ComposedCopy = {
  attach: string;
  files: string;
  remove: string;
  message: string;
  drop: string;
  conversation: string;
  modelPicker: string;
  modelList: string;
  threadOptions: string;
  pin: string;
  rename: string;
  showAgent: string;
  hideAgent: string;
  agentViews: string;
  copyCode: string;
  copyText: string;
  codeRegion: string;
  reasoning: RegExp;
  chosen: string;
  openChats: string;
  closeTab: string;
  step: string;
  skipAll: string;
  skipped: string;
  preview: string;
  code: string;
  view: string;
  expand: string;
  closeArtifact: string;
  panelCodeRegion: string;
};

const askIn = (canvasElement: HTMLElement, copy: ComposedCopy) => async (prompt: string) => {
  await userEvent.type(within(canvasElement).getByRole('textbox', { name: copy.message }), `${prompt}{Enter}`);
};

/** The parts that write words before anything is said: the composer, the drop overlay, the conversation region, the model picker, the threads rail and the agent pane. */
async function expectChromeCopy(canvasElement: HTMLElement, copy: ComposedCopy) {
  const canvas = within(canvasElement);
  await expect(await canvas.findByRole('button', { name: copy.attach })).toBeInTheDocument();
  await expect(canvas.getByRole('textbox', { name: copy.message })).toBeInTheDocument();
  await expect(canvasElement.querySelector('.ds-attachment-drop-zone__label')?.textContent).toBe(copy.drop);
  await expect(canvas.getByRole('region', { name: copy.conversation })).toBeInTheDocument();

  // The model picker's open list.
  await userEvent.click(canvas.getByRole('combobox', { name: copy.modelPicker }));
  await expect(await screen.findByRole('listbox', { name: copy.modelList })).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');

  // The threads rail: a row's menu trigger, and the menu's own rows. The
  // trigger is hover-revealed, so the test skips the pointer check (see
  // ThreadLifecycle).
  const menu = await canvas.findByRole(
    'button',
    { name: `${copy.threadOptions}: Plan the launch week` },
    { timeout: 4000 }
  );
  await userEvent.click(menu, { pointerEventsCheck: 0 });
  await expect(await screen.findByRole('menuitem', { name: copy.pin }, { timeout: 2000 })).toBeInTheDocument();
  await expect(screen.getByRole('menuitem', { name: copy.rename })).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');

  // The agent pane's tab strip.
  await userEvent.click(canvas.getByRole('button', { name: copy.showAgent }));
  await expect(await canvas.findByRole('tablist', { name: copy.agentViews }, { timeout: 4000 })).toBeInTheDocument();
  await userEvent.click(canvas.getByRole('button', { name: copy.hideAgent }));

  // A queued file: the tray's name and the tile's remove button, then the
  // sent message's files.
  const input = canvasElement.querySelector<HTMLInputElement>('.ds-composer input[type="file"]');
  await userEvent.upload(input as HTMLInputElement, new File(['hello'], 'notes.txt', { type: 'text/plain' }));
  await expect(await canvas.findByRole('button', { name: `${copy.remove} notes.txt` })).toBeInTheDocument();
  await expect(canvas.getByRole('list', { name: copy.files })).toBeInTheDocument();
  await userEvent.type(canvas.getByRole('textbox', { name: copy.message }), '{Enter}');
  await waitFor(() => expect(canvasElement.querySelector(`.ds-attachment-group [aria-label="${copy.files}"]`)).not.toBeNull(), {
    timeout: 4000,
  });
}

/** A reply's parts: its fenced code and reasoning summary, the follow-up row's record, and the tab strip the conversation opens. */
async function expectReplyCopy(canvasElement: HTMLElement, copy: ComposedCopy) {
  const canvas = within(canvasElement);
  await askIn(canvasElement, copy)(INSTALL_PROMPT);
  // The fence's language streams in with the words, so the region's name settles last.
  await expect(await canvas.findByRole('region', { name: copy.codeRegion }, { timeout: 8000 })).toBeInTheDocument();
  await expect(canvas.getByRole('button', { name: copy.copyCode }).textContent).toContain(copy.copyText);
  await waitFor(() => expect(canvas.getByText(copy.reasoning)).toBeInTheDocument(), { timeout: 4000 });

  // A follow-up sent from the row keeps it as the record, its pick named as chosen.
  await userEvent.click(await canvas.findByRole('button', { name: 'How do I get started?' }, { timeout: 4000 }));
  await waitFor(
    () =>
      expect(canvasElement.querySelector('.ds-prompt-suggestions__item--kept')?.textContent).toContain(copy.chosen),
    { timeout: 4000 }
  );

  // The tab strip the conversation opened, and its close buttons.
  await waitFor(() => expect(canvasElement.querySelector(`[aria-label="${copy.openChats}"]`)).not.toBeNull(), {
    timeout: 4000,
  });
  await expect(canvas.getAllByRole('button', { name: new RegExp(`^${copy.closeTab}: `) }).length).toBeGreaterThan(0);
}

/** A set of questions (the step count, Skip and the record it leaves), then the artifact panel (its view switch, its buttons and the code view's CodeBlock). */
async function expectPanelCopy(canvasElement: HTMLElement, copy: ComposedCopy) {
  const canvas = within(canvasElement);
  const ask = askIn(canvasElement, copy);
  await ask('Plan our launch kickoff');
  await waitFor(() => expect(canvas.getByText(copy.step)).toBeInTheDocument(), { timeout: 8000 });
  await userEvent.click(canvas.getByRole('button', { name: copy.skipAll }));
  await expect(canvas.getAllByText(copy.skipped)).toHaveLength(3);

  await waitFor(() => expect(canvas.getByRole('textbox', { name: copy.message })).not.toBeDisabled());
  await ask('Draft the launch page');
  const panel = await waitFor(
    () => {
      const node = canvasElement.querySelector<HTMLElement>('.ds-chat-widget__artifact-rail--open .ds-artifact-panel');
      expect(node).not.toBeNull();
      return node as HTMLElement;
    },
    { timeout: 8000 }
  );
  const inPanel = within(panel);
  await expect(inPanel.getByRole('tablist', { name: copy.view })).toBeInTheDocument();
  await expect(inPanel.getByRole('tab', { name: copy.preview })).toBeInTheDocument();
  await expect(inPanel.getByRole('button', { name: copy.expand })).toBeInTheDocument();
  await expect(inPanel.getByRole('button', { name: copy.closeArtifact })).toBeInTheDocument();
  await userEvent.click(inPanel.getByRole('tab', { name: copy.code }));
  await expect(await inPanel.findByRole('region', { name: copy.panelCodeRegion })).toBeInTheDocument();
  await expect(inPanel.getByRole('button', { name: copy.copyCode })).toBeInTheDocument();
}

const ENGLISH_COMPOSED: ComposedCopy = {
  attach: 'Attach files',
  files: 'Attachments',
  remove: 'Remove',
  message: 'Message',
  drop: 'Drop files to attach',
  conversation: 'Conversation',
  modelPicker: 'Choose a model',
  modelList: 'Model',
  threadOptions: 'Thread options',
  pin: 'Pin',
  rename: 'Rename',
  showAgent: 'Show the agent panel',
  hideAgent: 'Hide the agent panel',
  agentViews: 'Agent views',
  copyCode: 'Copy code',
  copyText: 'Copy',
  codeRegion: 'Code: bash',
  reasoning: /^(Thought for \d+s|Thought process)$/,
  chosen: '(chosen)',
  openChats: 'Open chats',
  closeTab: 'Close chat',
  step: '1 of 3',
  skipAll: 'Skip all',
  skipped: 'Skipped',
  preview: 'Preview',
  code: 'Code',
  view: 'Artifact view',
  expand: 'Expand the artifact',
  closeArtifact: 'Close the artifact',
  panelCodeRegion: 'Code: html',
};

const SPANISH_COMPOSED: ComposedCopy = {
  attach: 'Adjuntar archivos',
  files: 'Archivos adjuntos',
  remove: 'Quitar',
  message: 'Mensaje',
  drop: 'Suelta los archivos para adjuntarlos',
  conversation: 'Conversación',
  modelPicker: 'Elegir un modelo',
  modelList: 'Modelo',
  threadOptions: 'Opciones del hilo',
  pin: 'Fijar',
  rename: 'Renombrar',
  showAgent: 'Mostrar el panel del agente',
  hideAgent: 'Ocultar el panel del agente',
  agentViews: 'Vistas del agente',
  copyCode: 'Copiar el código',
  copyText: 'Copiar',
  codeRegion: 'Código: bash',
  reasoning: /^(Razonó durante \d+ s|Proceso de razonamiento)$/,
  chosen: '(elegida)',
  openChats: 'Chats abiertos',
  closeTab: 'Cerrar el chat',
  step: '1 de 3',
  skipAll: 'Omitir todo',
  skipped: 'Omitida',
  preview: 'Vista previa',
  code: 'Código',
  view: 'Vista del artefacto',
  expand: 'Ampliar el artefacto',
  closeArtifact: 'Cerrar el artefacto',
  panelCodeRegion: 'Código: html',
};

/* The rail opens expanded in both languages, so its rows' menus are reachable. */
const ENGLISH_ARGS: Partial<ChatWidgetProps> = { threadsProps: { defaultExpanded: true } };

/* Every grouped label prop set, plus the threads rail's and the tab strip's
   own props, in Spanish. */
const SPANISH_ARGS: Partial<ChatWidgetProps> = {
  modelPickerLabel: 'Elegir un modelo',
  showAgentLabel: 'Mostrar el panel del agente',
  hideAgentLabel: 'Ocultar el panel del agente',
  pastedTextLabel: 'Texto pegado',
  reasoningLabel: (seconds?: number) =>
    seconds === undefined ? 'Proceso de razonamiento' : `Razonó durante ${seconds} s`,
  composerLabels: {
    attachLabel: 'Adjuntar archivos',
    dropLabel: 'Suelta los archivos para adjuntarlos',
    filesLabel: 'Archivos adjuntos',
    stopLabel: 'Detener la respuesta',
    'aria-label': 'Mensaje',
    attachmentTileLabels: { removeLabel: (name: string) => `Quitar ${name}` },
  },
  attachmentDropZoneLabels: { label: 'Suelta los archivos para adjuntarlos' },
  attachmentGroupLabels: {
    label: 'Archivos adjuntos',
    attachmentViewerLabels: { closeLabel: 'Cerrar' },
  },
  chatThreadLabels: { 'aria-label': 'Conversación', jumpLabel: 'Ir al último mensaje' },
  modelPickerLabels: { listLabel: 'Modelo', placeholder: 'Elegir un modelo' },
  threadsProps: {
    defaultExpanded: true,
    historyLabel: 'Historial',
    threadPanelLabels: { threadMenuLabel: 'Opciones del hilo', pinnedLabel: 'Fijado', projectsLabel: 'Proyectos' },
    actionLabels: { pin: 'Fijar', unpin: 'Soltar', rename: 'Renombrar', delete: 'Eliminar' },
  },
  tabsProps: { ariaLabel: 'Chats abiertos', closeLabel: 'Cerrar el chat' },
  agentRailLabels: { tabsLabel: 'Vistas del agente' },
  codeBlockLabels: {
    copyLabel: 'Copiar el código',
    copyText: 'Copiar',
    copiedLabel: 'Copiado',
    codeLabel: (language?: string) => (language ? `Código: ${language}` : 'Código'),
  },
  promptSuggestionsLabels: { chosenLabel: '(elegida)' },
  questionCardLabels: {
    step: (current: number, total: number) => `${current} de ${total}`,
    skip: 'Omitir',
    skipAll: 'Omitir todo',
    skipped: 'Omitida',
  },
  questionSummaryLabels: { missingLabel: 'Sin respuesta' },
  artifactPanelLabels: {
    previewLabel: 'Vista previa',
    codeLabel: 'Código',
    viewLabel: 'Vista del artefacto',
    expandLabel: 'Ampliar el artefacto',
    collapseLabel: 'Reducir el artefacto',
    closeLabel: 'Cerrar el artefacto',
    codeBlockLabels: { copyLabel: 'Copiar el código', copyText: 'Copiar', codeLabel: 'Código: html' },
  },
};

/** The composed parts' English at its defaults, before anything is said: the composer, the drop overlay, the conversation, the model picker, the threads rail and the agent pane. */
export const ComposedDefaultCopy: Story = {
  args: ENGLISH_ARGS,
  render: (args) => <ComposedCopyStage {...args} />,
  play: async ({ canvasElement }) => expectChromeCopy(canvasElement, ENGLISH_COMPOSED),
};

/** The same parts localised through the grouped label props and `threadsProps`: here in Spanish. */
export const ComposedLocalisedCopy: Story = {
  args: SPANISH_ARGS,
  render: (args) => <ComposedCopyStage {...args} />,
  play: async ({ canvasElement }) => expectChromeCopy(canvasElement, SPANISH_COMPOSED),
};

/** A reply's English at its defaults: its fenced code, its reasoning summary, the follow-up row's record and the tab strip. */
export const ReplyDefaultCopy: Story = {
  args: ENGLISH_ARGS,
  render: (args) => <ComposedCopyStage {...args} />,
  play: async ({ canvasElement }) => expectReplyCopy(canvasElement, ENGLISH_COMPOSED),
};

/** The same reply localised through `codeBlockLabels`, `reasoningLabel`, `promptSuggestionsLabels` and `tabsProps`: here in Spanish. */
export const ReplyLocalisedCopy: Story = {
  args: SPANISH_ARGS,
  render: (args) => <ComposedCopyStage {...args} />,
  play: async ({ canvasElement }) => expectReplyCopy(canvasElement, SPANISH_COMPOSED),
};

/** A set of questions and the artifact panel at their English defaults. */
export const PanelsDefaultCopy: Story = {
  args: ENGLISH_ARGS,
  render: (args) => <ComposedCopyStage {...args} />,
  play: async ({ canvasElement }) => expectPanelCopy(canvasElement, ENGLISH_COMPOSED),
};

/** The same localised through `questionCardLabels` and `artifactPanelLabels`: here in Spanish. */
export const PanelsLocalisedCopy: Story = {
  args: SPANISH_ARGS,
  render: (args) => <ComposedCopyStage {...args} />,
  play: async ({ canvasElement }) => expectPanelCopy(canvasElement, SPANISH_COMPOSED),
};

/** A thread's lifecycle: pin it, rename it, and the row follows. */
export const ThreadLifecycle: Story = {
  args: { threads: true, threadsProps: { defaultExpanded: true } },
  render: (args) => (
    <ChatProvider
      transport={createDemoTransport(FAST)}
      renderers={DEMO_RENDERERS}
      followups={false}
      feedback={false}
      threads={DEMO_THREADS}
    >
      <OpenOnMount>
        <Stage width={960} height={720}>
          <ChatWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText('Plan the launch week', undefined, { timeout: 4000 });
    // Pin from the row's menu. The trigger is hover-revealed (pointer-events
    // off until the row is hovered), so the test reaches it the way a mouse
    // would not have to: by skipping the pointer check.
    const menu = canvas.getByRole('button', { name: /: Plan the launch week$/ });
    await userEvent.click(menu, { pointerEventsCheck: 0 });
    const pin = await screen.findByRole('menuitem', { name: 'Pin' }, { timeout: 2000 });
    await userEvent.click(pin);
    await waitFor(() => expect(canvas.getByText('Plan the launch week')).toBeInTheDocument());
    // Rename inline: the editor takes the new title on Enter.
    await userEvent.click(canvas.getByRole('button', { name: /: Plan the launch week$/ }), {
      pointerEventsCheck: 0,
    });
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }, { timeout: 2000 }));
    // The rename editor carries the current title; the composer is the other textbox.
    const editor = await canvas.findByDisplayValue('Plan the launch week', undefined, { timeout: 2000 });
    await userEvent.clear(editor);
    await userEvent.type(editor, 'Plan launch week two{Enter}');
    await waitFor(() => expect(canvas.getByText('Plan launch week two')).toBeInTheDocument(), { timeout: 2000 });
  },
};

/** The welcome heading rearranged: a mark over the column, the time-of-day greeting as the large line, a paragraph under it, centred over the composer. The heading is ChatWelcome, which the widget seats with these props passed through. */
export const WelcomeHeading: Story = {
  args: {
    welcomeAlign: 'center',
    welcomeLogo: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="var(--color-brand-mark)" />
      </svg>
    ),
    showGreeting: false,
    tagline: (greeting: string) => greeting,
    welcomeDescription: 'Ask about your workspace, your plan or your team. Nothing changes until you confirm it.',
  },
  play: async ({ canvasElement }) => {
    const heading = await waitFor(() => {
      const el = canvasElement.querySelector('.ds-chat-widget__greeting');
      if (!el) throw new Error('no welcome heading');
      return el;
    });
    await expect(heading).toHaveClass('ds-chat-widget__greeting--center');
    await expect(heading.querySelector('.ds-chat-widget__welcome-logo svg')).not.toBeNull();
    await expect(heading.querySelector('.ds-chat-widget__hello')).toBeNull();
    await waitFor(() =>
      expect(heading.querySelector('.ds-chat-widget__ask')?.textContent).toMatch(/^Good (morning|afternoon|evening)$/),
    );
    await expect(heading.querySelector('.ds-chat-widget__welcome-description')).toHaveTextContent(
      'Nothing changes until you confirm it.',
    );
  },
};

/** A welcome screen with a dashboard under the composer, the chat as a home page. */
export const WelcomeDashboard: Story = {
  args: { showStarters: false, widgetsLayout: 'scroll', widgetsWidth: 'wide' },
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <OpenOnMount>
        <Stage width={1100} height={760}>
          <DashboardWidget {...args} />
        </Stage>
      </OpenOnMount>
    </ChatProvider>
  ),
};

function DashboardWidget(args: ChatWidgetProps) {
  const { send } = useChatWidget();
  return <ChatWidget {...args} widgets={<DemoWelcome variant="dashboard" onAsk={(prompt) => send(prompt)} />} />;
}

/** The launcher: a floating button that opens the panel, docked beside the page on a wide viewport and over it on a narrow one. */
export const Launcher: Story = {
  parameters: { layout: 'fullscreen', ...DOCK_VIEWPORT.parameters },
  globals: DOCK_VIEWPORT.globals,
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <div style={{ minHeight: '100dvh', padding: 'var(--padding-800)' }}>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
          The page. The launcher sits in the corner; the panel docks beside this text on a wide
          viewport and covers it on a narrow one.
        </p>
      </div>
      <ChatLauncher label="Ask Acme" widget={{ ...args, closeEnabled: true }} />
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Ask Acme' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Close chat' })).toBeInTheDocument(), {
      timeout: 4000,
    });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Ask Acme' })).toBeInTheDocument(), {
      timeout: 4000,
    });
    // Opened again and left open, docked, so the axe pass reads the panel as
    // a complementary landmark with nothing landmarked inside it.
    await userEvent.click(canvas.getByRole('button', { name: 'Ask Acme' }));
    const panel = await canvas.findByRole('complementary', { name: /./ }, { timeout: 4000 });
    await waitFor(() => expect(within(panel).getByRole('button', { name: 'Close chat' })).toBeInTheDocument(), {
      timeout: 4000,
    });
    await expect(document.documentElement.getAttribute('data-chat')).toBe('docked');
  },
};

const TAKEOVER_PAGE = (
  <div style={{ padding: 'var(--padding-400)', blockSize: '200rem' }}>
    <p>The page.</p>
  </div>
);

/* Open, the panel is the whole screen and the page is gone; a notice stays; closed, the page is back where it was scrolled. */
const takeoverPlay: Story['play'] = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const page = canvas.getByText('The page.');
  const notice = document.createElement('div');
  notice.setAttribute('aria-live', 'polite');
  notice.textContent = 'Saved';
  notice.style.cssText = 'position: fixed; inset-block-end: 0; inset-inline: 0; z-index: var(--layer-modal)';
  document.body.append(notice);
  try {
    window.scrollTo(0, 600);
    await waitFor(() => expect(window.scrollY).toBe(600));
    await userEvent.click(await canvas.findByRole('button', { name: 'Ask Acme' }));
    const panel = await canvas.findByRole('dialog', { name: 'Chat' });
    await waitFor(() => {
      /* Where it comes to rest is the point, not how it gets there: a test page that draws few frames would be measured on the way. */
      for (const motion of document.getAnimations()) if ((motion.effect as KeyframeEffect | null)?.target?.contains(panel)) motion.finish();
      const { top, left, width, height } = panel.getBoundingClientRect();
      expect([top, left, width, Math.round(height)]).toEqual([0, 0, window.innerWidth, window.innerHeight]);
      expect(document.documentElement.scrollHeight).toBe(window.innerHeight);
    });
    expect(getComputedStyle(panel).position).toBe('relative');
    expect(page).not.toBeVisible();
    expect(notice).toBeVisible();
    /* On top of the chat, not only drawn: dialogs sit on this layer and notices above it. */
    expect(document.elementFromPoint(window.innerWidth / 2, window.innerHeight - 4)).toBe(notice);
    await userEvent.click(await within(panel).findByRole('button', { name: 'Close chat' }, { timeout: 4000 }));
    await waitFor(() => expect(page).toBeVisible());
    expect(window.scrollY).toBe(600);
    /* The button that opened it is drawn anew, and focus is on it rather than lost to the page. */
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Ask Acme' })).toHaveFocus());
    expect(document.querySelector('[data-ds-chat-around], [data-ds-chat-behind]')).toBeNull();
  } finally {
    notice.remove();
  }
};

/** A dialog that arrives while the chat is open (an agent asking to be allowed a change) shows above the chat, its scrim and its button. The chat is inert while it is up, so a press on the chat lands on the dialog's own backdrop and never on something hidden. */
export const LauncherUnderADialog: Story = {
  parameters: { layout: 'fullscreen' },
  render: function UnderADialog(args) {
    const [asked, setAsked] = useState(false);
    return (
      <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
        <p>The page.</p>
        <ChatLauncher label="Ask Acme" widget={{ ...args, closeEnabled: true }} />
        <button type="button" data-testid="ask" hidden onClick={() => setAsked(true)} />
        <Dialog open={asked} onOpenChange={setAsked} title="Allow Claude to use Edit product?" footer={<Button label="Allow once" onClick={() => setAsked(false)} />} />
      </ChatProvider>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Ask Acme' }));
    const panel = await waitFor(() => {
      const found = document.querySelector<HTMLElement>('.ds-chat-launcher__panel');
      expect(found).not.toBeNull();
      return found!;
    });
    canvas.getByTestId('ask').click();
    const dialog = await within(document.body).findByRole('dialog', { name: 'Allow Claude to use Edit product?' });
    const layer = dialog.closest('.ds-dialog')!;
    const over = (el: Element, across: number) => {
      const box = el.getBoundingClientRect();
      return document.elementsFromPoint(box.left + box.width * across, box.top + box.height / 2)[0];
    };
    await waitFor(() => {
      const allow = within(dialog).getByRole('button', { name: 'Allow once' });
      for (const across of [0.1, 0.5, 0.9]) expect(allow.contains(over(allow, across))).toBe(true);
      for (const across of [0.1, 0.5, 0.9]) expect(layer.contains(over(panel, across))).toBe(true);
    });
    /* Inert, the chat takes no press wherever it is drawn, so the hit alone proves nothing: the layers must be in order too. */
    expect(Number(getComputedStyle(layer).zIndex)).toBeGreaterThan(Number(getComputedStyle(panel).zIndex));
  },
};

/** On a phone the open chat is the whole screen, in the document's own flow, and the page behind it is hidden with no rule in the host. */
export const LauncherOnAPhone: Story = {
  parameters: { layout: 'fullscreen' },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      {TAKEOVER_PAGE}
      <ChatLauncher label="Ask Acme" widget={{ ...args, closeEnabled: true }} />
    </ChatProvider>
  ),
  play: takeoverPlay,
};

/** The same with the launcher mounted inside the app shell: the shell gives up its box while the chat is open, and has it back when it closes. */
export const LauncherInAShellOnAPhone: Story = {
  ...LauncherOnAPhone,
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <AppLayout theme="inherit" logoText="Acme" sections={[{ items: [{ key: 'home', label: 'Home', icon: 'home' }] }]} activeKey="home">
        {TAKEOVER_PAGE}
        <ChatLauncher label="Ask Acme" widget={{ ...args, closeEnabled: true }} />
      </AppLayout>
    </ChatProvider>
  ),
};

/** A host whose own stylesheet already hides its page from the launcher's attribute is left as it is: the launcher marks nothing. */
export const LauncherOnAPhoneHiddenByTheHost: Story = {
  ...LauncherOnAPhone,
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <style>{`html[data-chat='takeover'] body { padding: 0; margin: 0; } html[data-chat='takeover'] .story-page { display: none; }`}</style>
      <div className="story-page">{TAKEOVER_PAGE}</div>
      <ChatLauncher label="Ask Acme" widget={{ ...args, closeEnabled: true }} />
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Ask Acme' }));
    await canvas.findByRole('dialog', { name: 'Chat' });
    await waitFor(() => expect(canvas.getByText('The page.')).not.toBeVisible());
    expect(document.querySelector('[data-ds-chat-around], [data-ds-chat-behind]')).toBeNull();
  },
};

/** The flush dock (surface="flush") beside AppLayout's flush app bar: docked, the panel runs full height and edge to edge, the page's room is its width alone, and its header row sits on the bar's line. Below the dock threshold the overlay keeps the raised card. */
export const LauncherFlushDock: Story = {
  parameters: { layout: 'fullscreen', ...DOCK_VIEWPORT.parameters },
  globals: DOCK_VIEWPORT.globals,
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <AppLayout
        layout="flush"
        theme="inherit"
        logoText="Acme"
        sections={[{ items: [{ key: 'home', label: 'Home', icon: 'home' }] }]}
        activeKey="home"
        toolbar={<AppToolbar onSearch={() => {}} onChat={() => {}} />}
      >
        <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>The page.</p>
      </AppLayout>
      <ChatLauncher label="Ask Acme" surface="flush" widget={{ ...args, closeEnabled: true }} />
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Ask Acme' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Close chat' })).toBeInTheDocument(), {
      timeout: 4000,
    });
    const root = document.documentElement;
    const panel = document.querySelector<HTMLElement>('.ds-chat-launcher__panel');
    await expect(panel).not.toBeNull();
    if (root.getAttribute('data-chat') === 'docked') {
      // Docked: the flush dock, its surface marked for the shell's room.
      await expect(panel!.classList.contains('ds-chat-launcher__panel--flush')).toBe(true);
      await expect(root.getAttribute('data-chat-surface')).toBe('flush');
      await waitFor(() => expect(Math.round(panel!.getBoundingClientRect().top)).toBe(0));
      // The header row's foot is the bar's foot: one line across both.
      const bar = canvasElement.querySelector<HTMLElement>('.ds-app-layout__app-bar');
      const header = panel!.querySelector<HTMLElement>('.ds-chat-header');
      await expect(bar).not.toBeNull();
      await expect(header).not.toBeNull();
      await waitFor(() =>
        expect(Math.round(header!.getBoundingClientRect().bottom)).toBe(Math.round(bar!.getBoundingClientRect().bottom)),
      );
    } else {
      // Overlaying: the raised card, and no flush marker on the page.
      await expect(panel!.classList.contains('ds-chat-launcher__panel--flush')).toBe(false);
      await expect(root.hasAttribute('data-chat-surface')).toBe(false);
    }
    // Left open, so the axe pass reads the docked panel and the app bar together.
  },
};

/* Holds each reply at a point the play function releases, so it can read the
   button at every stage with the panel closed. */
let releaseAgent: (() => void) | undefined;
const hold = () =>
  new Promise<void>((resolve) => {
    releaseAgent = resolve;
  });
const agentTransport: ChatTransport = async function* (messages) {
  yield { type: 'status', label: 'Working' };
  await hold();
  if (messages[messages.length - 1].content === 'Fail') {
    yield { type: 'error', message: 'That failed.' };
  } else {
    yield { type: 'delta', text: 'First words.' };
    await hold();
  }
  yield { type: 'done' };
};

/* The button says its state aloud, through the status region inside the launcher. */
const spoken = (root: HTMLElement) => root.querySelector('.ds-chat-launcher__fab [role="status"]')?.textContent;

function PanelBesideTheButton(args: ChatWidgetProps) {
  const [open, setOpen] = useState(true);
  return (
    <ChatProvider transport={createDemoTransport(FAST)} followups={false} feedback={false}>
      <AppLayout sections={[]}>
        <Button label="Open the record" onClick={() => setOpen(true)} />
        <Drawer open={open} onOpenChange={setOpen} layout="docked" title="A record" footer={<Button label="Undo" variant="secondary" tone="neutral" size="compact" />}>
          <p style={{ margin: 0, minBlockSize: '120vh' }}>More than the panel can show at once.</p>
        </Drawer>
      </AppLayout>
      <ChatLauncher label="Ask Acme" widget={{ ...args, closeEnabled: true }} />
    </ChatProvider>
  );
}

/** A docked panel's foot stands above the closed chat button, with no `reserveSpace` asked for: every part of its buttons can be pressed. */
export const LauncherClearsADockedPanel: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => <PanelBesideTheButton {...args} />,
  play: async () => {
    const undo = await screen.findByRole('button', { name: 'Undo' });
    await screen.findByRole('button', { name: 'Ask Acme' });
    await waitFor(() => {
      const { left, right, top, height } = undo.getBoundingClientRect();
      for (const x of [left + 4, (left + right) / 2, right - 4]) expect(undo.contains(document.elementFromPoint(x, top + height / 2))).toBe(true);
    });
  },
};

/** `reserveSpace`: at the end of the page nothing is left under the button, and with the chat open no room is kept. */
export const LauncherReservesItsSpace: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} followups={false} feedback={false}>
      <AppLayout sections={[]} width="full">
        <p style={{ margin: 0, minBlockSize: '120vh' }}>A page longer than the window.</p>
        <p data-testid="end" style={{ margin: 0 }}>The end of the page, with <a href="#top">a link</a> to press.</p>
      </AppLayout>
      <ChatLauncher reserveSpace label="Ask Acme" widget={{ ...args, closeEnabled: true }} />
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = await canvas.findByRole('button', { name: 'Ask Acme' });
    const end = canvas.getByTestId('end');
    /* All the way down, whichever of them scrolls: the shell's surface or the page. */
    for (let at: HTMLElement | null = end; at; at = at.parentElement) at.scrollTop = at.scrollHeight;
    await waitFor(() => expect(end.getBoundingClientRect().bottom).toBeLessThanOrEqual(button.getBoundingClientRect().top));
    await expect(document.documentElement).toHaveAttribute('data-chat-launcher');
    /* Open, the button is gone and so is its room. */
    await userEvent.click(button);
    await waitFor(() => expect(document.documentElement).not.toHaveAttribute('data-chat-launcher'));
  },
};

/** The same room with `hostAttribute={false}`, where the launcher writes nothing else on the page. */
export const LauncherReservesItsSpaceAlone: Story = {
  ...LauncherReservesItsSpace,
  /* Its play function is another story's, where Storybook cannot see it to add this. */
  tags: ['play-fn'],
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} followups={false} feedback={false}>
      <AppLayout sections={[]} width="full">
        <p style={{ margin: 0, minBlockSize: '120vh' }}>A page longer than the window.</p>
        <p data-testid="end" style={{ margin: 0 }}>The end of the page, with <a href="#top">a link</a> to press.</p>
      </AppLayout>
      <ChatLauncher reserveSpace hostAttribute={false} label="Ask Acme" widget={{ ...args, closeEnabled: true }} />
    </ChatProvider>
  ),
};

/** Right to left, the docked chat keeps its side of the screen, and a notice in either corner still keeps clear of it. */
export const NoticesClearTheDockRightToLeft: Story = {
  parameters: { layout: 'fullscreen', viewport: { options: { dock: { name: 'Dock', styles: { width: '1600px', height: '900px' } } } } },
  globals: { viewport: { value: 'dock' } },
  render: () => (
    <>
      {(['bottom-right', 'bottom-left'] as const).map((position) => (
        <div key={position} className={`ds-toast-container ds-toast-container--${position}`} data-testid={position}>
          <Toast description="Saved" />
        </div>
      ))}
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const root = document.documentElement;
    const direction = root.dir;
    root.dir = 'rtl';
    root.style.setProperty('--ds-chat-width', '300px');
    const box = (id: string) => canvas.getByTestId(id).getBoundingClientRect();
    try {
      /* `-right` is the end of the line, the left of the screen here. */
      root.setAttribute('data-chat', 'docked');
      await waitFor(() => expect(window.innerWidth - box('bottom-left').right).toBeGreaterThanOrEqual(300));
      await expect(box('bottom-right').left).toBeLessThan(40);
      root.setAttribute('data-chat', 'docked-left');
      await waitFor(() => expect(box('bottom-right').left).toBeGreaterThanOrEqual(300));
      await expect(window.innerWidth - box('bottom-left').right).toBeLessThan(40);
    } finally {
      root.removeAttribute('data-chat');
      root.style.removeProperty('--ds-chat-width');
      root.dir = direction;
    }
  },
};

/** Closing the panel mid-reply keeps the reply's progress on the button, through to its ending. */
export const LauncherAgentState: Story = {
  render: (args) => (
    <ChatProvider transport={agentTransport} followups={false} feedback={false}>
      <ChatLauncher label="Ask Acme" widget={{ ...args, closeEnabled: true }} />
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const says = (words: string) =>
      waitFor(() => expect(spoken(canvasElement)).toBe(words), { timeout: 4000 });
    const ask = async (text: string) => {
      await userEvent.click(await canvas.findByRole('button', { name: /^Ask Acme/ }));
      await userEvent.type(await canvas.findByRole('textbox'), `${text}{Enter}`);
      await userEvent.click(canvas.getByRole('button', { name: 'Close chat' }));
    };

    await ask('Hello');
    await says('Thinking');
    releaseAgent?.();
    await says('Working');
    releaseAgent?.();
    await says('Done');
    // The ending is reported once, then the button rests.
    await waitFor(() => expect(spoken(canvasElement)).toBeFalsy(), { timeout: 6000 });

    await ask('Fail');
    await says('Thinking');
    releaseAgent?.();
    await says('Failed');
  },
};

/** A question left unanswered behind a closed panel holds the button at waiting. */
export const LauncherWaiting: Story = {
  render: (args) => (
    <ChatProvider transport={createDemoTransport(FAST)} renderers={DEMO_RENDERERS} followups={false} feedback={false}>
      <ChatLauncher label="Ask Acme" widget={{ ...args, closeEnabled: true }} />
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: /^Ask Acme/ }));
    await userEvent.type(await canvas.findByRole('textbox'), 'Help me pick a plan{Enter}');
    await canvas.findByRole('button', { name: 'Just me' }, { timeout: 15000 });
    await userEvent.click(canvas.getByRole('button', { name: 'Close chat' }));
    await waitFor(() => expect(spoken(canvasElement)).toBe('Waiting for you'), { timeout: 4000 });
  },
};
