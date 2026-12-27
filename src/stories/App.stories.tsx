import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { AppActionButton, AppLive, AppProvider, connectApp, createAppScript, scriptOf, useApp, useAppAction, useAppRecords, type AppConnection } from '../app/client';
import { createAppServer, createMemoryData, createMemoryStore } from '../app/server';
import type { ChatTransport } from '../chat/types';
import { ChatProvider, ChatWidget, useChatWidget } from '../chat';
import '../chat/ChatWidget.css';
import { Button } from '../components/Button/Button';
import { DataTable } from '../components/DataTable/DataTable';
import { Stack } from '../components/Stack/Stack';
import { AppActivityPanel } from '../cli/templates/blocks/components/blocks/AppActivity';
import { confirmation } from '../cli/templates/chat/components/chat/proposals/confirmation';
import { CardPresses } from '../cli/templates/chat/components/chat/proposals/presses';
import { ACTION_RENDERERS } from '../cli/templates/chat/components/chat/proposals/renderers';
import { shop, type Product } from './app-fixture';

/**
 * An app declared as its features (rift-ds/app), run whole in the browser: the
 * server, its store and its data are the real ones, over memory. The page's
 * button and the chat's cards make the same change, and it has one log.
 */

const ADA = { id: 'ada', name: 'Ada' };

function Shop() {
  const { records } = useAppRecords<Product>('products');
  const { state } = useApp();
  const { setOpen, open } = useChatWidget();
  return (
    <Stack gap="400">
      <ul aria-label="Products">
        {records?.map(({ id, values }) => (
          <li key={id}>
            {values.name}: {values.price} <AppActionButton action="edit-product" records={[id]} label={`Edit ${values.name}`} size="compact" variant="secondary" tone="neutral" />
          </li>
        ))}
      </ul>
      <p aria-label="Log">{state?.log.map((entry) => entry.title).join('; ') || 'Nothing yet'}</p>
      {open ? null : <Button label="Open the chat" onClick={() => setOpen(true)} />}
      <div style={{ blockSize: 520 }}>
        <ChatWidget title="Assistant" tagline="What should change?" starters={scriptOf(shop).map(({ prompt }) => ({ id: prompt, label: prompt }))} fullscreenEnabled={false} closeEnabled={false} />
      </div>
    </Stack>
  );
}

/**
 * The timing a slow machine finds by chance: the reply that carries the card is
 * still arriving when Allow once is pressed, and ends while the change is being
 * made.
 */
function endDuringThePress(made: AppConnection): { connection: AppConnection; transport: ChatTransport } {
  let pressed = () => {};
  const press = new Promise<void>((resolve) => {
    pressed = resolve;
  });
  const script = createAppScript(made, scriptOf(shop));
  return {
    connection: {
      ...made,
      confirm: async (...args) => {
        pressed();
        await new Promise((resolve) => setTimeout(resolve, 400));
        return made.confirm(...args);
      },
    },
    transport: async function* held(messages, signal) {
      for await (const event of script(messages, signal)) {
        yield event;
        if (event.type === 'card') await press;
      }
    },
  };
}

function Demo({ slowPress = false, blocked = false }: { slowPress?: boolean; blocked?: boolean }) {
  const [{ connection, transport }] = useState(() => {
    const server = createAppServer({ app: shop, data: createMemoryData(shop), store: createMemoryStore(), person: () => ADA });
    if (blocked) void server.setPermission(ADA, 'assistant', 'edit-product', 'blocked');
    const made = connectApp({ server, person: ADA });
    return slowPress ? endDuringThePress(made) : { connection: made, transport: createAppScript(made, scriptOf(shop)) };
  });
  return (
    <AppProvider connection={connection}>
      <ChatProvider transport={transport} followups={false} feedback={false}>
        <Shop />
        <AppLive />
      </ChatProvider>
    </AppProvider>
  );
}

