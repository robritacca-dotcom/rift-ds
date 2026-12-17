/**
 * A reply whose first model pass fails before it writes a word is tried
 * once more, quietly (2026-12-15: a kept-alive socket the API had closed
 * ended a reply in "Something went wrong" after a few idle minutes).
 */
import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { createChatHandler } from './server';

const MODEL = { value: 'm', id: 'model-id', label: 'M', description: 'A model', adaptiveThinking: false };

/* A client whose stream fails the first `failures` times it is opened, then answers "Hello". */
function flakyClient(failures: number, error: () => Error) {
  let opened = 0;
  const stream = () => {
    opened += 1;
    const fail = opened <= failures;
    return {
      async *[Symbol.asyncIterator]() {
        if (fail) throw error();
        yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Hello' } };
      },
      finalMessage: async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Hello' }], usage: { input_tokens: 1, output_tokens: 1 } }),
    };
  };
  return { client: { messages: { stream } } as unknown as Anthropic, opened: () => opened };
}

async function reply(client: Anthropic) {
  const handler = createChatHandler({ client, enabled: true, system: 'test', models: [MODEL] });
  const response = await handler(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: 'Hi' }] }) }));
  return (await response.text()).trim().split('\n').map((line) => JSON.parse(line) as { type: string; text?: string });
}

const dropped = () => new Anthropic.APIConnectionError({ message: 'Connection error.' });

describe('a pass that fails before any text', () => {
  it('is tried once more, and the reply arrives', async () => {
    const { client, opened } = flakyClient(1, dropped);
    const events = await reply(client);
    expect(opened()).toBe(2);
    expect(events.filter((event) => event.type === 'delta').map((event) => event.text).join('')).toBe('Hello');
  });

  it('fails as before when the retry fails too', async () => {
    const { client, opened } = flakyClient(2, dropped);
    const events = await reply(client);
    expect(opened()).toBe(2);
    expect(events.some((event) => event.type === 'delta')).toBe(false);
  });

  it('is not retried for an error a second try would repeat', async () => {
    const { client, opened } = flakyClient(1, () => new Error('bad request'));
    await reply(client);
    expect(opened()).toBe(1);
  });
});
