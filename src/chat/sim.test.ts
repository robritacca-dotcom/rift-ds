/**
 * The scripted transport (sim.ts): a picked answer reaches the server as its
 * question then the answer (serializeReply), yet still routes as the answer
 * alone, to the reply written for it or, when a scripted prompt matches the
 * answer exactly, to that prompt's reply, as `answered`'s JSDoc promises.
 */

import { describe, expect, it } from 'vitest';
import { createSimTransport, type ChatScript } from './sim';

const script = {
  nodes: [
    {
      prompt: 'Plan a trip',
      text: 'Where to?',
      question: { id: 'q', questions: [{ id: 'where', prompt: 'Where to?', options: [{ label: 'Lisbon' }, { label: 'Show the menu' }] }] },
      answered: (answer: string) => ({ text: `Off to ${answer}.` }),
    },
    { prompt: 'Show the menu', text: 'Here is the menu.' },
  ],
  fallbacks: [{ text: 'No script for that.' }],
} as unknown as ChatScript;

async function reply(messages: { role: 'user' | 'assistant'; content: string }[]) {
  const transport = createSimTransport(script, { statusMs: 0, wordMs: 0, startMs: 0 } as never);
  let text = '';
  for await (const event of transport(messages as never, new AbortController().signal)) if (event.type === 'delta') text += event.text;
  return text;
}

describe('the scripted transport', () => {
  it('routes a picked answer, sent with its question, to the reply written for it', async () => {
    expect(await reply([{ role: 'user', content: 'Plan a trip' }, { role: 'assistant', content: 'Where to?' }, { role: 'user', content: 'Where to? Lisbon' }])).toBe('Off to Lisbon.');
  });

  it('lets a scripted prompt that matches the answer itself win', async () => {
    expect(await reply([{ role: 'user', content: 'Plan a trip' }, { role: 'assistant', content: 'Where to?' }, { role: 'user', content: 'Where to? Show the menu' }])).toBe('Here is the menu.');
  });
});
