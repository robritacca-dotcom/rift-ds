/**
 * The focus from the page to the model, with nothing wired by the host: the
 * default transport carries it, the handler checks it, the model is told to
 * look there first, and an earlier message keeps what it was about.
 */
import type Anthropic from '@anthropic-ai/sdk';
import { afterEach, expect, it, vi } from 'vitest';
import type { SentReaderFocusState } from './readerFocusContext';
import { createChatHandler, type ChatTool, type ChatToolContext } from './server';
import { createFetchTransport } from './transport';
import type { ChatTransportMessage } from './types';

afterEach(() => vi.unstubAllGlobals());

const ticked: SentReaderFocusState = { focus: { kind: 'rows', table: 'walks', label: 'Walks', ids: ['w-1', 'w-2'], count: 2, all: false } };
const highlighted: SentReaderFocusState = { focus: { kind: 'text', selection: { text: 'Ridge', kind: 'cell', column: 'Route' }, table: 'walks', row: 'w-9', rowName: 'Sunday walk' } };

function chat() {
  const asked: { system: string; messages: string }[] = [];
  const contexts: ChatToolContext[] = [];
  const usage = { input_tokens: 1, output_tokens: 1 };
  const stream = ({ system, messages }: Anthropic.Messages.MessageStreamParams) => {
    asked.push({ system: JSON.stringify(system), messages: JSON.stringify(messages) });
    const first = asked.length % 2 === 1;
    return {
      async *[Symbol.asyncIterator]() {},
      finalMessage: async () => (first ? { stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: 'one', name: 'look', input: {} }] } : { stop_reason: 'end_turn', usage, content: [{ type: 'text', text: 'Done' }] }),
    };
  };
  const look: ChatTool = { definition: { name: 'look', description: 'Looks', input_schema: { type: 'object' } }, execute: (_input, context) => { contexts.push(context); return 'found'; } };
  const handler = createChatHandler({ client: { messages: { stream } } as unknown as Anthropic, enabled: true, system: 'test', tools: [look], models: [{ value: 'm', id: 'model-id', label: 'M', description: 'A model', adaptiveThinking: false }] });
  vi.stubGlobal('fetch', (_url: string, init: RequestInit) => handler(new Request('http://localhost/api/chat', { method: 'POST', body: init.body })));
  return { asked, contexts };
}
const drain = async (transport: ReturnType<typeof createFetchTransport>, messages: ChatTransportMessage[]) => {
  for await (const _event of transport(messages, new AbortController().signal)) void _event;
};

it('carries the focus from the page to the model and its tools, and keeps an earlier one with its message', async () => {
  const { asked, contexts } = chat();
  let focus = ticked;
  const transport = createFetchTransport('/api/chat', { getContext: () => '/walks', getFocus: () => focus });
  const history: ChatTransportMessage[] = [{ role: 'user', content: 'Compare these', keepContext: true }];
  await drain(transport, history);
  expect(asked[0].system).toContain('where to start, not a limit');
  expect(asked[0].system).toContain('w-2');
  expect(asked[0].system).toContain('/walks');
  expect(contexts[0].focus).toEqual(ticked);

  history.push({ role: 'assistant', content: 'Compared.' }, { role: 'user', content: 'And this?', keepContext: true });
  focus = highlighted;
  await drain(transport, history);
  expect(asked[2].system).toContain('Ridge');
  expect(asked[2].system).toContain('w-9');
  expect(asked[2].system).not.toContain('w-2');
  expect(asked[2].messages).toMatch(/sent while pointing at 2 rows.*w-2.*Compare these/);
  expect(asked[2].messages).not.toContain('Ridge');
});

it('says nothing of a focus when there is none, or when what arrived is not one', async () => {
  const { asked, contexts } = chat();
  await drain(createFetchTransport('/api/chat', { getContext: () => '/walks', getFocus: () => ({ focus: { kind: 'planet' } }) as unknown as SentReaderFocusState }), [{ role: 'user', content: 'Hi' }]);
  expect(asked[0].system).not.toContain('pointing');
  expect(contexts[0].focus).toBeNull();
});
