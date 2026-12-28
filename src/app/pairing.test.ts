/**
 * Joining an app by a code: a code names one person's records, an agent that
 * joins is an agent of the app like any other, and nothing is read or written
 * but through the app's own agent tools.
 */
import { describe, expect, it } from 'vitest';
import { defineApp, defineEntity, defineFeature } from './index';
import { createAppPairing, createAppServer, createMemoryStore, createOverlayData } from './server';

type Note = { title: string; done: boolean };
const notes = defineEntity<Note>('notes', { one: 'note', many: 'notes', name: (row) => row.title });
const finish = notes.action({ id: 'finish', label: 'Finish', description: 'Marks notes done.', done: 'finished', icon: 'check', impact: 'low', skip: (row) => (row.done ? 'already done' : null), apply: () => ({ done: true }) });
const app = defineApp({ name: 'Notes', features: [defineFeature({ id: 'notes', label: 'Notes', records: [notes], actions: [finish] })] });

const open = () => {
  const store = createMemoryStore();
  const server = createAppServer({ app, data: createOverlayData(app, store, { seed: { notes: [{ id: 'n1', values: { title: 'Call the bank', done: false } }] } }), store, person: () => null });
  const personOf = (holder: string) => ({ id: `user-${holder}`, name: 'Ada' });
  return { server, personOf, pairing: createAppPairing({ server, store, personOf, prefix: 'NOTE' }) };
};

describe('createAppPairing', () => {
  it('gives a holder one code, and knows its own codes by their shape', async () => {
    const { pairing } = open();
    const code = await pairing.codeFor('a');
    expect(code).toMatch(/^NOTE-[A-Z2-9]{6}$/);
    expect(await pairing.codeFor('a')).toBe(code);
    expect(await pairing.codeFor('b')).not.toBe(code);
    expect([pairing.isCode(code), pairing.isCode(code.toLowerCase()), pairing.isCode('APP-AAAAAA'), pairing.isCode(42)]).toEqual([true, true, false, false]);
  });

  it('connects an agent once under the name it gives, and acts as that agent for that person', async () => {
    const { server, personOf, pairing } = open();
    const code = await pairing.codeFor('a');
    const first = await pairing.join(code, 'Claude');
    expect(first.person).toEqual(personOf('a'));
    /* Joined again, it is the same agent, not a second one. */
    expect((await pairing.join(code, 'Claude')).agent).toEqual(first.agent);
    expect((await server.state(personOf('a'))).agents.map((agent) => agent.name)).toEqual(['Claude']);

    const plan = await pairing.call(code, 'Claude', 'preview_change', { action: 'finish', records: ['Call the bank'] });
    expect((await pairing.call(code, 'Claude', 'apply_change', { change_id: plan.change_id })).applied).toBe(true);
    expect((await server.log(personOf('a')))[0]).toMatchObject({ action: 'finish', source: 'agent', client: 'Claude' });
    /* Another holder's records are not touched, and are not this code's to read. */
    expect((await server.read(personOf('b'), 'notes'))[0].values.done).toBe(false);
  });

  it('refuses a code that opens nothing, a tool there is none of, and passes on a tool’s own refusal', async () => {
    const { pairing } = open();
    await expect(pairing.join('NOTE-ZZZZZZ', 'Claude')).rejects.toThrow('opens nothing');
    const code = await pairing.codeFor('a');
    await expect(pairing.call(code, 'Claude', 'drop_table', {})).rejects.toThrow('There is no tool');
    await expect(pairing.call(code, 'Claude', 'preview_change', { action: 'nothing' })).rejects.toThrow('There is no action');
  });

  it('connects an agent again, once, when its connection has run out', async () => {
    const { server, personOf, pairing } = open();
    const code = await pairing.codeFor('a');
    const { agent } = await pairing.join(code, 'Claude');
    await server.disconnect(personOf('a'), agent.id);
    expect((await pairing.call(code, 'Claude', 'find_records', { kind: 'notes' })).count).toBe(1);
  });

  it('takes a prefix of two to six capital letters, so one connector can tell whose a code is', () => {
    const { server, personOf } = open();
    expect(() => createAppPairing({ server, store: createMemoryStore(), personOf, prefix: 'notes!' })).toThrow('two to six capital letters');
  });
});
