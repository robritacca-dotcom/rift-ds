/**
 * The fetch transport's half of the context selector (2026-12-05): a message
 * sent with the selector on keeps the context it was sent with, for every
 * later request, and one sent with it off goes plain. Moving the highlight
 * between two "explain"s made the chat apologise for misreading the first,
 * because the history carried the words alone.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserTimeZone, wantTimeZone } from '../behaviors/timeZone';
import { createFetchTransport } from './transport';
import type { ChatTransportMessage } from './types';

const bodies: { messages: Record<string, unknown>[]; path?: string }[] = [];

function stubFetch() {
  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)));
    return new Response('', { status: 200 });
  });
}

async function drain(transport: ReturnType<typeof createFetchTransport>, messages: ChatTransportMessage[]) {
  for await (const _event of transport(messages, new AbortController().signal)) void _event;
}

afterEach(() => {
  bodies.length = 0;
  vi.unstubAllGlobals();
});

describe('what each message was sent with', () => {
  it('records the context once and sends it with the message on later requests', async () => {
    stubFetch();
    let context = 'first';
    const transport = createFetchTransport('/api/chat', { getContext: () => context });
    const history: ChatTransportMessage[] = [{ role: 'user', content: 'Explain', keepContext: true }];
    await drain(transport, history);
    history.push({ role: 'assistant', content: 'An answer.' }, { role: 'user', content: 'explain', keepContext: true });
    context = 'second';
    await drain(transport, history);
    expect(bodies[1].messages).toEqual([
      { role: 'user', content: 'Explain', context: 'first' },
      { role: 'assistant', content: 'An answer.' },
      { role: 'user', content: 'explain', context: 'second' },
    ]);
    expect(bodies[1].path).toBe('second');
  });

  it('sends a message plain when the selector was off', async () => {
    stubFetch();
    const transport = createFetchTransport('/api/chat', { getContext: () => 'page' });
    await drain(transport, [{ role: 'user', content: 'Tell me more' }]);
    expect(bodies[0].messages).toEqual([{ role: 'user', content: 'Tell me more' }]);
  });

  it('never sends the flag itself', async () => {
    stubFetch();
    const transport = createFetchTransport('/api/chat', { getContext: () => 'page' });
    await drain(transport, [{ role: 'user', content: 'Explain', keepContext: true }]);
    expect(bodies[0].messages[0]).not.toHaveProperty('keepContext');
  });
});

describe('the time zone', () => {
  it('goes with the chat of a page that has an app, to its own site alone', async () => {
    const sent: Record<string, string>[] = [];
    vi.stubGlobal('window', { location: { href: 'https://shop.test/orders', origin: 'https://shop.test' } });
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      sent.push(init.headers as Record<string, string>);
      return new Response('', { status: 200 });
    });
    const ask = (endpoint: string) => drain(createFetchTransport(endpoint, { getContext: () => null }), [{ role: 'user', content: 'Hi' }]);
    await ask('/api/chat');
    wantTimeZone();
    await ask('/api/chat');
    await ask('https://elsewhere.test/api/chat');
    expect(sent.map((headers) => headers['x-time-zone'])).toEqual([undefined, browserTimeZone(), undefined]);
  });
});