const meta = { title: 'Foundations/App', component: Demo, parameters: { layout: 'padded' } } satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The page's own way in: a form filled from the record, what will change, then the change and its notice. */
export const FromThePage: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Edit Mug' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Edit product' }));
    const stock = await dialog.findByRole('textbox', { name: /Stock/ });
    await expect(stock).toHaveValue('40');
    await userEvent.clear(stock);
    await userEvent.click(dialog.getByRole('button', { name: 'Continue' }));
    await expect(await dialog.findByText('Stock is required.')).toBeVisible();
    /* Each step puts focus where it goes on: the field in error, the change, the form again. */
    await waitFor(() => expect(stock).toHaveFocus());
    /* Pressed again with nothing filled in, it lands there again. */
    await userEvent.click(dialog.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(stock).toHaveFocus());
    await userEvent.keyboard('35');
    await userEvent.click(dialog.getByRole('button', { name: 'Continue' }));
    await expect(await screen.findByText('40 → 35')).toBeVisible();
    await waitFor(() => expect(screen.getByRole('group', { name: 'What will change' })).toHaveFocus());
    /* Nothing is said to have happened before it has. */
    await expect(screen.getByRole('dialog', { name: 'Edit product: Mug' })).not.toHaveTextContent('Mug updated');
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: /Name/ })).toHaveFocus());
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(canvas.getByLabelText('Log')).toHaveTextContent('Mug updated'));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Edit Mug' })).toHaveFocus());
  },
};

/** The chat's way: the change is shown, Allow once makes it, and Undo takes it back. */
export const FromTheChat: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Open the chat' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Raise the mug to $18' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Allow once' }, { timeout: 5000 }));
    await waitFor(() => expect(canvas.getByLabelText('Log')).toHaveTextContent('Mug updated'), { timeout: 5000 });
    await waitFor(() => expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 18.00'));
    /* The press took its button away, so its card holds the focus. */
    await waitFor(() => expect(document.activeElement).toHaveClass('ds-action-card--confirmed'));
    const chat = within(canvasElement.querySelector<HTMLElement>('.ds-chat-widget')!);
    await userEvent.click(await chat.findByRole('button', { name: 'Undo' }, { timeout: 5000 }));
    await waitFor(() => expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 15.00'), { timeout: 5000 });
    await waitFor(() => expect(document.activeElement).toHaveClass('ds-action-card--undone'));
  },
};

/** Don't allow leaves things as they are, and the card it was pressed on keeps the focus. */
export const RefusedInTheChat: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Open the chat' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Raise the mug to $18' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Don’t allow' }, { timeout: 5000 }));
    await waitFor(() => expect(document.activeElement).toHaveClass('ds-action-card--dismissed'), { timeout: 5000 });
    await expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 15.00');
  },
};

/** Always allow, beside Allow once: makes the change it is on, once, and the next one is made as it is asked for. */
export const AlwaysAllowed: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Open the chat' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Raise the mug to $18' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Always allow' }, { timeout: 5000 }));
    await waitFor(() => expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 18.00'), { timeout: 5000 });
    await waitFor(() => expect(document.activeElement).toHaveClass('ds-action-card--confirmed'));
    const chat = within(canvasElement.querySelector<HTMLElement>('.ds-chat-widget')!);
    await userEvent.click(await chat.findByRole('button', { name: 'Undo' }, { timeout: 5000 }));
    await waitFor(() => expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 15.00'), { timeout: 5000 });
    const box = chat.getByRole('textbox');
    /* The next message waits for the reply to the Undo to finish. */
    await chat.findByText(/no longer stands/, {}, { timeout: 5000 });
    await waitFor(() => expect(chat.queryByRole('button', { name: /stop/i })).toBeNull(), { timeout: 5000 });
    await userEvent.type(box, 'Raise the mug to $18{Enter}');
    await waitFor(() => expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 18.00'), { timeout: 5000 });
    await expect(await chat.findByText('Done')).toBeVisible();
    await expect(chat.queryByRole('button', { name: 'Allow once' })).toBeNull();
  },
};

/** A press is never lost: the reply ends while the change is being made, and its record still opens the next one. */
export const PressedAsTheReplyEnds: Story = {
  args: { slowPress: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Open the chat' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Raise the mug to $18' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Allow once' }, { timeout: 5000 }));
    await expect(await canvas.findByText(/^Yes, allow it/, {}, { timeout: 5000 })).toBeVisible();
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Undo' })).toBeVisible(), { timeout: 5000 });
  },
};

/** Asked for something blocked, the chat says so and leads to the Permissions page: nothing there lets it through. */
export const BlockedInTheChat: Story = {
  args: { blocked: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Open the chat' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Raise the mug to $18' }));
    await expect(await canvas.findByRole('link', { name: 'Open Permissions' }, { timeout: 5000 })).toHaveAttribute('href', '/permissions');
    for (const name of ['Confirm', 'Allow once', 'Always allow']) await expect(canvas.queryByRole('button', { name })).toBeNull();
    await expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 15.00');
  },
};

