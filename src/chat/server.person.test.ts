/**
 * A tool of the host's own, passed beside an app, is told who the request is
 * for: the person the app's server named. It reads that person's records by
 * it, so a host tool never needs a side channel to know whose data to read.
 */
import type Anthropic from '@anthropic-ai/sdk';
import { expect, it } from 'vitest';
import { defineApp, defineEntity, defineFeature } from '../app';
import { createAppServer, createMemoryStore, createOverlayData } from '../app/server';
import { createChatHandler, type ChatToolContext } from './server';

const usage = { input_tokens: 1, output_tokens: 1 };
const notes = defineEntity<{ title: string }>('notes', { one: 'note', many: 'notes', sample: [{ id: 'n', values: { title: 'A' } }] });
const app = defineApp({ name: 'Notes', features: [defineFeature({ id: 'notes', label: 'Notes', records: [notes] })] });

it('hands a host tool the person the app named, and null to a chat with no app', async () => {
  const seen: ChatToolContext[] = [];
  const passes = [
    { stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 't1', name: 'whose', input: {} }] },
    { stop_reason: 'end_turn', usage, content: [{ type: 'text', text: 'Done.' }] },
  ];
  const handlerFor = (withApp: boolean) => {
    let pass = 0;
    const stream = () => ({ async *[Symbol.asyncIterator]() {}, finalMessage: async () => passes[pass++] });
    const store = createMemoryStore();
    return createChatHandler({
      client: { messages: { stream } } as unknown as Anthropic,
      enabled: true,
      system: 'test',
      models: [{ value: 'm', id: 'model-id', label: 'M', description: 'A model', adaptiveThinking: false }],
      ...(withApp ? { app: createAppServer({ app, data: createOverlayData(app, store), store, person: () => ({ id: 'ada', name: 'Ada' }) }) } : {}),
      tools: [
        {
          definition: { name: 'whose', description: 'Says who is asking.', input_schema: { type: 'object', properties: {} } },
          execute: (_input, context) => {
            seen.push(context);
            return 'ok';
          },
        },
      ],
    });
  };
  const ask = (handler: ReturnType<typeof createChatHandler>) => handler(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: 'Who am I?' }] }) })).then((response) => response.text());
  await ask(handlerFor(true));
  await ask(handlerFor(false));
  expect(seen.map((context) => context.person ?? null)).toEqual([{ id: 'ada', name: 'Ada' }, null]);
});
