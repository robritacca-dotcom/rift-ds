/**
 * Tools called in one round run in the order the model wrote them, save those
 * marked `runsFirst` (2026-12-21: an assistant proposed cancelling "the orders
 * the table shows" in the same breath as filtering the table, proposal first,
 * and the card covered 173 orders instead of 24).
 */
import type Anthropic from '@anthropic-ai/sdk';
import { expect, it } from 'vitest';
import { createChatHandler, type ChatTool } from './server';

it('runs a tool marked runsFirst ahead of the others in its round, and answers every call', async () => {
  const ran: string[] = [];
  const tool = (name: string, runsFirst?: boolean): ChatTool => ({
    definition: { name, description: name, input_schema: { type: 'object' } },
    execute: () => {
      ran.push(name);
      return name;
    },
    runsFirst,
  });
  const usage = { input_tokens: 1, output_tokens: 1 };
  const passes = [
    { stop_reason: 'tool_use', usage, content: ['act', 'look', 'filter'].map((name) => ({ type: 'tool_use', id: `id-${name}`, name, input: {} })) },
    { stop_reason: 'end_turn', usage, content: [{ type: 'text', text: 'Done' }] },
  ];
  const sent: Anthropic.Messages.MessageParam[][] = [];
  const stream = ({ messages }: { messages: Anthropic.Messages.MessageParam[] }) => {
    sent.push([...messages]);
    const pass = passes[sent.length - 1];
    return { async *[Symbol.asyncIterator]() {}, finalMessage: async () => pass };
  };
  const handler = createChatHandler({
    client: { messages: { stream } } as unknown as Anthropic,
    enabled: true,
    system: 'test',
    models: [{ value: 'm', id: 'model-id', label: 'M', description: 'A model', adaptiveThinking: false }],
    tools: [tool('act'), tool('look'), tool('filter', true)],
  });
  const response = await handler(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: 'Hi' }] }) }));
  await response.text();
  expect(ran).toEqual(['filter', 'act', 'look']);
  const results = sent[1].at(-1)!.content as Anthropic.Messages.ToolResultBlockParam[];
  expect(results.map((result) => result.tool_use_id).sort()).toEqual(['id-act', 'id-filter', 'id-look']);
});
