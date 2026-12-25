/**
 * A tool that needs answers ends the reply on its own questions, word for word:
 * a model asked to repeat eight of them left three out (2026-12-24).
 */
import type Anthropic from '@anthropic-ai/sdk';
import { expect, it } from 'vitest';
import { createChatHandler } from './server';

it("ends the reply on a tool's questions, without asking the model again", async () => {
  let passes = 0;
  const pass = { stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'tool_use', id: 'a', name: 'add', input: {} }] };
  const stream = () => {
    passes += 1;
    return { async *[Symbol.asyncIterator]() {}, finalMessage: async () => pass };
  };
  const questions = [
    { prompt: 'Name?', options: [], other: true },
    { prompt: 'Terms?', optional: true, defaultValue: 'Net 30', options: [{ label: 'Net 15' }, { label: 'Net 30' }] },
  ];
  const handler = createChatHandler({
    client: { messages: { stream } } as unknown as Anthropic,
    enabled: true,
    askUser: true,
    system: 'test',
    models: [{ value: 'm', id: 'model-id', label: 'M', description: 'A model', adaptiveThinking: false }],
    tools: [{ definition: { name: 'add', description: 'Adds', input_schema: { type: 'object' } }, execute: () => ({ text: 'Asking', questions: { questions, intro: 'A few details first.' } }) }],
  });
  const response = await handler(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: 'Add one' }] }) }));
  const events = (await response.text()).trim().split('\n').map((line) => JSON.parse(line));
  expect(passes).toBe(1);
  expect(events.find((event) => event.type === 'delta')?.text).toBe('A few details first.');
  expect(events.find((event) => event.type === 'question')?.set.questions).toMatchObject([
    { prompt: 'Name?', options: [], other: true },
    { prompt: 'Terms?', optional: true, defaultValue: 'net-30' },
  ]);
});

it('asks the questions a model wrote out as text, and never shows the call', async () => {
  const call = 'ask_user({"questions":[{"prompt":"Which orders?","options":[{"label":"All paid"},{"label":"October"}]}]})';
  const text = `Which task should I refund?\n\n${call}`;
  const stream = () => ({
    async *[Symbol.asyncIterator]() {
      for (let at = 0; at < text.length; at += 5) yield { type: 'content_block_delta', delta: { type: 'text_delta', text: text.slice(at, at + 5) } };
    },
    finalMessage: async () => ({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text }] }),
  });
  const handler = createChatHandler({
    client: { messages: { stream } } as unknown as Anthropic,
    enabled: true,
    askUser: true,
    system: 'test',
    models: [{ value: 'm', id: 'model-id', label: 'M', description: 'A model', adaptiveThinking: false }],
  });
  const response = await handler(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: 'Refund it' }] }) }));
  const events = (await response.text()).trim().split('\n').map((line) => JSON.parse(line));
  const said = events.filter((event) => event.type === 'delta').map((event) => event.text).join('');
  expect(said.trim()).toBe('Which task should I refund?');
  expect(events.find((event) => event.type === 'question')?.set.questions).toMatchObject([{ prompt: 'Which orders?' }]);
});

it('asks the model again when the questions it wrote out are not ones the app takes', async () => {
  const written = 'ask_user({"questions":[{"prompt":"Where?","options":[{"label":"Shut"},{"label":"Open"}]}]})';
  const replies = [written, 'Where should it go?'];
  let passes = 0;
  const stream = () => {
    const text = replies[passes++];
    return {
      async *[Symbol.asyncIterator]() {
        yield { type: 'content_block_delta', delta: { type: 'text_delta', text } };
      },
      finalMessage: async () => ({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text }] }),
    };
  };
  const handler = createChatHandler({
    client: { messages: { stream } } as unknown as Anthropic,
    enabled: true,
    askUser: { check: () => 'Shut is not an answer.' },
    system: 'test',
    models: [{ value: 'm', id: 'model-id', label: 'M', description: 'A model', adaptiveThinking: false }],
  });
  const response = await handler(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: 'Move it' }] }) }));
  const events = (await response.text()).trim().split('\n').map((line) => JSON.parse(line));
  expect(passes).toBe(2);
  expect(events.filter((event) => event.type === 'delta').map((event) => event.text).join('')).toBe('Where should it go?');
  expect(events.some((event) => event.type === 'question')).toBe(false);
});

/* As two arrived on 2026-12-25, cut across the deltas. */
it.each([
  ['its markup', ['Adding it now.', '\n\nfind_', 'records\n<para', 'meter name="table">customers</parameter>\n</invoke>']],
  ['an event', ['Adding it now.', '\n\neve', 'nt: find_rec', 'ords\n\n']],
])('never shows a tool call the model wrote out as text (%s), and has it made properly', async (_shape, written) => {
  const passes = [written, ['It is added.']];
  const heard: Anthropic.Messages.MessageParam[][] = [];
  const stream = ({ messages }: { messages: Anthropic.Messages.MessageParam[] }) => {
    heard.push([...messages]);
    const parts = passes[heard.length - 1];
    return {
      async *[Symbol.asyncIterator]() {
        for (const text of parts) yield { type: 'content_block_delta', delta: { type: 'text_delta', text } };
      },
      finalMessage: async () => ({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: parts.join('') }] }),
    };
  };
  const handler = createChatHandler({
    client: { messages: { stream } } as unknown as Anthropic,
    enabled: true,
    system: 'test',
    models: [{ value: 'm', id: 'model-id', label: 'M', description: 'A model', adaptiveThinking: false }],
    tools: [{ definition: { name: 'find_records', description: 'Finds', input_schema: { type: 'object' } }, execute: () => 'none' }],
    latestMessageNote: (path) => `Sent from ${path}`,
  });
  const messages = [{ role: 'user', content: 'Hi' }, { role: 'assistant', content: 'Hello' }, { role: 'user', content: 'Add it' }];
  const response = await handler(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages, path: '/orders' }) }));
  const events = (await response.text()).trim().split('\n').map((line) => JSON.parse(line));
  const said = events.filter((event) => event.type === 'delta').map((event) => event.text).join('');
  expect(said).toMatch(/^Adding it now\.\s+It is added\.$/);
  expect(heard[1].at(-1)?.content).toMatch(/written out as text/);
  /* The note sits on the newest message alone. */
  expect(heard[0][0].content).toBe('Hi');
  expect(heard[0][2].content).toEqual([{ type: 'text', text: 'Sent from /orders' }, { type: 'text', text: 'Add it' }]);
});