function InStock() {
  const { records } = useAppRecords<Product>('products');
  return (
    <ul aria-label="In stock">
      {records?.filter(({ values }) => values.stock > 0).map(({ id, values }) => (
        <li key={id}>
          {values.name} <AppActionButton action="edit-product" records={[id]} label={`Edit ${values.name}`} size="compact" />
        </li>
      ))}
    </ul>
  );
}

/** The change takes its own row away: focus goes to the nearest control still there, never to the body. */
export const TheRowGoes: Story = {
  render: function Render() {
    const [connection] = useState(() => connectApp({ server: createAppServer({ app: shop, data: createMemoryData(shop), store: createMemoryStore(), person: () => ADA }), person: ADA }));
    return (
      <AppProvider connection={connection}>
        <InStock />
        <AppLive />
      </AppProvider>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Edit Mug' }));
    const stock = await screen.findByRole('textbox', { name: /Stock/ });
    await userEvent.clear(stock);
    await userEvent.type(stock, '0');
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Edit Mug' })).toBeNull());
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Edit Tote' })).toHaveFocus());
  },
};

function AgentAsks() {
  const [{ connection, server }] = useState(() => {
    const server = createAppServer({ app: shop, data: createMemoryData(shop), store: createMemoryStore(), person: () => ADA });
    return { server, connection: connectApp({ server, person: ADA }) };
  });
  /* An agent that asks, and is gone before the person looks. */
  const ask = async (price: string) => {
    const agent = await server.connect(ADA, 'Claude');
    const change = await server.preview(ADA, { action: 'edit-product', ids: ['p-1'], params: { price }, source: 'agent', agent: { id: agent.id, name: 'Claude' } });
    if ('nothing' in change) return;
    await server.ask(ADA, change.id);
    await connection.refresh();
  };
  const move = async () => {
    const change = await server.preview(ADA, { action: 'edit-product', ids: ['p-1'], params: { price: '16.00' }, source: 'page' });
    if (!('nothing' in change)) await server.confirm(ADA, change.id);
  };
  return (
    <AppProvider connection={connection}>
      <Stack direction="row" gap="200">
        <Button label="An agent asks" onClick={() => void ask('18.00')} />
        <Button label="An agent asks, then the price moves" onClick={() => void ask('20.00').then(move)} />
      </Stack>
      <Listed />
      <AppLive />
    </AppProvider>
  );
}
function Listed() {
  const { records } = useAppRecords<Product>('products');
  const { state } = useApp();
  return (
    <>
      <p aria-label="Products">{records?.map(({ values }) => `${values.name}: ${values.price}`).join('; ')}</p>
      <p aria-label="Log">{state?.log.map((entry) => `${entry.client ?? 'page'}: ${entry.title}`).join('; ')}</p>
    </>
  );
}

/** An agent's request, answered after the agent stopped waiting: the yes makes the change, and one that comes too late says why. */
export const AnAgentAsks: Story = {
  render: () => <AgentAsks />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 15.00'));
    await userEvent.click(canvas.getByRole('button', { name: 'An agent asks' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Allow once' }));
    await waitFor(() => expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 18.00'));
    await expect(canvas.getByLabelText('Log')).toHaveTextContent('Claude: Mug updated');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await userEvent.click(canvas.getByRole('button', { name: 'An agent asks, then the price moves' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Allow once' }));
    await waitFor(() => expect(screen.getByText(/changed since it was shown/)).toBeVisible());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 16.00');
  },
};

function Log() {
  const [connection] = useState(() => connectApp({ server: createAppServer({ app: shop, data: createMemoryData(shop), store: createMemoryStore(), person: () => ADA }), person: ADA }));
  const price = async (to: string) => {
    const shown = await connection.preview('edit-product', ['mug'], { price: to });
    if (!('nothing' in shown)) await connection.confirm(shown.id);
  };
  return (
    <AppProvider connection={connection}>
      <Stack gap="400">
        <Button label="Change the price twice" onClick={() => void price('17.00').then(() => price('19.00'))} />
        <AppActivityPanel />
      </Stack>
    </AppProvider>
  );
}

/** Activity (the block's own part): a line's panel holds Undo, keeps focus once it is taken back, and says why when a later change stands in the way. */
export const UndoFromActivity: Story = {
  render: () => <Log />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Change the price twice' }));
    const lines = () => canvas.getAllByRole('button', { name: /(?<!Undid: )Mug updated/ });
    await waitFor(() => expect(lines()).toHaveLength(2));

    /* The earlier one: the price has moved since. */
    await userEvent.click(lines()[1]);
    const undo = await screen.findByRole('button', { name: 'Undo' });
    await userEvent.click(undo);
    await waitFor(() => expect(screen.getByText(/changed since/)).toBeVisible());
    await expect(undo).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull());

    await userEvent.click(lines()[0]);
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull());
    await waitFor(() => expect(document.activeElement?.closest('.ds-drawer, .ds-dialog')).not.toBeNull());
    await expect(canvas.getAllByRole('button', { name: /Undid: Mug updated/ })).toHaveLength(1);
  },
};

const scaffoldedProposal = (id: string) => ACTION_RENDERERS.proposal({ id, action: 'complete', ids: ['item-1'], skipped: {} });

/* What reached the model, each message with the confirmation it carried. The first reply is held until the test lets it end. */
const sent: string[] = [];
let endReply = () => {};
const heldReply: ChatTransport = async function* (messages) {
  const marked = confirmation.take();
  sent.push(`${messages[messages.length - 1].content}${marked ? ` [${marked.action}]` : ''}`);
  if (sent.length === 1) await new Promise<void>((resolve) => (endReply = resolve));
  yield { type: 'done' };
};

/**
 * The card `init chat --actions` writes, as a project gets it: its Allow once and
 * Don’t allow leave focus on the card, and a press made while a reply is still
 * arriving is taken at once and said when that reply ends, with its own
 * confirmation and nobody else's.
 */
export const TheScaffoldedCardKeepsFocus: Story = {
  render: () => (
    <ChatProvider transport={heldReply} followups={false} feedback={false}>
      <CardPresses>
        <div data-testid="confirm">{scaffoldedProposal('story-confirm')}</div>
        <div data-testid="dismiss">{scaffoldedProposal('story-dismiss')}</div>
      </CardPresses>
    </ChatProvider>
  ),
  play: async ({ canvasElement }) => {
    sent.length = 0;
    const canvas = within(canvasElement);
    for (const [card, name, status] of [
      ['dismiss', 'Don’t allow', 'dismissed'],
      ['confirm', 'Allow once', 'confirmed'],
    ]) {
      within(canvas.getByTestId(card)).getByRole('button', { name }).focus();
      await userEvent.keyboard('{Enter}');
      const settled = canvas.getByTestId(card).querySelector(`.ds-action-card--${status}`);
      await expect(settled).not.toBeNull();
      await waitFor(() => expect(settled).toHaveFocus());
    }
    await waitFor(() => expect(sent).toHaveLength(1));
    await expect(sent[0]).not.toContain('[');
    endReply();
    await waitFor(() => expect(sent).toHaveLength(2));
    await expect(sent[1]).toContain('[complete]');
  },
};

function ProductsTable() {
  const { records } = useAppRecords<Product>('products');
  /* One hook for the table: each row runs it with its own record. */
  const edit = useAppAction('edit-product', { label: 'Edit product' });
  return (
    <>
      <DataTable
        caption="Products"
        columns={[
          { key: 'name', header: 'Product' },
          { key: 'price', header: 'Price' },
        ]}
        rows={(records ?? []).map(({ id, values }) => ({ id, values: { name: values.name, price: values.price } }))}
        rowActions={(row) => [{ id: 'edit', label: 'Edit', icon: 'edit', inline: true, onSelect: () => edit.run({ records: [row.id] }) }]}
        rowActionsVisibility="always"
      />
      {edit.dialog}
    </>
  );
}

/** An action opened from a table row, with no button of its own: `useAppAction` gives the row the action's own form, preview and change. */
export const FromARowMenu: Story = {
  render: function Render() {
    const [connection] = useState(() => connectApp({ server: createAppServer({ app: shop, data: createMemoryData(shop), store: createMemoryStore(), person: () => ADA }), person: ADA }));
    return (
      <AppProvider connection={connection}>
        <ProductsTable />
        <AppLive />
      </AppProvider>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Edit, Poster' }));
    const price = await screen.findByRole('textbox', { name: /Price/ });
    await userEvent.clear(price);
    await userEvent.type(price, '31.00');
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(canvas.getByRole('table')).toHaveTextContent('31.00'));
    /* The same hook, another row: the form is that row's own. */
    await userEvent.click(canvas.getByRole('button', { name: 'Edit, Mug' }));
    await expect(await screen.findByRole('textbox', { name: /Price/ })).toHaveValue('15.00');
  },
};
