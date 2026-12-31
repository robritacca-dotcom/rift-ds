/**
 * A chat with a screen and no app: its tools reach the model, a tool's result
 * becomes the receipt and the page action, and a press on a receipt (its way back,
 * Undo), which the page did first, is told to the model, opens the reply with
 * its own receipt and runs no screen tool a second time.
 */
import type Anthropic from '@anthropic-ai/sdk';
import { expect, it } from 'vitest';
import { createChatHandler } from './server';

const usage = { input_tokens: 1, output_tokens: 1 };
const PAGES = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'docs', label: 'Docs', path: '/docs' },
];

const run = async (passes: object[], body: object) => {
  const sent: { messages: Anthropic.Messages.MessageParam[]; tools?: { name: string }[] }[] = [];
  const stream = (request: { messages: Anthropic.Messages.MessageParam[]; tools?: { name: string }[] }) => {
    sent.push({ ...request, messages: [...request.messages] });
    const pass = passes[sent.length - 1];
    return { async *[Symbol.asyncIterator]() {}, finalMessage: async () => pass };
  };
  const handler = createChatHandler({
    client: { messages: { stream } } as unknown as Anthropic,
    enabled: true,
    system: 'test',
    models: [{ value: 'm', id: 'model-id', label: 'M', description: 'A model', adaptiveThinking: false }],
    screen: { pages: PAGES },
  });
  const response = await handler(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify(body) }));
  const events = (await response.text())
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { type: string; card?: { kind: string; data: Record<string, unknown>; lead?: boolean }; action?: { id: string; name: string; input: unknown } });
  return { sent, events };
};

it('offers the screen tools, and a page opened leaves its receipt and its page action under one id', async () => {
  const { sent, events } = await run(
    [
      { stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 't1', name: 'open_page', input: { page: 'docs' } }] },
      { stop_reason: 'end_turn', usage, content: [{ type: 'text', text: 'There.' }] },
    ],
    { messages: [{ role: 'user', content: 'Take me to the docs' }], path: '/' }
  );
  expect(sent[0].tools?.map((tool) => tool.name)).toEqual(['open_page', 'use_control', 'use_controls']);
  const card = events.find((event) => event.type === 'card')!.card!;
  const action = events.find((event) => event.type === 'action')!.action!;
  expect(card.kind).toBe('app-receipt');
  expect(card.data).toMatchObject({ kind: 'page', title: 'Docs', path: '/docs', from: { title: 'Home', path: '/' } });
  expect(action).toMatchObject({ name: 'app-open-page', input: { path: '/docs' }, id: card.data.id });
});

it('tells the model a press already moved the screen, opens the reply with its receipt, and opens nothing twice', async () => {
  const id = '11111111-2222-4333-8444-555555555555';
  const { sent, events } = await run(
    [
      { stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 't1', name: 'open_page', input: { page: 'home' } }] },
      { stop_reason: 'end_turn', usage, content: [{ type: 'text', text: 'You are back on Home.' }] },
    ],
    { messages: [{ role: 'user', content: 'Take me back to Home' }], path: '/', did: { id, open: '/', from: '/docs' } }
  );
  /* The reply opens with the receipt of the press, whose own way back is the page they left. */
  const lead = events.find((event) => event.type === 'card')!.card!;
  expect(lead).toMatchObject({ kind: 'app-receipt', lead: true, data: { id, kind: 'page', title: 'Home', path: '/', from: { title: 'Docs', path: '/docs' } } });
  /* The model is told, beside the message itself. */
  const latest = sent[0].messages.at(-1)!.content as { text: string }[];
  expect(latest[0].text).toMatch(/typed none of this message.*from Docs to Home.*call no tool/s);
  /* A screen tool it calls all the same does nothing: no second card, no action. */
  expect(events.filter((event) => event.type === 'card')).toHaveLength(1);
  expect(events.filter((event) => event.type === 'action')).toHaveLength(0);
  const result = (sent[1].messages.at(-1)!.content as Anthropic.Messages.ToolResultBlockParam[])[0];
  expect(String(result.content)).toContain('already did');
});

it('drops a press that is not one: another host, a control id no id is written in', async () => {
  for (const did of [{ open: '//elsewhere.example' }, { open: 'https://elsewhere.example' }, { control: 'a control', value: 'x' }, 'pressed']) {
    const { sent, events } = await run([{ stop_reason: 'end_turn', usage, content: [{ type: 'text', text: 'Hello.' }] }], { messages: [{ role: 'user', content: 'Hi' }], path: '/', did });
    expect(events.filter((event) => event.type === 'card')).toHaveLength(0);
    expect(typeof sent[0].messages.at(-1)!.content).toBe('string');
  }
});
