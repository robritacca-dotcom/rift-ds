import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { AppActionButton, AppLive, AppProvider, connectApp, createAppScript, scriptOf, useApp, useAppRecords, type AppConnection } from '../app/client';
import { createAppServer, createMemoryData, createMemoryStore } from '../app/server';
import type { ChatTransport } from '../chat/types';
import { ChatProvider, ChatWidget, useChatWidget } from '../chat';
import '../chat/ChatWidget.css';
import { Button } from '../components/Button/Button';
import { Stack } from '../components/Stack/Stack';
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
 * still arriving when Allow once is pressed, and ends while the answer is being
 * kept.
 */
function endDuringTheAnswer(made: AppConnection): { connection: AppConnection; transport: ChatTransport } {
  let pressed = () => {};
  const press = new Promise<void>((resolve) => {
    pressed = resolve;
  });
  const script = createAppScript(made, scriptOf(shop));
  return {
    connection: {
      ...made,
      answer: async (...args) => {
        pressed();
        await new Promise((resolve) => setTimeout(resolve, 400));
        return made.answer(...args);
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

function Demo({ slowAnswer = false }: { slowAnswer?: boolean }) {
  const [{ connection, transport }] = useState(() => {
    const server = createAppServer({ app: shop, data: createMemoryData(shop), store: createMemoryStore(), person: () => ADA });
    const made = connectApp({ server, person: ADA });
    return slowAnswer ? endDuringTheAnswer(made) : { connection: made, transport: createAppScript(made, scriptOf(shop)) };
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
    await userEvent.type(stock, '35');
    await userEvent.click(dialog.getByRole('button', { name: 'Continue' }));
    await expect(await screen.findByText('40 → 35')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(canvas.getByLabelText('Log')).toHaveTextContent('Mug updated'));
  },
};

/** The chat's way: the function is asked for, then the change is shown, then it is made, and Undo takes it back. */
export const FromTheChat: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Open the chat' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Raise the mug to $18' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Allow once' }, { timeout: 5000 }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Confirm' }, { timeout: 5000 }));
    await waitFor(() => expect(canvas.getByLabelText('Log')).toHaveTextContent('Mug updated'), { timeout: 5000 });
    await waitFor(() => expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 18.00'));
    const chat = within(canvasElement.querySelector<HTMLElement>('.ds-chat-widget')!);
    await userEvent.click(await chat.findByRole('button', { name: 'Undo' }, { timeout: 5000 }));
    await waitFor(() => expect(canvas.getByLabelText('Products')).toHaveTextContent('Mug: 15.00'), { timeout: 5000 });
  },
};

/** A press is never lost: the reply ends while the answer is being kept, and the change is still shown next. */
export const PressedAsTheReplyEnds: Story = {
  args: { slowAnswer: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Open the chat' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Raise the mug to $18' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Allow once' }, { timeout: 5000 }));
    await expect(await canvas.findByRole('button', { name: 'Confirm' }, { timeout: 5000 })).toBeVisible();
  },
};
