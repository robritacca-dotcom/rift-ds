/**
 * The framework's promise, held: a builder declares a feature and nothing else,
 * and the chat, MCP, permissions and the log all have it. Then the rules every
 * change keeps, whoever asks for it and however badly the request goes.
 */
import { describe, expect, it, vi } from 'vitest';
import { defineApp, defineEntity, defineFeature, planChange, writeValue } from './index';
import { paramsSchema, validateParams } from './params';
import { biggerShop, shop, type Product } from '../stories/app-fixture';
import { AppError, MAX_CONTROL_VALUE, appTools, createAppHandler, createAppMcpHandler, createAppServer, createMemoryData, createMemoryStore, sanitiseControls, type AppPreview, type AppServerOptions, type NothingToChange } from './server';
import type { AppDefinition } from './index';

const ADA = { id: 'ada', name: 'Ada' };
const BEN = { id: 'ben', name: 'Ben' };
const NOW = Date.parse('2026-12-19T12:00:00Z');

function start(app: AppDefinition = shop, more: Partial<AppServerOptions> = {}) {
  const data = createMemoryData(app);
  const store = createMemoryStore();
  const server = createAppServer({ app, data, store, person: () => ADA, now: () => NOW, ...more });
  const product = async (id: string) => (await data.read('products', ADA)).find((row) => row.id === id)?.values as Product | undefined;
  return { server, data, store, product };
}
const change = (made: AppPreview | NothingToChange) => {
  if ('nothing' in made) throw new Error(`nothing would change: ${JSON.stringify(made.skipped)}`);
  return made;
};
const edit = { action: 'edit-product', ids: ['p-1'], params: { price: '18.00' } };

describe('declaring a feature is the whole of the work', () => {
  it('gives its actions a permission, on Ask first, under its name', async () => {
    const { server } = start();
    const { permissions, features } = await server.state(ADA);
    expect(features.map((feature) => feature.label)).toEqual(['Products']);
    expect(permissions.assistant.map(({ id, category, permission }) => [id, category, permission])).toEqual([['create-product', 'Products', 'ask'], ['edit-product', 'Products', 'ask']]);
  });

  it('gives the chat and MCP its records, its actions and its page', async () => {
    const { server } = start();
    expect(server.chat.system).toContain('edit-product');
    expect(server.chat.system).toContain('Records `products`');
    const find = server.chat.tools.find((tool) => tool.name === 'find_records')!;
    const found = JSON.parse((await find.run({ kind: 'products', where: [{ field: 'stock', op: 'below', value: 20 }], sum: 'price' }, { person: ADA })).text) as { count: number; sum: { total: string } };
    expect(found).toMatchObject({ count: 2, sum: { total: '52.00' } });
    const open = server.chat.tools.find((tool) => tool.name === 'open_page')!;
    expect((await open.run({ page: 'products' }, { person: ADA })).open).toEqual({ path: '/products', title: 'Products' });
  });

  it('puts the page and the record in view into the chat with nothing sent but the path', async () => {
    const { server } = start();
    expect(await server.chat.lines(ADA, { path: '/products/p-2' })).toContain('looking at the product Poster (id p-2)');
    expect(await server.chat.lines(ADA, { path: '/products' })).toContain('on the Products page');
  });

  it('reads the records behind what the person points at from the store, by id', async () => {
    const { server } = start();
    const lines = await server.chat.lines(ADA, { path: '/products', focus: { focus: { kind: 'rows', table: 'products', label: 'Products', ids: ['p-2', 'nobody'], count: 2, all: false } } });
    expect(lines).toContain('the product Poster (id p-2)');
    expect(lines).not.toContain('nobody');
    expect(await server.chat.lines(ADA, { path: '/products', focus: { focus: { kind: 'text', selection: { text: 'Mug', kind: 'cell' }, row: 'p-1' } } })).toContain('the product Mug (id p-1)');
  });

  it('takes a second feature the same way, with no tool added', async () => {
    const [before, after] = [start().server, start(biggerShop).server];
    expect(after.chat.tools.map((tool) => tool.name)).toEqual(before.chat.tools.map((tool) => tool.name));
    expect((await after.state(ADA)).permissions.assistant.map((row) => row.category)).toEqual(['Products', 'Products', 'Orders', 'Orders']);
    expect(after.chat.system).toContain('ship-order');
  });

  it('refuses an action that cannot be undone rated below high', () => {
    const things = defineEntity('things', { one: 'thing', many: 'things' });
    const send = things.action({ id: 'send', label: 'Send', description: 'Sends it.', done: 'sent', icon: 'send', impact: 'medium', undo: { irreversible: 'It has gone.' }, apply: () => ({}) });
    expect(() => defineApp({ name: 'Bad', features: [defineFeature({ id: 'things', label: 'Things', records: [things], actions: [send] })] })).toThrow(/send/);
  });

  it('refuses a malformed app as it is defined, naming every problem', () => {
    const things = defineEntity('things', { one: 'thing', many: 'things' });
    const bad = defineFeature({ id: 'things', label: 'Things', records: [things], actions: [things.action({ id: 'Do It', label: 'Do', description: '', done: 'done', icon: 'x', uses: ['missing'], reads: ['nowhere'] })] });
    expect(() => defineApp({ name: 'Bad', features: [bad] })).toThrow(/lowercase id.*no description.*uses "missing".*reads "nowhere"/);
  });

  it('refuses an action that changes another feature\'s records without naming them, and warns of one that only reads them, before anyone tries it', () => {
    const stock = defineEntity<{ left: number }>('stock', { one: 'item', many: 'items', sample: [{ id: 'mug', values: { left: 4 } }] });
    const orders = defineEntity<{ item: string; amount: string }>('orders', { one: 'order', many: 'orders', sample: [{ id: 'o-1', values: { item: 'mug', amount: '5.00' } }] });
    const app = (reads?: string[], set = true) => {
      const ship = orders.action({ id: 'ship', label: 'Ship', description: 'Ships it.', done: 'shipped', icon: 'x', params: { on: { kind: 'date', label: 'On', description: 'When.' } }, ...(reads ? { reads } : {}), also: ({ records, all }) => (set ? records.map(({ values }) => ({ entity: 'stock', id: values.item, set: { left: 3 } })) : all('stock').map(({ id }) => ({ entity: 'orders', id: 'o-1', set: { item: id } }))) });
      return defineApp({ name: 'Shop', features: [defineFeature({ id: 'stock', label: 'Stock', records: [stock] }), defineFeature({ id: 'orders', label: 'Orders', records: [orders], actions: [ship] })] });
    };
    expect(() => app()).toThrow(/"ship".*Name "stock" in its `reads`/);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => app(undefined, false)).not.toThrow();
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/"ship" reads "stock".*Name "stock" in its `reads`/));
    warn.mockRestore();
    expect(() => app(['stock'])).not.toThrow();
  });

  it('tells a search with a condition there is none of which there are, rather than that nothing matches', async () => {
    const find = start().server.chat.tools.find((tool) => tool.name === 'find_records')!;
    const said = await find.run({ kind: 'products', where: [{ field: 'stock', op: 'less_than', value: 20 }] }, { person: ADA });
    expect(said.error).toBe(true);
    expect(said.text).toMatch(/no condition called less_than.*below, at_least/);
  });
});

describe('a change', () => {
  it('says what moves, writes nothing until confirmed, then lands in the log with its undo', async () => {
    const { server, product } = start();
    const made = change(await server.preview(ADA, { ...edit, source: 'page' }));
    expect(made).toMatchObject({ title: 'Edit product: Mug', done: 'Mug updated', facts: [{ label: 'Price', value: '$15.00 → $18.00' }], status: 'open' });
    expect((await product('p-1'))?.price).toBe('15.00');

    const done = await server.confirm(ADA, made.id);
    expect(done.status).toBe('confirmed');
    expect(await product('p-1')).toEqual({ name: 'Mug', price: '18.00', stock: 40, status: 'active' });
    expect(await server.log(ADA)).toMatchObject([{ id: made.id, title: 'Mug updated', person: 'Ada', source: 'page', category: 'Products', undoable: true, facts: made.facts }]);

    await server.undo(ADA, made.id);
    expect((await product('p-1'))?.price).toBe('15.00');
    expect(await server.log(ADA)).toMatchObject([{ title: 'Undid: Mug updated', undoes: made.id, undoable: false }, { id: made.id, undone: true, undoable: false }]);
  });

  it('makes a new record from its params, and undoing takes it away', async () => {
    const { server, product } = start();
    const made = change(await server.preview(ADA, { action: 'create-product', params: { name: 'Pin', price: 4 }, source: 'page' }));
    expect(made.facts).toEqual([{ label: 'Name', value: 'Pin' }, { label: 'Price', value: '$4.00' }, { label: 'Stock', value: '0' }, { label: 'Status', value: 'Active' }]);
    await server.confirm(ADA, made.id);
    expect(await product('p-4')).toEqual({ name: 'Pin', price: '4', stock: 0, status: 'active' });
    await server.undo(ADA, made.id);
    expect(await product('p-4')).toBeUndefined();
  });

  it('changes several at once, each keeping what was not asked about, and says who it left alone', async () => {
    const { server, product } = start();
    const made = change(await server.preview(ADA, { action: 'edit-product', ids: ['Mug', 'p-2', 'p-3'], params: { stock: 5 }, source: 'page' }));
    expect(made).toMatchObject({ title: 'Edit product: 2 products', skipped: { archived: 1 }, ids: ['p-1', 'p-2'] });
    await server.confirm(ADA, made.id);
    expect(await product('p-1')).toMatchObject({ name: 'Mug', price: '15.00', stock: 5 });
    expect(await product('p-2')).toMatchObject({ name: 'Poster', price: '30.00', stock: 5 });
  });

  it('keeps what an edit leaves out, clears what it empties, and refuses to empty what is required', async () => {
    const notes = defineEntity<{ title: string; note: string | null }>('notes', { one: 'note', many: 'notes', sample: [{ id: 'n', values: { title: 'A', note: 'Call back' } }] });
    const edits = notes.action({ id: 'edit-note', label: 'Edit note', description: 'Edits.', done: 'updated', icon: 'edit', params: { title: { kind: 'text', label: 'Title', description: 'Its title.' }, note: { kind: 'text', label: 'Note', description: 'What it says.', optional: true } }, apply: (_note, params) => params });
    const { server } = start(defineApp({ name: 'Notes', features: [defineFeature({ id: 'notes', label: 'Notes', records: [notes], actions: [edits] })] }));
    const ask = (params: Record<string, unknown>) => server.preview(ADA, { action: 'edit-note', ids: ['n'], params, source: 'page' });
    expect(change(await ask({ title: 'B' })).facts).toEqual([{ label: 'Title', value: 'A → B' }]);
    expect(change(await ask({ note: '' })).facts).toEqual([{ label: 'Note', value: 'Call back → None' }]);
    await expect(ask({ title: '' })).rejects.toThrow('Title is required.');
  });

  it('carries a workflow across records as one change with one undo', async () => {
    const { server, data, product } = start(biggerShop);
    const made = change(await server.preview(ADA, { action: 'ship-order', source: 'page' }));
    expect(made.facts).toEqual([{ label: 'Status', value: 'Open → Shipped' }, { label: 'Product stock', value: '40 → 38' }]);
    await server.confirm(ADA, made.id);
    expect((await product('p-1'))?.stock).toBe(38);
    await server.undo(ADA, made.id);
    expect((await product('p-1'))?.stock).toBe(40);
    expect((await data.read('orders', ADA))[0].values.status).toBe('open');
  });

  it('says what is wrong in words, and that nothing would change', async () => {
    const { server } = start();
    await expect(server.preview(ADA, { action: 'edit-product', ids: ['p-1'], params: { price: '-3' }, source: 'page' })).rejects.toThrow('Price must be at least 0.01.');
    await expect(server.preview(ADA, { action: 'edit-product', ids: ['p-9'], source: 'page' })).rejects.toThrow('No product is named p-9.');
    await expect(server.preview(ADA, { action: 'create-product', source: 'page' })).rejects.toThrow('Name is required. Price is required.');
    expect(await server.preview(ADA, { action: 'edit-product', ids: ['p-1'], params: { price: '15.00' }, source: 'page' })).toEqual({ nothing: true, skipped: { 'already so': 1 } });
  });
});

describe('permission', () => {
  it('on Ask first shows the change and waits, on Always allow makes it at once, and either way logs it with its undo', async () => {
    const { server, product } = start();
    const first = await server.settle(ADA, change(await server.preview(ADA, { ...edit, source: 'assistant' })));
    expect(first).toMatchObject({ step: { step: 'confirm' }, status: 'open' });
    expect((await product('p-1'))?.price).toBe('15.00');
    await server.confirm(ADA, first.id);
    expect((await server.log(ADA))[0]).toMatchObject({ source: 'assistant', client: 'Assistant', permission: 'once', undoable: true });

    await server.setPermission(ADA, 'assistant', 'edit-product', 'always');
    const second = await server.settle(ADA, change(await server.preview(ADA, { ...edit, params: { price: '20.00' }, source: 'assistant' })));
    expect(second).toMatchObject({ step: { step: 'apply' }, status: 'confirmed', facts: [{ label: 'Price', value: '$18.00 → $20.00' }] });
    expect((await server.log(ADA))[0]).toMatchObject({ id: second.id, source: 'assistant', permission: 'always', undoable: true });
    await server.undo(ADA, second.id);
    expect((await product('p-1'))?.price).toBe('18.00');
  });

  it('proposes nothing in answer to a press on a card, so an always allowed change is never made twice', async () => {
    const { server, product } = start();
    await server.setPermission(ADA, 'assistant', 'edit-product', 'always');
    const propose = server.chat.tools.find((tool) => tool.name === 'propose_change')!;
    const args = { action: 'edit-product', records: ['Mug'], params: { price: '18.00' } };
    expect((await propose.run(args, { person: ADA, pressed: true })).preview).toBeUndefined();
    expect((await product('p-1'))?.price).toBe('15.00');
    expect((await propose.run(args, { person: ADA, pressed: false })).preview?.status).toBe('confirmed');
    expect((await product('p-1'))?.price).toBe('18.00');
  });

  it('asks for the whole form at once when something it needs is missing: what it needs first, then the rest, each of which can be skipped', async () => {
    const notes = defineEntity<{ title: string; note: string | null; tag: string | null }>('notes', { one: 'note', many: 'notes', sample: [{ id: 'n', values: { title: 'A', note: null, tag: null } }] });
    const adds = notes.action({
      id: 'add-note',
      label: 'Add note',
      description: 'Adds a note.',
      done: 'added',
      icon: 'add',
      params: {
        title: { kind: 'text', label: 'Title', description: 'Its title.' },
        note: { kind: 'text', label: 'Note', description: 'What it says.', optional: true },
        tag: { kind: 'choice', label: 'Tag', description: 'Its tag.', options: [{ value: 'work', label: 'Work' }, { value: 'home', label: 'Home' }], optional: true },
        shelf: { kind: 'choice', label: 'Shelf', description: 'Where it is kept.', options: [{ value: 'inbox', label: 'Inbox' }, { value: 'archive', label: 'Archive' }] },
      },
      defaults: () => ({ shelf: 'inbox' }),
      create: (params) => ({ title: String(params.title), note: (params.note as string | undefined) ?? null, tag: (params.tag as string | undefined) ?? null }),
    });
    const { server } = start(defineApp({ name: 'Notes', features: [defineFeature({ id: 'notes', label: 'Notes', records: [notes], actions: [adds] })] }));
    const propose = server.chat.tools.find((tool) => tool.name === 'propose_change')!;
    const asked = await propose.run({ action: 'add-note' }, { person: ADA });
    expect(asked.questions?.questions.map(({ id, optional }) => [id, Boolean(optional)])).toEqual([['title', false], ['shelf', false], ['note', true], ['tag', true]]);
    /* A usual answer is a suggestion they can see and change, never filled in unseen. */
    expect(asked.questions?.questions.find(({ id }) => id === 'shelf')?.defaultValue).toBe('inbox');
    expect(asked.questions?.intro).toBe("A few details first. Skip any you don’t have.");
    /* What was already said is never asked again. */
    const some = await propose.run({ action: 'add-note', params: { tag: 'work' } }, { person: ADA });
    expect(some.questions?.questions.map(({ id }) => id)).toEqual(['title', 'shelf', 'note']);
    /* With all it needs, it acts: what it can do without is never a reason to ask. */
    const enough = await propose.run({ action: 'add-note', params: { title: 'B' } }, { person: ADA });
    expect(enough.questions).toBeUndefined();
    expect(enough.preview).toBeDefined();
  });

  it('asks for the record and what no record could answer together, offers only records the action takes, and words its card as the action says', async () => {
    type Pot = { name: string; held: 'here' | 'away'; balance: string; cap: string | null };
    const pots = defineEntity<Pot>('pots', {
      one: 'pot',
      many: 'pots',
      name: (pot) => pot.name,
      fields: { balance: { label: 'Balance', format: 'money', currency: 'CAD' }, cap: { label: 'Cap', format: 'money', currency: 'CAD' } },
      sample: [
        { id: 'main', values: { name: 'Main', held: 'here', balance: '500.00', cap: null } },
        { id: 'spare', values: { name: 'Spare', held: 'here', balance: '80.00', cap: '40.00' } },
        { id: 'far', values: { name: 'Far', held: 'away', balance: '900.00', cap: null } },
      ],
    });
    const pay = pots.action({
      id: 'pay-out',
      label: 'Pay out',
      description: 'Pays money out of a pot held here.',
      done: 'paid from',
      wording: { title: (name) => `Pay out of ${name}`, done: (name) => `Paid out of ${name}`, record: 'From which pot?' },
      icon: 'payments',
      single: true,
      params: {
        to: { kind: 'text', label: 'To', description: 'Who it is for.' },
        /* A bound worked out from the pot: nothing to hold an amount to until a pot is named. */
        amount: { kind: 'amount', label: 'Amount', description: 'How much.', max: (values: Record<string, unknown>) => String(values.balance) },
      },
      skip: (pot) => (pot.held === 'away' ? 'held elsewhere' : null),
      apply: (pot, { amount }) => ({ balance: (Number(pot.balance) - Number(amount)).toFixed(2) }),
    });
    const cap = pots.action({
      id: 'set-cap',
      label: 'Set cap',
      description: 'Changes the most a pot pays out at once. Anything left out stays.',
      done: 'cap changed',
      icon: 'tune',
      impact: 'low',
      params: { cap: { kind: 'amount', label: 'Cap', description: 'The most at once.', optional: true } },
      apply: (_pot, params) => ({ ...(params.cap ? { cap: params.cap } : {}) }),
    });
    const { server } = start(defineApp({ name: 'Pots', features: [defineFeature({ id: 'pots', label: 'Pots', records: [pots], actions: [pay, cap] })] }));
    const propose = server.chat.tools.find((tool) => tool.name === 'propose_change')!;
    /* Nothing named: the pot, under the action's own question, with the amount and who it is for beside it. */
    const vague = await propose.run({ action: 'pay-out' }, { person: ADA });
    expect(vague.questions?.questions.map(({ id }) => id)).toEqual(['record', 'to', 'amount']);
    expect(vague.questions?.questions[0].prompt).toBe('From which pot?');
    /* A pot the action would leave alone is never offered. */
    expect(vague.questions?.questions[0].options.map(({ value }) => value)).toEqual(['main', 'spare']);
    /* An amount given before the pot is named is not held to a pot's bound, and never fails: only the pot is left to ask. */
    const unplaced = await propose.run({ action: 'pay-out', params: { to: 'Ruth', amount: '2000.00' } }, { person: ADA });
    expect(unplaced.questions?.questions.map(({ id }) => id)).toEqual(['record']);
    /* Asked of several when it takes one at a time, with everything each needs: one card, a step for each, one answer. Never a refusal, and never one record at a time. */
    const several = await propose.run({ action: 'pay-out', records: ['main', 'spare'], params: { to: 'Ruth', amount: '10.00' } }, { person: ADA });
    expect(several.error).toBeUndefined();
    expect(several.questions).toBeUndefined();
    expect(several.preview?.steps?.map((step) => step.title)).toEqual(['Pay out of Main', 'Pay out of Spare']);
    expect(several.text).toContain('each is a step of its own');
    /* Aimed by a filter, the same: every pot that matches is a step, and the one it would leave alone is not. */
    const filtered = await propose.run({ action: 'pay-out', where: [{ field: 'balance', op: 'above', value: '10.00' }], params: { to: 'Ruth', amount: '10.00' } }, { person: ADA });
    expect(filtered.preview?.steps?.length).toBe(2);
    /* With something each still needs, the person is asked which to start with, among the ones named, and only that. */
    const unsaid = await propose.run({ action: 'pay-out', records: ['main', 'spare'], params: { to: 'Ruth' } }, { person: ADA });
    expect(unsaid.questions?.questions.map(({ id }) => id)).toEqual(['record']);
    expect(unsaid.questions?.questions[0].options.map(({ value }) => value)).toEqual(['main', 'spare']);
    expect(unsaid.questions?.intro).toBe('Pay out takes one pot at a time. Which one first?');
    /* A name as it is typed: an accent, a case or part of a name finds the one record it could mean; one that several answer to asks which, among those. */
    const loose = await propose.run({ action: 'pay-out', records: ['MAIN'], params: { to: 'Ruth', amount: '10.00' } }, { person: ADA });
    expect(loose.preview?.title).toBe('Pay out of Main');
    const none = await propose.run({ action: 'pay-out', records: ['Mian'], params: { to: 'Ruth', amount: '10.00' } }, { person: ADA });
    expect(none.text).toContain('No pot is named Mian');
    /* Several changes in one ask: each aims as one by itself does, and what one of them is missing is asked for on a card, never refused. */
    const proposeSeveral = server.chat.tools.find((tool) => tool.name === 'propose_changes')!;
    const aimedSteps = await proposeSeveral.run({ changes: [{ action: 'set-cap', where: [{ field: 'balance', op: 'above', value: '100.00' }], params: { cap: '25.00' } }, { action: 'pay-out', records: ['spare'], params: { to: 'Ruth', amount: '5.00' } }] }, { person: ADA });
    expect(aimedSteps.error).toBeUndefined();
    expect(aimedSteps.preview?.steps?.length).toBe(2);
    const missing = await proposeSeveral.run({ changes: [{ action: 'set-cap', records: ['main'], params: { cap: '25.00' } }, { action: 'pay-out', records: ['spare'], params: { to: 'Ruth' } }] }, { person: ADA });
    expect(missing.error).toBeUndefined();
    expect(missing.questions?.questions.map(({ id }) => id)).toEqual(['amount']);
    /* Named, the bound is the pot's own. */
    const over = await propose.run({ action: 'pay-out', records: ['main'], params: { to: 'Ruth', amount: '2000.00' } }, { person: ADA });
    expect(over.text).toContain('at most');
    /* The card says it in the action's words, and two balances are not also counted. */
    const made = (await propose.run({ action: 'pay-out', records: ['main'], params: { to: 'Ruth', amount: '20.00' } }, { person: ADA })).preview!;
    expect([made.title, made.done]).toEqual(['Pay out of Main', 'Paid out of Main']);
    /* Asked to change a pot with nothing said about what: what it could change is asked, on a card. */
    const what = await propose.run({ action: 'set-cap', records: ['spare'] }, { person: ADA });
    expect(what.questions?.questions.map(({ id }) => id)).toEqual(['cap']);
  });

  it('lists what was asked for on the receipt of a record just made, and gives the way to it', async () => {
    const notes = defineEntity<{ title: string; rank: number }>('notes', {
      one: 'note',
      many: 'notes',
      name: (note) => note.title,
      page: (id) => `/notes/${id}`,
      fields: { title: 'Title', rank: { label: 'Place in the list', format: 'number', derived: true } },
      sample: [{ id: 'n', values: { title: 'A', rank: 1 } }],
    });
    const adds = notes.action({ id: 'add-note', label: 'Add note', description: 'Adds a note.', done: 'added', icon: 'add', impact: 'low', params: { title: { kind: 'text', label: 'Title', description: 'Its title.' } }, create: (params, { all }) => ({ title: String(params.title), rank: all('notes').length + 1 }) });
    const { server } = start(defineApp({ name: 'Notes', features: [defineFeature({ id: 'notes', label: 'Notes', records: [notes], actions: [adds] })] }));
    const made = (await server.chat.tools.find((tool) => tool.name === 'propose_change')!.run({ action: 'add-note', params: { title: 'B' } }, { person: ADA })).preview!;
    expect(made.status).toBe('confirmed');
    /* Its place in the list was worked out, never asked: it is not on the receipt. */
    expect(made.facts).toEqual([{ label: 'Title', value: 'B' }]);
    expect(made.opens).toMatchObject({ title: 'B', path: expect.stringMatching(/^\/notes\/.+/) });
    /* Undone, there is nothing to go to. */
    await server.undo(ADA, made.id);
    expect((await server.look(ADA, made.id)).opens).toBeUndefined();
  });

  it('asks on a card for what a change was not given, with the answers the app takes, and only when that is all that is wrong', async () => {
    const { server } = start();
    const propose = server.chat.tools.find((tool) => tool.name === 'propose_change')!;
    const unnamed = await propose.run({ action: 'edit-product', params: { price: '18.00' } }, { person: ADA });
    expect(unnamed.preview).toBeUndefined();
    expect(unnamed.questions?.questions).toMatchObject([{ id: 'record', prompt: 'Which product?' }]);
    expect(unnamed.questions?.questions[0].options.map((option) => option.label)).toContain('Mug');
    expect(JSON.parse(unnamed.text)).toMatchObject({ proposed: false });
    /* A value given wrongly is put right in words, never asked for on a card. */
    const wrong = await propose.run({ action: 'edit-product', records: ['Mug'], params: { price: 'lots' } }, { person: ADA });
    expect(wrong.questions).toBeUndefined();
    expect(wrong.error).toBe(true);
    /* An agent asks in its own app. */
    const agent = appTools(server, 'agent').find((tool) => tool.name === 'preview_change')!;
    expect((await agent.run({ action: 'edit-product', params: { price: '18.00' } }, { person: ADA, agent: { id: 'a', name: 'Agent' } })).questions).toBeUndefined();
  });

  it('holds several changes as one: worked out in order, asked once, made together, and undone together', async () => {
    const { server, product } = start();
    const several = server.chat.tools.find((tool) => tool.name === 'propose_changes')!;
    const args = { changes: [{ action: 'edit-product', records: ['Mug'], params: { price: '18.00' } }, { action: 'edit-product', records: ['Mug'], params: { price: '20.00' } }, { action: 'edit-product', records: ['Poster'], params: { stock: 3 } }] };
    const shown = (await several.run(args, { person: ADA })).preview!;
    expect(shown.steps).toHaveLength(3);
    expect(shown.step.step).toBe('confirm');
    /* The second is worked out over what the first leaves. */
    expect(shown.steps![1].facts.map((fact) => fact.value).join(' ')).toContain('18');
    expect((await product('p-1'))?.price).toBe('15.00');
    const made = await server.confirm(ADA, shown.id);
    expect(made.status).toBe('confirmed');
    expect((await product('p-1'))?.price).toBe('20.00');
    expect((await product('p-2'))?.stock).toBe(3);
    const [line] = await server.log(ADA, 1);
    expect(line.undoable).toBe(true);
    await server.undo(ADA, line.id);
    expect((await product('p-1'))?.price).toBe('15.00');
    expect((await product('p-2'))?.stock).not.toBe(3);
    /* One of them blocked blocks them all. */
    await server.setPermission(ADA, 'assistant', 'edit-product', 'blocked');
    const stopped = (await several.run(args, { person: ADA })).preview!;
    expect(stopped.step.step).toBe('refuse');
    expect(stopped.steps!.every((step) => step.blocked)).toBe(true);
    await expect(server.confirm(ADA, stopped.id)).rejects.toThrow(/blocked/);
  });

  it('undoes the latest change when asked in words, once, and never in answer to a press', async () => {
    const { server, product } = start();
    await server.setPermission(ADA, 'assistant', 'edit-product', 'always');
    const tools = server.chat.tools;
    await tools.find((tool) => tool.name === 'propose_change')!.run({ action: 'edit-product', records: ['Mug'], params: { price: '18.00' } }, { person: ADA });
    expect((await product('p-1'))?.price).toBe('18.00');
    const undo = tools.find((tool) => tool.name === 'undo_change')!;
    expect((await undo.run({}, { person: ADA, pressed: true })).receipt).toBeUndefined();
    expect((await product('p-1'))?.price).toBe('18.00');
    expect((await undo.run({}, { person: ADA })).receipt).toMatchObject({ kind: 'undone' });
    expect((await product('p-1'))?.price).toBe('15.00');
    expect((await undo.run({}, { person: ADA })).error).toBe(true);
  });

  it('draws a chart of any kind of record from its declared fields, with every figure worked out from the records', async () => {
    const { server } = start();
    const draw = server.chat.tools.find((tool) => tool.name === 'draw_chart')!;
    const drawn = await draw.run({ records: 'products', measures: [{ metric: 'sum', column: 'price' }], group_by: 'name' }, { person: ADA });
    expect(drawn.chart?.rows).toMatchObject({ table: 'products', noun: 'products' });
    expect(drawn.chart?.series[0].format.style).toBe('currency');
    expect(drawn.chart?.data.find((row) => row.label === 'Mug')?.s0).toBe(15);
    /* What cannot be drawn says why, and which columns there are. */
    const wrong = await draw.run({ records: 'products', measures: [{ metric: 'sum', column: 'colour' }], group_by: 'name' }, { person: ADA });
    expect(wrong.chart).toBeUndefined();
    expect(wrong.text).toMatch(/price \(currency\)/);
  });

  it('tells the model a press on a blocked card opened the Permissions page, and lifted nothing', async () => {
    const { server } = start();
    await server.setPermission(ADA, 'assistant', 'edit-product', 'blocked');
    const preview = change(await server.preview(ADA, { ...edit, source: 'assistant' }));
    expect(await server.chat.lines(ADA, { path: '/permissions', preview })).toContain('opened the Permissions page');
  });

  it('keeps a block until the Permissions page lifts it: no answer to a change does', async () => {
    const { server, product } = start();
    await server.setPermission(ADA, 'assistant', 'edit-product', 'blocked');
    const { id, step } = change(await server.preview(ADA, { ...edit, source: 'assistant' }));
    expect(step).toEqual({ step: 'refuse', by: 'edit-product' });
    await expect(server.confirm(ADA, id)).rejects.toThrow('is blocked');
    for (const answer of ['once', 'always'] as const) await expect(server.answer(ADA, id, answer)).rejects.toThrow('Permissions page');
    expect((await server.state(ADA)).permissions.assistant.find((row) => row.id === 'edit-product')?.permission).toBe('blocked');
    expect((await product('p-1'))?.price).toBe('15.00');

    /* Lifted there, the change that was asked for can be confirmed. */
    await server.setPermission(ADA, 'assistant', 'edit-product', 'ask');
    expect((await server.look(ADA, id)).step).toEqual({ step: 'confirm' });
    await server.confirm(ADA, id);
    expect((await product('p-1'))?.price).toBe('18.00');
  });

  it('never makes a change that was waiting when its action is always allowed, nor one from the page', async () => {
    const { server, product } = start();
    const waiting = change(await server.preview(ADA, { ...edit, source: 'assistant' }));
    await server.setPermission(ADA, 'assistant', 'edit-product', 'always');
    await server.state(ADA);
    expect((await server.settle(ADA, change(await server.preview(ADA, { ...edit, source: 'page' })))).status).toBe('open');
    expect((await product('p-1'))?.price).toBe('15.00');
    expect((await server.confirm(ADA, waiting.id)).status).toBe('confirmed');
  });

  it('puts every setting of one actor back to where it starts, and says which are away from it', async () => {
    const { server } = start();
    const { id } = await server.connect(ADA, 'Claude');
    const changed = async (actor: string) => (await server.state(ADA)).permissions[actor].filter((row) => row.changed).map((row) => row.id);
    for (const actor of ['assistant', id]) {
      await server.setPermission(ADA, actor, 'edit-product', 'always');
      expect(await changed(actor)).toEqual(['edit-product']);
    }
    await server.resetPermissions(ADA, 'assistant');
    expect([await changed('assistant'), await changed(id)]).toEqual([[], ['edit-product']]);
    expect((await server.state(ADA)).permissions.assistant.find((row) => row.id === 'edit-product')).toMatchObject({ permission: 'ask', changed: false });
  });

  it('starts a light action on Always allow, keeps Ask first where the person picks it, and resets to where it started', async () => {
    const things = defineEntity('things', { one: 'thing', many: 'things' });
    const light = things.action({ id: 'tag', label: 'Tag', description: 'Tags it.', done: 'tagged', icon: 'sell', impact: 'low', apply: () => ({}) });
    const { server } = start(defineApp({ name: 'Light', features: [defineFeature({ id: 'things', label: 'Things', records: [things], actions: [light] })] }));
    const row = async () => (await server.state(ADA)).permissions.assistant[0];
    expect(await row()).toMatchObject({ permission: 'always', changed: false });
    await server.setPermission(ADA, 'assistant', 'tag', 'ask');
    expect(await row()).toMatchObject({ permission: 'ask', changed: true });
    await server.resetPermissions(ADA, 'assistant');
    expect(await row()).toMatchObject({ permission: 'always', changed: false });
  });

  it('sets several actions at once in one call of the route', async () => {
    const { server } = start(biggerShop);
    const ids = server.app.actions.map((action) => action.id);
    const { connectApp } = await import('./connection');
    const connection = connectApp({ server: { ...server, whoIs: async () => ADA }, person: ADA });
    await connection.setPermission(ids, 'always');
    expect((await server.state(ADA)).permissions.assistant.map((row) => row.permission)).toEqual(ids.map(() => 'always'));
  });

  it('serves everything on a page that asks for a kind at once from one read, and reads again when asked afresh', async () => {
    const { server } = start(biggerShop);
    let reads = 0;
    const counted = { ...server, whoIs: async () => ADA, read: (...args: Parameters<typeof server.read>) => { reads += 1; return server.read(...args); } };
    const { connectApp } = await import('./connection');
    const connection = connectApp({ server: counted, person: ADA });
    const kind = server.app.entities[0].id;
    /* A table, its header and forty rows each ask: the server is asked once. */
    const all = await Promise.all(Array.from({ length: 40 }, () => connection.records(kind)));
    expect(reads).toBe(1);
    expect(new Set(all).size).toBe(1);
    await connection.records(kind);
    expect(reads).toBe(1);
    /* A caller that asks afresh is given a new read. */
    await connection.records(kind, { fresh: true });
    expect(reads).toBe(2);
  });

  it('asks the route once for every kind a page mounts together, keeps each while nothing has changed, and reads again when something has', async () => {
    const { server } = start(biggerShop);
    const handler = createAppHandler({ ...server, whoIs: async () => ADA });
    const asked: string[] = [];
    const fetched = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(String(input), 'https://app.test');
      if (!init?.method || init.method === 'GET') asked.push(url.search);
      return handler(new Request(url, { ...init, headers: { ...(init?.headers as Record<string, string>), origin: 'https://app.test', host: 'app.test' } }));
    });
    try {
      const { connectApp } = await import('./connection');
      const connection = connectApp('/api/app');
      const kinds = server.app.entities.map((entity) => entity.id);
      expect(kinds.length).toBeGreaterThan(1);
      /* Every list on the page asks in the same moment: one request carries them all, and each gets its own records. */
      const first = await Promise.all(kinds.flatMap((kind) => [connection.records(kind), connection.records(kind)]));
      expect(asked).toHaveLength(1);
      for (const kind of kinds) expect(asked[0]).toContain(`records=${kind}`);
      expect(first[0]).toEqual(await server.read(ADA, kinds[0]).then((rows) => rows.map((row) => expect.objectContaining({ id: row.id }))));
      /* The next page asks for the same kinds, and nothing has changed: nothing is asked. */
      await connection.refresh();
      asked.length = 0;
      await Promise.all(kinds.map((kind) => connection.records(kind)));
      expect(asked).toHaveLength(0);
      /* Someone else changes a record. The state's log is how the page hears, and what it holds is read again. */
      const made = change(await server.preview(ADA, { action: 'edit-product', ids: [(await server.read(ADA, 'products'))[0].id], params: { price: '99.00' }, source: 'page' }));
      await server.confirm(ADA, made.id);
      await connection.refresh();
      asked.length = 0;
      const again = await connection.records('products');
      expect(asked).toEqual(['?records=products']);
      expect(again[0].values.price).toBe('99.00');
    } finally {
      fetched.mockRestore();
    }
  });

  it('tells a caller that names an argument wrongly what the tool takes, and does nothing', async () => {
    const { server } = start(biggerShop);
    for (const side of ['assistant', 'agent'] as const) {
      const tool = appTools(server, side).find((row) => row.name === 'undo_change')!;
      const reply = await tool.run({ id: 'change-1' }, { person: ADA });
      expect(reply.error).toBe(true);
      expect(reply.text).toContain('undo_change does not take \\"id\\"');
      expect(reply.text).toContain('It takes: change');
    }
  });

  it('blocks an action with any other that does its work', async () => {
    const { server } = start(biggerShop);
    await server.setPermission(ADA, 'assistant', 'edit-product', 'blocked');
    expect(change(await server.preview(ADA, { action: 'ship-order', source: 'assistant' })).step).toEqual({ step: 'refuse', by: 'edit-product' });
    const { id } = await server.connect(ADA, 'Claude');
    await server.setPermission(ADA, id, 'edit-product', 'blocked');
    await expect(server.preview(ADA, { action: 'ship-order', source: 'agent', agent: { id, name: 'Claude' } })).rejects.toThrow('includes Edit product, which is blocked for Claude');
  });

  it('is its own for the assistant and for each agent, and a new agent starts on Ask first', async () => {
    const { server } = start();
    await server.setPermission(ADA, 'assistant', 'edit-product', 'always');
    const claude = await server.connect(ADA, 'Claude');
    const other = await server.connect(ADA, 'Claude');
    const of = async (actor: string) => (await server.state(ADA)).permissions[actor]?.[1].permission;
    expect((await server.state(ADA)).agents.map((agent) => agent.name)).toEqual(['Claude', 'Claude 2']);
    expect([await of('assistant'), await of(claude.id), await of(other.id)]).toEqual(['always', 'ask', 'ask']);
    await server.setPermission(ADA, claude.id, 'edit-product', 'blocked');
    expect([await of('assistant'), await of(claude.id), await of(other.id)]).toEqual(['always', 'blocked', 'ask']);

    /* Disconnected, its permissions go with it, and it is nobody's to set. */
    await server.disconnect(ADA, claude.id);
    expect(await of(claude.id)).toBeUndefined();
    await expect(server.setPermission(ADA, claude.id, 'edit-product', 'always')).rejects.toMatchObject({ code: 'not-found' });
  });

  it('keeps a disconnected agent on the list with no access, opens only its newest key, and forgets it when removed', async () => {
    const { server } = start();
    const opens = async (key: string) => (await server.whoseKey(new Request('https://shop.test/api/mcp', { headers: { authorization: `Bearer ${key}` } }))) !== null;
    const first = await server.connect(ADA, 'Claude');
    await server.connect(ADA, 'Deploy script', { kind: 'cli' });
    expect((await server.state(ADA)).agents.map(({ name, kind, status }) => [name, kind, status])).toEqual([['Claude', 'mcp', 'connected'], ['Deploy script', 'cli', 'connected']]);
    await server.setPermission(ADA, first.id, 'edit-product', 'always');
    await server.disconnect(ADA, first.id);
    expect((await server.state(ADA)).agents[0]).toMatchObject({ name: 'Claude', status: 'disconnected' });
    expect(await opens(first.key)).toBe(false);

    const again = await server.connect(ADA, '', { agent: first.id });
    expect(again.id).toBe(first.id);
    expect([await opens(first.key), await opens(again.key)]).toEqual([false, true]);
    const { agents, permissions } = await server.state(ADA);
    expect(agents[0]).toMatchObject({ name: 'Claude', status: 'connected' });
    expect(permissions[first.id][1].permission).toBe('ask');

    await server.remove(ADA, first.id);
    expect((await server.state(ADA)).agents.map((agent) => agent.name)).toEqual(['Deploy script']);
    expect(await opens(again.key)).toBe(false);
    await expect(server.connect(ADA, '', { agent: first.id })).rejects.toMatchObject({ code: 'not-found' });
    await expect(server.remove(BEN, first.id)).rejects.toMatchObject({ code: 'not-found' });
  });
});

describe('when things go wrong', () => {
  it('makes a change once however often it is confirmed, at once or again later', async () => {
    const { server, data } = start();
    const write = vi.spyOn(data, 'write');
    const made = change(await server.preview(ADA, { action: 'create-product', params: { name: 'Pin', price: '4.00' }, source: 'page' }));
    const all = await Promise.all([1, 2, 3, 4].map(() => server.confirm(ADA, made.id)));
    await server.confirm(ADA, made.id);
    expect(all.every((row) => row.status === 'confirmed')).toBe(true);
    expect(write).toHaveBeenCalledTimes(1);
    expect(await server.log(ADA)).toHaveLength(1);
  });

  it('undoes the change it was asked to and never a second, however often it is asked', async () => {
    const { server, product } = start();
    const ids: string[] = [];
    for (const price of ['16.00', '17.00']) {
      const made = change(await server.preview(ADA, { ...edit, params: { price }, source: 'page' }));
      await server.confirm(ADA, made.id);
      ids.push(made.id);
    }
    await Promise.all([server.undo(ADA, ids[1]), server.undo(ADA, ids[1])]);
    await server.undo(ADA, ids[1]);
    expect((await product('p-1'))?.price).toBe('16.00');
    expect(await server.log(ADA)).toHaveLength(3);
  });

  it('writes what was shown or nothing: a record that moved refuses the change, and its undo', async () => {
    const { server, data, product } = start();
    const made = change(await server.preview(ADA, { ...edit, source: 'page' }));
    const values = (await product('p-1'))!;
    await data.write([{ kind: 'edit', entity: 'products', id: 'p-1', before: { price: values.price }, after: { price: '12.00' } }], {} as never);
    await expect(server.confirm(ADA, made.id)).rejects.toMatchObject({ code: 'stale' });
    expect((await product('p-1'))?.price).toBe('12.00');

    const next = change(await server.preview(ADA, { ...edit, source: 'page' }));
    await server.confirm(ADA, next.id);
    await data.write([{ kind: 'edit', entity: 'products', id: 'p-1', before: { price: '18.00' }, after: { price: '25.00' } }], {} as never);
    await expect(server.undo(ADA, next.id)).rejects.toMatchObject({ code: 'stale' });
  });

  it('refuses when a record moved past the action without its own fields changing', async () => {
    const { server, data } = start();
    const made = change(await server.preview(ADA, { ...edit, source: 'page' }));
    await data.write([{ kind: 'edit', entity: 'products', id: 'p-1', before: { status: 'active' }, after: { status: 'archived' } }], {} as never);
    await expect(server.confirm(ADA, made.id)).rejects.toMatchObject({ code: 'stale' });
  });

  it('logs nothing when the write fails, and can be tried again', async () => {
    const { server, data, product } = start();
    vi.spyOn(data, 'write').mockImplementationOnce(() => {
      throw new Error('database down');
    });
    const made = change(await server.preview(ADA, { ...edit, source: 'page' }));
    await expect(server.confirm(ADA, made.id)).rejects.toThrow('database down');
    expect(await server.log(ADA)).toEqual([]);
    expect((await server.confirm(ADA, made.id)).status).toBe('confirmed');
    expect((await product('p-1'))?.price).toBe('18.00');
  });

  it('finishes the log, and writes nothing twice, when it failed between the two', async () => {
    const { server, data, store } = start();
    const write = vi.spyOn(data, 'write');
    vi.spyOn(store, 'push').mockImplementationOnce(async () => {
      throw new Error('store down');
    });
    const made = change(await server.preview(ADA, { ...edit, source: 'page' }));
    await expect(server.confirm(ADA, made.id)).rejects.toThrow('store down');
    await server.confirm(ADA, made.id);
    expect(write).toHaveBeenCalledTimes(1);
    expect(await server.log(ADA)).toHaveLength(1);
  });

  it('runs an action through your own code with the same key each time, and keeps what cannot be undone', async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error('mail down')).mockResolvedValue(undefined);
    const { server } = start(biggerShop, { handlers: { 'email-customer': send } });
    const made = change(await server.preview(ADA, { action: 'email-customer', ids: ['o-1'], source: 'page' }));
    expect(made.irreversible).toBe('the email has gone.');
    await expect(server.confirm(ADA, made.id)).rejects.toThrow('mail down');
    await server.confirm(ADA, made.id);
    expect(new Set(send.mock.calls.map(([, context]) => (context as { key: string }).key))).toEqual(new Set([made.id]));
    await expect(server.undo(ADA, made.id)).rejects.toMatchObject({ code: 'irreversible' });
  });
});

describe('nothing from outside is believed', () => {
  const post = (body: unknown, headers: Record<string, string> = {}) => new Request('https://shop.test/api/app', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

  it("keeps one person from another's changes, permissions and log", async () => {
    const { server } = start();
    const made = change(await server.preview(ADA, { ...edit, source: 'page' }));
    await expect(server.confirm(BEN, made.id)).rejects.toMatchObject({ code: 'not-found' });
    await server.confirm(ADA, made.id);
    expect(await server.log(BEN)).toEqual([]);
    await expect(server.undo(BEN, made.id)).rejects.toMatchObject({ code: 'not-found' });
  });

  it('shares a log across a team, and never the permissions', async () => {
    const { server } = start();
    const [ada, ben] = [{ ...ADA, team: 't' }, { ...BEN, team: 't' }];
    const made = change(await server.preview(ada, { ...edit, source: 'page' }));
    await server.confirm(ada, made.id);
    await server.setPermission(ada, 'assistant', 'edit-product', 'always');
    expect(await server.log(ben)).toHaveLength(1);
    expect((await server.state(ben)).permissions.assistant[1].permission).toBe('ask');
  });

  it('ignores a claim in the request: the step is worked out again', async () => {
    const { server } = start();
    const handle = createAppHandler(server);
    await server.setPermission(ADA, 'assistant', 'edit-product', 'blocked');
    const made = (await (await handle(post({ op: 'preview', action: 'edit-product', ids: ['p-1'], params: { price: '1.00' }, scripted: true, answer: 'always', step: { step: 'confirm' } }))).json()) as AppPreview;
    expect(made.step.step).toBe('refuse');
    expect((await handle(post({ op: 'confirm', preview: made.id, answer: 'always' }))).status).toBe(403);
  });

  it('refuses another site, a stranger, and what it cannot read', async () => {
    const { server } = start();
    const handle = createAppHandler(server);
    expect((await handle(post({ op: 'dismiss' }, { 'sec-fetch-site': 'cross-site' }))).status).toBe(403);
    expect((await handle(post({ op: 'dismiss' }, { origin: 'https://evil.test' }))).status).toBe(403);
    expect((await handle(post({ op: 'nonsense' }))).status).toBe(400);
    expect((await handle(new Request('https://shop.test/api/app', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'no' }))).status).toBe(400);
    const nobody = createAppHandler(start(shop, { person: () => null }).server);
    expect((await nobody(new Request('https://shop.test/api/app'))).status).toBe(401);
    expect(await (await nobody(new Request('https://shop.test/api/app'))).json()).toMatchObject({ error: 'Sign in first.', code: 'signed-out' });
  });

  it('says why it is closed when the app has no sign-in yet, and still refuses', async () => {
    const closed = start(shop, {
      person: () => {
        throw new AppError('signed-out', 'Sign-in is not set up yet.');
      },
    }).server;
    const answer = await createAppHandler(closed)(new Request('https://shop.test/api/app'));
    expect(answer.status).toBe(401);
    expect(await answer.json()).toEqual({ error: 'Sign-in is not set up yet.', code: 'signed-out' });
  });
});

describe('an outside agent over MCP', () => {
  async function agent(more: Partial<AppServerOptions> = {}) {
    const made = start(biggerShop, more);
    const { key, id } = await made.server.connect(ADA, 'Claude');
    const handle = createAppMcpHandler(made.server);
    const rpc = async (method: string, params?: unknown, auth = `Bearer ${key}`) => {
      const response = await handle(new Request('https://shop.test/api/mcp', { method: 'POST', headers: { authorization: auth }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }));
      return { status: response.status, body: (await response.json()) as { result?: Record<string, unknown>; error?: { message: string } } };
    };
    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const { body } = await rpc('tools/call', { name, arguments: args });
      const result = body.result as { content: { text: string }[]; isError?: boolean };
      return { ...(JSON.parse(result.content[0].text) as Record<string, unknown>), isError: result.isError } as Record<string, unknown>;
    };
    return { ...made, key, id, handle, rpc, call };
  }

  it('lists the same features, and nobody without a key gets in', async () => {
    const { rpc, call } = await agent();
    expect((await rpc('initialize', { protocolVersion: '2025-06-18' })).body.result).toMatchObject({ protocolVersion: '2025-06-18', serverInfo: { name: 'Corner Shop' } });
    expect(((await rpc('tools/list')).body.result as { tools: { name: string }[] }).tools.map((tool) => tool.name)).toEqual(['app_overview', 'find_records', 'preview_change', 'preview_changes', 'apply_change', 'recent_changes', 'undo_change', 'open_page', 'use_control', 'draw_chart']);
    expect(String((await call('app_overview')).app)).toContain('create-product');
    expect((await rpc('tools/list', undefined, 'Bearer rift_' + '0'.repeat(48))).status).toBe(401);
  });

  it('makes a change once the person confirms it, on their page and never on its word', async () => {
    const { server, call, product } = await agent();
    const preview = await call('preview_change', { action: 'edit-product', records: ['Mug'], params: { price: '18.00' } });
    const id = String(preview.change_id);
    const applying = call('apply_change', { change_id: id });
    await vi.waitFor(async () => expect((await server.state(ADA)).asks).toHaveLength(1));
    expect((await server.state(ADA)).asks[0]).toMatchObject({ client: 'Claude', label: 'Edit product' });
    await server.answer(ADA, id, 'once');
    expect(await applying).toMatchObject({ applied: true, did: 'Mug updated' });
    /* The same call again is the same change. */
    expect(await call('apply_change', { change_id: id })).toMatchObject({ applied: true });
    expect((await product('p-1'))?.price).toBe('18.00');
    expect((await server.log(ADA))[0]).toMatchObject({ source: 'agent', client: 'Claude', permission: 'once' });
    expect(await call('undo_change', { change_id: id })).toMatchObject({ undone: true });
    expect(await call('undo_change', { change_id: id })).toMatchObject({ undone: true });
    expect((await product('p-1'))?.price).toBe('15.00');
  });

  /** A change Claude asked for and then stopped waiting on: it is on the person's page, and nobody is polling. */
  async function left() {
    const made = await agent();
    const preview = await made.call('preview_change', { action: 'edit-product', records: ['Mug'], params: { price: '18.00' } });
    const change_id = String(preview.change_id);
    await made.server.ask(ADA, change_id);
    return { ...made, change_id, price: async () => (await made.product('p-1'))?.price };
  }

  it.each(['once', 'always'] as const)('makes the change on the person\'s yes (%s) once the agent has stopped waiting, and tells it so when it calls late', async (answer) => {
    const { server, call, change_id, price, id } = await left();
    expect(await server.answer(ADA, change_id, answer)).toMatchObject({ status: 'confirmed', source: 'agent' });
    expect(await price()).toBe('18.00');
    expect(await call('apply_change', { change_id })).toMatchObject({ applied: true, did: 'Mug updated', change_id });
    const log = await server.log(ADA);
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ id: change_id, source: 'agent', client: 'Claude', permission: answer, undoable: true });
    expect((await server.permissions(ADA, id)).always ?? []).toEqual(answer === 'always' ? ['edit-product'] : []);
    /* Taken back, a late call neither makes it again nor says it stands. */
    await server.undo(ADA, change_id);
    expect(await call('apply_change', { change_id })).toMatchObject({ applied: true, undone: true });
    expect(await price()).toBe('15.00');
  });

  it('makes it once however the yes and the agent meet: two presses, and an agent still waiting or calling as they land', async () => {
    const { server, call, change_id, price } = await left();
    const waiting = call('apply_change', { change_id });
    const [first, second, late] = await Promise.all([server.answer(ADA, change_id, 'once'), server.answer(ADA, change_id, 'once'), call('apply_change', { change_id })]);
    expect([first.status, second.status]).toEqual(['confirmed', 'confirmed']);
    expect([await waiting, late]).toMatchObject([{ applied: true }, { applied: true }]);
    expect(await price()).toBe('18.00');
    expect(await server.log(ADA)).toHaveLength(1);
    /* A press that arrives after the first said yes changes nothing. */
    expect((await server.answer(ADA, change_id, 'no')).status).toBe('confirmed');
  });

  it('leaves a no as a no, whatever is pressed after it', async () => {
    const { server, call, change_id, price } = await left();
    expect((await server.answer(ADA, change_id, 'no')).status).toBe('refused');
    expect((await server.answer(ADA, change_id, 'once')).status).toBe('refused');
    expect(await call('apply_change', { change_id })).toMatchObject({ applied: false, declined: true });
    expect(await price()).toBe('15.00');
  });

  it('tells the person why when the yes comes too late: the record moved on, the action was blocked, or the request expired', async () => {
    const moved = await left();
    const other = change(await moved.server.preview(ADA, { ...edit, params: { price: '16.00' }, source: 'page' }));
    await moved.server.confirm(ADA, other.id);
    for (let press = 0; press < 2; press += 1) await expect(moved.server.answer(ADA, moved.change_id, 'once')).rejects.toMatchObject({ code: 'stale' });
    expect(await moved.price()).toBe('16.00');
    expect((await moved.server.state(ADA)).asks).toEqual([]);

    const blocked = await left();
    await blocked.server.setPermission(ADA, blocked.id, 'edit-product', 'blocked');
    await expect(blocked.server.answer(ADA, blocked.change_id, 'once')).rejects.toMatchObject({ code: 'blocked' });
    expect(await blocked.call('apply_change', { change_id: blocked.change_id })).toMatchObject({ isError: true, error: 'Edit product is blocked.' });
    expect(await blocked.price()).toBe('15.00');

    const expired = await left();
    await expired.store.remove(`preview:${expired.change_id}`);
    await expect(expired.server.answer(ADA, expired.change_id, 'once')).rejects.toMatchObject({ code: 'not-found' });
    expect(await expired.price()).toBe('15.00');
  });

  it('is told which changes are made with no asking, and makes one when it applies it, never at the preview', async () => {
    const { server, call, id, product } = await agent();
    const args = { action: 'edit-product', records: ['Mug'], params: { price: '18.00' } };
    expect(String((await call('preview_change', args)).next)).toContain('to confirm');
    expect(await call('app_overview')).toMatchObject({ always_allowed: [] });
    await server.setPermission(ADA, id, 'edit-product', 'always');
    const preview = await call('preview_change', args);
    expect(String(preview.next)).toContain('do not ask them');
    expect(await call('app_overview')).toMatchObject({ always_allowed: ['edit-product'] });
    expect((await product('p-1'))?.price).toBe('15.00');
    expect(await call('apply_change', { change_id: String(preview.change_id) })).toMatchObject({ applied: true });
    expect((await product('p-1'))?.price).toBe('18.00');
  });

  it('is told of a block at once, with nothing shown to the person, and loses its key when disconnected', async () => {
    const { server, call, rpc, id } = await agent();
    await server.setPermission(ADA, id, 'edit-product', 'blocked');
    expect(await call('preview_change', { action: 'edit-product', records: ['p-1'], params: { stock: 1 } })).toMatchObject({ isError: true, error: 'Edit product is blocked for Claude.' });
    expect((await server.state(ADA)).asks).toEqual([]);
    expect((await server.state(ADA)).agents).toMatchObject([{ name: 'Claude', lastUsed: new Date(NOW).toISOString() }]);
    await server.disconnect(ADA, id);
    expect((await server.state(ADA)).agents).toMatchObject([{ name: 'Claude', status: 'disconnected' }]);
    expect((await rpc('tools/list')).status).toBe(401);
  });

  it("cannot use its key on the page's route, where permission is given", async () => {
    const { server, key } = await agent({ person: () => null });
    const response = await createAppHandler(server)(new Request('https://shop.test/api/app', { headers: { authorization: `Bearer ${key}` } }));
    expect(response.status).toBe(401);
  });

  it("cannot confirm what the assistant or another agent proposed, and can be switched off", async () => {
    const { server, call } = await agent();
    const { id } = await server.connect(ADA, 'Cursor');
    const another = change(await server.preview(ADA, { ...edit, source: 'agent', agent: { id, name: 'Cursor' } }));
    expect(await call('apply_change', { change_id: another.id })).toMatchObject({ isError: true, error: expect.stringContaining('Another agent') });
    const own = change(await server.preview(ADA, { ...edit, source: 'assistant' }));
    expect(await call('apply_change', { change_id: own.id })).toMatchObject({ isError: true });
    const off = createAppMcpHandler(server, { enabled: () => false });
    expect((await off(new Request('https://shop.test/api/mcp', { method: 'POST', body: '{}' }))).status).toBe(503);
  });
});

describe('planChange', () => {
  it('names a read an action forgot, rather than changing something unseen', () => {
    const a = defineEntity<{ n: number }>('a', { one: 'a', many: 'as' });
    const app = defineApp({ name: 'X', features: [defineFeature({ id: 'f', label: 'F', records: [a, defineEntity('b', { one: 'b', many: 'bs' })], actions: [a.action({ id: 'go', label: 'Go', description: 'Goes.', done: 'gone', icon: 'x', also: () => [{ entity: 'b', id: '1', set: { n: 1 } }] })] })] });
    expect(planChange(app, { action: 'go', ids: ['1'], records: { a: [{ id: '1', values: { n: 1 } }] }, today: '2026-12-19' })).toMatchObject({ ok: false, problems: [expect.stringContaining('Name "b" in its `reads`')] });
  });
});

describe('a time of day', () => {
  const spec = { start: { kind: 'time', label: 'Start', description: 'When it starts.', min: '06:00', max: '22:00' } } as const;
  it('is kept as HH:MM, reading 9:30 as 09:30', () => {
    expect(validateParams(spec, { start: '9:30' })).toEqual({ ok: true, params: { start: '09:30' } });
  });
  it('refuses what is not a time, and one outside its bounds', () => {
    expect(validateParams(spec, { start: '25:00' })).toEqual({ ok: false, problems: ['Start must be a time of day as HH:MM, such as "09:30".'] });
    expect(validateParams(spec, { start: '05:45' })).toEqual({ ok: false, problems: ['Start must be at 06:00 or later.'] });
  });
  it('is described to a model as a pattern', () => {
    expect(paramsSchema(spec)).toMatchObject({ properties: { start: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' } } });
  });
});

describe('a text param', () => {
  const check = (text: unknown, extra = {}) => validateParams({ title: { kind: 'text', label: 'Title', description: 'What it is called.', ...extra } }, { title: text });

  it('keeps its breaks unless it is held to one line', () => {
    expect(check('one\ntwo')).toEqual({ ok: true, params: { title: 'one\ntwo' } });
    expect(check(' one\n\ttwo\u200B ', { singleLine: true })).toEqual({ ok: true, params: { title: 'one two' } });
    expect(check('\u200B', { singleLine: true }).ok).toBe(false);
  });

  it('says what its own rule found wrong', () => {
    const rule = { check: (text: string) => (text.includes('!') ? 'cannot shout' : null) };
    expect(check('Hello!', rule)).toEqual({ ok: false, problems: ['Title cannot shout.'] });
    expect(check('Hello', rule).ok).toBe(true);
  });
});

describe('a choice that takes several', () => {
  const spec = (optional: boolean) => ({ regions: { kind: 'choice', label: 'Regions', description: 'Where.', multiple: true, optional, options: [{ value: 'eu', label: 'Europe' }, { value: 'na', label: 'North America' }] } }) as const;

  it('reads none picked as left out, not as a wrong answer', () => {
    expect(validateParams(spec(true), { regions: [] })).toEqual({ ok: true, params: {} });
    expect(validateParams(spec(false), { regions: [] })).toEqual({ ok: false, problems: ['Regions is required.'] });
  });

  it('is written with its options\' own words', () => {
    const field = { label: 'Regions', options: { eu: 'Europe', na: 'North America' } };
    expect(writeValue(field, ['eu', 'na'])).toBe('Europe, North America');
    expect(writeValue(field, [])).toBe('None');
    /* A field's own format is never handed an empty value: a rate not set yet is None, never "null%". */
    expect(writeValue({ label: 'Rate', format: (value) => `${String(value)}%` }, null)).toBe('None');
    expect(writeValue({ label: 'Rate', format: (value) => `${String(value)}%` }, 4)).toBe('4%');
  });
});

describe('a choice that takes an answer of their own', () => {
  const spec = { category: { kind: 'choice', label: 'Category', description: 'What it is filed under.', options: [{ value: 'desks', label: 'Desks' }], other: { maxLength: 12, check: (text: string) => (/[<>]/.test(text) ? 'cannot hold < or >' : null) } } } as const;
  it('keeps it trimmed, and reads an option in any case as that option', () => {
    expect(validateParams(spec, { category: '  Spacecraft ' })).toEqual({ ok: true, params: { category: 'Spacecraft' } });
    expect(validateParams(spec, { category: 'DESKS' })).toEqual({ ok: true, params: { category: 'desks' } });
  });
  it.each([['<b>', 'cannot hold < or >'], ['far too long a one', 'at most 12'], ['  ', 'must be text']])('refuses %j', (category, why) => {
    expect(validateParams(spec, { category })).toMatchObject({ ok: false, problems: [expect.stringContaining(why)] });
  });
  it('is open in the schema a model reads, and names the options', () => {
    expect(paramsSchema(spec)).toMatchObject({ properties: { category: { type: 'string', maxLength: 12, description: expect.stringContaining('desks') } } });
  });
});

describe('today is the person\'s own date', () => {
  const loans = defineEntity<{ tool: string; lent: string; due: string }>('loans', { one: 'loan', many: 'loans', fields: { lent: { label: 'Lent', format: 'date' }, due: { label: 'Due', format: 'date' } }, sample: [{ id: 'l-1', values: { tool: 'Saw', lent: '2026-01-02', due: '2026-01-03' } }] });
  const lend = loans.action({ id: 'lend', label: 'Lend', description: 'Lends it.', done: 'lent', icon: 'x', params: { lent: { kind: 'date', label: 'Lent', description: 'When it was lent.' } }, defaults: (_values, today) => ({ lent: today }), apply: (_values, { lent }) => ({ lent }), also: ({ records, today }) => records.map(({ id }) => ({ entity: 'loans', id, set: { due: today } })) });
  const app = defineApp({ name: 'Tools', features: [defineFeature({ id: 'loans', label: 'Loans', records: [loans], actions: [lend] })] });
  const TOOL = { action: 'lend', ids: ['l-1'] };

  /* A US evening, where UTC is already tomorrow, and a Sydney morning, where UTC is still yesterday. */
  it.each([
    ['America/New_York', '2026-12-26T01:30:00Z', '2026-12-25'],
    ['America/Los_Angeles', '2026-12-26T07:59:00Z', '2026-12-25'],
    ['America/New_York', '2026-12-26T05:00:00Z', '2026-12-26'],
    ['Australia/Sydney', '2026-12-25T21:30:00Z', '2026-12-26'],
  ])('in %s at %s it is %s for the form, the chat, a preview, the change, and an agent', async (zone, at, day) => {
    const { server, data } = start(app, { now: () => Date.parse(at) });
    const route = createAppHandler(server);
    const page = async (body: object) => (await route(new Request('https://tools.test/api/app', { method: 'POST', headers: { 'content-type': 'application/json', 'x-time-zone': zone }, body: JSON.stringify(body) }))).json();
    const lent = async () => (await data.read('loans', ADA))[0].values;

    expect(await page({ op: 'form', ...TOOL })).toMatchObject({ values: { lent: day } });
    const { id } = await page({ op: 'preview', ...TOOL });
    expect(await page({ op: 'confirm', preview: id })).toMatchObject({ status: 'confirmed' });
    expect(await lent()).toMatchObject({ lent: day, due: day });

    const person = (await server.whoIs(new Request('https://tools.test/api/chat', { headers: { 'x-time-zone': zone } })))!;
    expect(await server.chat.lines(person, { path: '/' })).toContain(`Today is ${day}.`);
    expect((await server.state(person)).timeZone).toBe(zone);

    /* An agent has no browser: it gets the zone the page was last open in. */
    await page({ op: 'undo', entry: id });
    await page({ op: 'permission', action: 'lend', permission: 'always' });
    const { key, id: agent } = await page({ op: 'connect', name: 'Claude' });
    await page({ op: 'permission', action: 'lend', permission: 'always', actor: agent });
    const mcp = createAppMcpHandler(server);
    const call = async (name: string, args: object) => {
      const said = await (await mcp(new Request('https://tools.test/api/mcp', { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) }))).json();
      return JSON.parse(said.result.content[0].text) as Record<string, string>;
    };
    expect((await call('app_overview', {})).today).toBe(day);
    const { change_id } = await call('preview_change', { action: 'lend', records: ['l-1'] });
    await call('apply_change', { change_id });
    expect(await lent()).toMatchObject({ lent: day, due: day });
  });

  it('shows one record on a card when asked about it by name, and says so when no name fits', async () => {
    const { server } = start(shop, {});
    const show = server.chat.tools.find((tool) => tool.name === 'show_record')!;
    const [first] = await server.read(ADA, 'products');
    const name = shop.entity('products')!.name(first.values, first.id);
    const shown = await show.run({ kind: 'products', record: name }, { person: ADA });
    expect(shown.record).toMatchObject({ entity: 'products', id: first.id, title: name });
    expect(shown.record!.facts.length).toBeGreaterThan(0);
    expect(shown.record!.facts.every((fact) => fact.value !== 'None')).toBe(true);
    const missing = await show.run({ kind: 'products', record: 'no such thing at all' }, { person: ADA });
    expect(missing.record).toBeUndefined();
    expect(missing.text).toMatch(/No product is called/);
    /* An outside agent reads records with find_records; a card is the chat's. */
    expect(appTools(server, 'agent').some((tool) => tool.name === 'show_record')).toBe(false);
  });

  it('tells the page its own day, so an app whose clock is not the wall\'s dates its log in step', async () => {
    const { server } = start(app, { now: () => Date.parse('2027-01-13T00:40:00Z'), timeZone: 'America/Toronto' });
    expect((await server.state(ADA)).today).toBe('2027-01-12');
  });

  it('follows the person to another zone, their agent with them', async () => {
    const { server } = start(app, { now: () => Date.parse('2026-12-26T01:30:00Z') });
    const seen = (zone?: string) => server.whoIs(new Request('https://tools.test/', zone ? { headers: { 'x-time-zone': zone } } : {}));
    const { key } = await server.connect((await seen('Australia/Sydney'))!, 'Claude');
    const agent = async () => server.today((await server.whoseKey(new Request('https://tools.test/', { headers: { authorization: `Bearer ${key}` } })))!.person);
    expect(await agent()).toBe('2026-12-26');
    await seen('America/New_York');
    expect(await agent()).toBe('2026-12-25');
    expect(server.today((await seen())!)).toBe('2026-12-25');
    expect(server.today(await server.withTimeZone(ADA))).toBe('2026-12-25');
  });

  it('is held to a zone the app sets, then the one a person keeps, and a made-up zone is ignored', async () => {
    const now = () => Date.parse('2026-12-26T01:30:00Z');
    const from = (zone: string) => new Request('https://tools.test/', { headers: { 'x-time-zone': zone } });
    const fixed = start(app, { now, timeZone: 'Australia/Sydney' }).server;
    expect(fixed.today((await fixed.whoIs(from('America/New_York')))!)).toBe('2026-12-26');
    const own = start(app, { now, person: () => ({ ...ADA, timeZone: 'America/New_York' }) }).server;
    expect(own.today((await own.whoIs(from('Australia/Sydney')))!)).toBe('2026-12-25');
    const none = start(app, { now }).server;
    expect(none.today((await none.whoIs(from('Mars/Olympus')))!)).toBe('2026-12-26');
  });
});

describe('what the family demo asked of the framework', () => {
  type Pot = { name: string; balance: string; limit: string };
  const pots = defineEntity<Pot>('pots', {
    one: 'pot',
    many: 'pots',
    name: (pot) => pot.name,
    fields: { name: 'Name', balance: { label: 'Balance', format: 'money', currency: 'USD' }, limit: { label: 'Limit', format: 'money', currency: 'USD' } },
    sample: [
      { id: 'home', values: { name: 'Home', balance: '100.00', limit: '50.00' } },
      { id: 'mia', values: { name: 'Mia’s pot', balance: '20.00', limit: '50.00' } },
    ],
  });
  const moves = defineEntity<{ from: string; amount: string; on: string }>('moves', { one: 'move', many: 'moves', name: (move) => `${move.amount} from ${move.from}`, fields: { amount: { label: 'Amount', format: 'money', currency: 'USD' } }, sample: [{ id: 'm-1', values: { from: 'home', amount: '40.00', on: '2026-12-19' } }] });
  const move = pots.action({
    id: 'move',
    label: 'Move',
    description: 'Moves money from one pot to another.',
    done: 'moved',
    icon: 'swap_horiz',
    impact: 'low',
    single: true,
    reads: ['moves'],
    params: { to: { kind: 'record', entity: 'pots', label: 'To', description: 'The pot it goes to.' }, amount: { kind: 'amount', label: 'Amount', description: 'How much.' } },
    /* A day's limit needs the day's moves, which are other records. */
    check: ({ records, params, today, all }) => {
      const sent = all<{ from: string; amount: string; on: string }>('moves').filter((row) => row.values.from === records[0]?.id && row.values.on === today).reduce((sum, row) => sum + Number(row.values.amount), 0);
      return records[0] && sent + Number(params.amount) > Number(records[0].values.limit) ? 'That is over the day’s limit.' : null;
    },
    apply: (pot, { amount }) => ({ balance: (Number(pot.balance) - Number(amount)).toFixed(2) }),
    also: ({ records, params, all }) => {
      const to = all<Pot>('pots').find((row) => row.id === params.to)!;
      return [
        { entity: 'pots', id: to.id, set: { balance: (Number(to.values.balance) + Number(params.amount)).toFixed(2) } },
        { entity: 'moves', create: { from: records[0].id, amount: params.amount, on: '2026-12-19' } },
      ];
    },
  });
  const close = pots.action({ id: 'close', label: 'Close pot', description: 'Closes an empty pot and takes its moves with it.', done: 'closed', icon: 'delete', impact: 'medium', destructive: true, reads: ['moves'], skip: (pot) => (Number(pot.balance) ? 'still holds money' : null), remove: true, also: ({ records, all }) => all('moves').filter((row) => records.some((pot) => pot.id === (row.values as { from: string }).from)).map((row) => ({ entity: 'moves', id: row.id, remove: true as const })) });
  const app = defineApp({ name: 'Pots', features: [defineFeature({ id: 'pots', label: 'Pots', records: [pots, moves], actions: [move, close] })] });

  it('finds a record by its name as a person types it, whatever the shape of its apostrophe', async () => {
    const { server } = start(app);
    const made = change(await server.preview(ADA, { action: 'move', ids: ['Mia\'s  pot'], params: { to: 'home', amount: '5.00' }, source: 'page' }));
    expect(made.title).toBe('Move: Mia’s pot');
    const find = server.chat.tools.find((tool) => tool.name === 'find_records')!;
    const found = JSON.parse((await find.run({ kind: 'pots', where: [{ field: 'name', op: 'is', value: 'mia\'s pot' }] }, { person: ADA })).text) as { count: number };
    expect(found.count).toBe(1);
    expect((JSON.parse((await find.run({ kind: 'pots', search: 'Mia\'s' }, { person: ADA })).text) as { count: number }).count).toBe(1);
  });

  it('shows money moved between two records as a line each, never as their unchanged sum', async () => {
    const { server } = start(app);
    const made = change(await server.preview(ADA, { action: 'move', ids: ['mia'], params: { to: 'home', amount: '5.00' }, source: 'page' }));
    expect(made.facts).toContainEqual({ label: 'Balance, Mia’s pot', value: '$20.00 → $15.00' });
    expect(made.facts).toContainEqual({ label: 'Balance, Home', value: '$100.00 → $105.00' });
  });

  it('lets a check read another kind of record', async () => {
    const { server } = start(app);
    /* Home sent $40 today, of a $50 limit. */
    await expect(server.preview(ADA, { action: 'move', ids: ['home'], params: { to: 'mia', amount: '20.00' }, source: 'page' })).rejects.toThrow(/over the day’s limit/);
    expect('nothing' in (await server.preview(ADA, { action: 'move', ids: ['home'], params: { to: 'mia', amount: '10.00' }, source: 'page' }))).toBe(false);
  });

  it('takes a record away, with what hangs from it, and Undo puts both back', async () => {
    const { server, data } = start(app);
    expect(await server.preview(ADA, { action: 'close', ids: ['mia'], source: 'page' })).toMatchObject({ nothing: true, skipped: { 'still holds money': 1 } });
    await server.confirm(ADA, change(await server.preview(ADA, { action: 'move', ids: ['mia'], params: { to: 'home', amount: '20.00' }, source: 'page' })).id);
    const closing = change(await server.preview(ADA, { action: 'close', ids: ['mia'], source: 'page' }));
    expect(closing.facts).toContainEqual({ label: 'Pot removed', value: 'Mia’s pot' });
    expect(closing.facts).toContainEqual({ label: 'Move removed', value: '20.00 from mia' });
    await server.confirm(ADA, closing.id);
    expect((await data.read('pots', ADA)).map((row) => row.id)).toEqual(['home']);
    expect((await data.read('moves', ADA)).map((row) => row.values.from)).toEqual(['home']);
    const [line] = await server.log(ADA, 1);
    expect(line.undoable).toBe(true);
    await server.undo(ADA, line.id);
    expect((await data.read('pots', ADA)).find((row) => row.id === 'mia')?.values).toMatchObject({ name: 'Mia’s pot', balance: '0.00' });
    expect((await data.read('moves', ADA)).length).toBe(2);
  });

  it('offers Undo for as long as `undoFor` says, and keeps the line after', async () => {
    let now = NOW;
    const { server, product } = start(shop, { undoFor: 60_000, now: () => now });
    await server.setPermission(ADA, 'assistant', 'edit-product', 'always');
    await server.confirm(ADA, change(await server.preview(ADA, { ...edit, source: 'page' })).id);
    const [line] = await server.log(ADA, 1);
    expect(line.undoable).toBe(true);
    now += 61_000;
    expect((await server.log(ADA, 1))[0]).toMatchObject({ id: line.id, undoable: false });
    await expect(server.undo(ADA, line.id)).rejects.toThrow();
    expect((await product('p-1'))?.price).toBe('18.00');
  });
});

describe('a page\'s records', () => {
  it('carry the name the app gives each, so a field that picks one lists names and never ids', async () => {
    const things = defineEntity<{ payee: string }>('things', { one: 'thing', many: 'things', name: (thing) => thing.payee, sample: [{ id: 'gas', values: { payee: 'Enbridge Gas' } }] });
    const server = createAppServer({ app: defineApp({ name: 'Bills', features: [defineFeature({ id: 'things', label: 'Things', records: [things] })] }), data: createMemoryData(defineApp({ name: 'Bills', features: [defineFeature({ id: 'things', label: 'Things', records: [things] })] })), store: createMemoryStore(), person: () => ADA });
    const reply = await createAppHandler(server)(new Request('https://app.test/api/app?records=things'));
    expect(((await reply.json()) as { records: unknown[] }).records).toEqual([{ id: 'gas', values: { payee: 'Enbridge Gas' }, name: 'Enbridge Gas' }]);
  });
});

describe('what any app\'s assistant can do with nothing written for it', () => {
  const notes = defineEntity<{ title: string }>('notes', {
    one: 'note',
    many: 'notes',
    name: (note) => note.title,
    page: (id) => `/notes/${id}`,
    sample: [{ id: 'n-1', values: { title: 'Rent due' } }, { id: 'n-2', values: { title: 'Rent paid' } }, { id: 'n-3', values: { title: 'Call the bank' } }],
  });
  const app = defineApp({
    name: 'Notes',
    features: [defineFeature({ id: 'notes', label: 'Notes', path: '/notes', records: [notes] })],
    pages: [{ id: 'archive', label: 'Archive', path: '/notes/archive', about: 'Notes put away.' }, { id: 'settings', label: 'Settings', path: '/settings' }],
  });
  const begin = () => {
    const server = createAppServer({ app, data: createMemoryData(app), store: createMemoryStore(), person: () => ADA, now: () => NOW });
    const use = async (name: string, args: Record<string, unknown>, more: Record<string, unknown> = {}) => {
      const result = await server.chat.tools.find((tool) => tool.name === name)!.run(args, { person: ADA, ...more });
      return { ...result, json: JSON.parse(result.text) as Record<string, unknown> };
    };
    return { server, use };
  };

  it('opens every declared page, a feature\'s own and the rest, and says which exist when asked for one that does not', async () => {
    const { server, use } = begin();
    expect(app.pages.map((page) => page.id)).toEqual(['notes', 'archive', 'settings']);
    expect((await use('open_page', { page: 'archive' })).open).toEqual({ path: '/notes/archive', title: 'Archive' });
    expect((await use('open_page', { page: 'settings' })).open?.path).toBe('/settings');
    /* The card's from and to: where their page said they were, and nothing when they are there already. */
    expect((await use('open_page', { page: 'settings' }, { path: '/notes' })).receipt).toEqual({ kind: 'page', path: '/settings', title: 'Settings', from: { title: 'Notes', path: '/notes' } });
    expect((await use('open_page', { page: 'settings' }, { path: '/settings' })).receipt).toEqual({ kind: 'page', path: '/settings', title: 'Settings' });
    expect((await use('open_page', { page: 'billing' })).json.error).toMatch(/notes, archive, settings/);
    expect(server.chat.system).toContain('`archive` (Archive, /notes/archive): Notes put away.');
    expect((await server.state(ADA)).pages).toEqual([{ id: 'notes', label: 'Notes', path: '/notes' }, { id: 'archive', label: 'Archive', path: '/notes/archive' }, { id: 'settings', label: 'Settings', path: '/settings' }]);
  });

  it('opens one record by its name or its id, and asks which when a name fits several', async () => {
    const { use } = begin();
    expect((await use('open_page', { kind: 'notes', record: 'call the bank' })).open).toEqual({ path: '/notes/n-3', title: 'Call the bank' });
    expect((await use('open_page', { kind: 'notes', record: 'n-1' })).open?.path).toBe('/notes/n-1');
    /* A name two notes answer to is a question for the person, with those two as its answers, never an error. */
    expect(((await use('open_page', { kind: 'notes', record: 'rent' })).json.could_be as string[]).join(', ')).toMatch(/Rent due, Rent paid/);
    expect((await use('open_page', { kind: 'notes', record: 'taxes' })).json.error).toMatch(/No note is called/);
  });

  it('knows the page and the record the person is on from the path alone', async () => {
    const { server } = begin();
    expect(await server.chat.lines(ADA, { path: '/notes/archive' })).toContain('on the Archive page (/notes/archive), which shows: Notes put away.');
    expect(await server.chat.lines(ADA, { path: '/notes/n-3' })).toContain('looking at the note Call the bank (id n-3)');
  });

  it('sets a control the page reported, and never one it did not, a reading, or the chat itself', async () => {
    const { server, use } = begin();
    const controls = sanitiseControls([
      { id: 'notes.search', label: 'Notes: search', accepts: 'any text', value: '', settable: true },
      { id: 'notes.count', label: 'Notes: count', accepts: '', value: '3', settable: false },
      { id: 'chat.message', label: 'Chat', accepts: 'any text', value: '', settable: true },
      { id: 'NOT AN ID', label: 'x', value: '', settable: true },
      'junk',
    ])!;
    expect(controls.map((control) => control.id)).toEqual(['notes.search', 'notes.count', 'chat.message']);
    expect((await use('use_control', { control: 'notes.search', value: 'rent' }, { controls })).control).toEqual({ id: 'notes.search', value: 'rent' });
    expect((await use('use_control', { control: 'notes.search', value: 'rent' }, { controls })).receipt).toMatchObject({ kind: 'control', control: 'notes.search', value: 'rent' });
    expect((await use('use_control', { control: 'notes.sort', value: 'title' }, { controls })).json.error).toMatch(/No control notes.sort/);
    expect((await use('use_control', { control: 'notes.count', value: '9' }, { controls })).json.error).toMatch(/only be read/);
    expect((await use('use_control', { control: 'chat.message', value: 'hi' }, { controls })).json.error).toMatch(/You are the chat/);
    expect((await use('use_control', { control: 'notes.search', value: 'x'.repeat(MAX_CONTROL_VALUE + 1) }, { controls })).control).toBeUndefined();
    expect(await server.chat.lines(ADA, { path: '/notes', controls })).toContain('- notes.search (Notes: search): nothing; set to any text');
    /* A value the control would refuse is refused here, with what it takes, so the assistant never says it was set. */
    const strict = sanitiseControls([{ id: 'notes.view', label: 'Notes: view', accepts: 'list | grid', value: 'list', settable: true, values: ['list', 'grid'] }, { id: 'notes.page', label: 'Notes: page', accepts: 'a whole number from 1 to 3', value: '1', settable: true, values: { kind: 'number', min: 1, max: 3 } }, { id: 'notes.odd', label: 'Odd', accepts: '', value: '', settable: true, values: { kind: 'nonsense' } }])!;
    expect(strict[2].values).toBeUndefined();
    expect((await use('use_control', { control: 'notes.view', value: 'tiles' }, { controls: strict })).json.error).toMatch(/was not set. Choose one of: list, grid/);
    expect((await use('use_control', { control: 'notes.page', value: '9' }, { controls: strict })).control).toBeUndefined();
    expect((await use('use_control', { control: 'notes.view', value: 'grid' }, { controls: strict })).control).toEqual({ id: 'notes.view', value: 'grid' });
  });

  it('refuses two pages with one id, and a page off this site', () => {
    const feature = defineFeature({ id: 'notes', label: 'Notes', path: '/notes', records: [notes] });
    expect(() => defineApp({ name: 'N', features: [feature], pages: [{ id: 'notes', label: 'Again', path: '/again' }] })).toThrow(/share an id/);
    expect(() => defineApp({ name: 'N', features: [feature], pages: [{ id: 'out', label: 'Out', path: 'https://elsewhere.test' }] })).toThrow(/path on this site/);
  });
});

describe('an outside agent and the person\'s page', () => {
  const notes = defineEntity<{ title: string }>('notes', { one: 'note', many: 'notes', name: (note) => note.title, page: (id) => `/notes/${id}`, sample: [{ id: 'n-1', values: { title: 'Rent due' } }] });
  const app = defineApp({ name: 'Notes', features: [defineFeature({ id: 'notes', label: 'Notes', path: '/notes', records: [notes] })], pages: [{ id: 'archive', label: 'Archive', path: '/notes/archive' }] });
  const begin = async () => {
    let at = NOW;
    const server = createAppServer({ app, data: createMemoryData(app), store: createMemoryStore(), person: () => ADA, now: () => at });
    const { id } = await server.connect(ADA, 'Claude');
    const agent = { id, name: 'Claude' };
    const tools = appTools(server, 'agent');
    const use = async (name: string, args: Record<string, unknown> = {}) => {
      const result = await tools.find((tool) => tool.name === name)!.run(args, { person: ADA, agent });
      return { ...result, json: JSON.parse(result.text) as Record<string, unknown> };
    };
    return { server, use, later: (seconds: number) => (at += seconds * 1000), tools };
  };
  const SEARCH = { id: 'notes.search', label: 'Notes: search', accepts: 'any text', value: '', settable: true };

  it('has the same two ways to the page the assistant has, by name', async () => {
    const { tools } = await begin();
    expect(tools.map((tool) => tool.name)).toEqual(['app_overview', 'find_records', 'preview_change', 'preview_changes', 'apply_change', 'recent_changes', 'undo_change', 'open_page', 'use_control', 'draw_chart']);
  });

  it('is told nobody is there until the person\'s page reports its screen, and again once it stops', async () => {
    const { server, use, later } = await begin();
    expect((await use('app_overview')).json.screen).toMatch(/does not have the app open/);
    expect((await use('open_page', { page: 'archive' })).json.error).toMatch(/does not have the app open/);
    await server.reportScreen(ADA, { path: '/notes', controls: [SEARCH] });
    const seen = (await use('app_overview')).json.screen as { page: string; controls: { id: string }[] };
    expect(seen.page).toContain('Notes page');
    expect(seen.controls.map((control) => control.id)).toEqual(['notes.search']);
    later(31);
    expect((await use('use_control', { control: 'notes.search', value: 'rent' })).json.error).toMatch(/does not have the app open/);
  });

  it('asks the page to open a page, a record, and to set a control, and the page does each once', async () => {
    const { server, use, later } = await begin();
    await server.reportScreen(ADA, { path: '/notes', controls: [SEARCH] });
    expect((await use('open_page', { page: 'archive' })).json.asked).toBe(true);
    expect((await use('open_page', { kind: 'notes', record: 'rent due' })).json.opening).toBe('Rent due');
    expect((await use('use_control', { control: 'notes.search', value: 'rent' })).json.asked).toBe(true);
    expect((await use('use_control', { control: 'notes.sort', value: 'title' })).json.error).toMatch(/No control notes.sort/);
    const { shows } = await server.state(ADA);
    expect(shows.map((show) => [show.agent, show.open?.path ?? `${show.control!.id}=${show.control!.value}`])).toEqual([['Claude', '/notes/archive'], ['Claude', '/notes/n-1'], ['Claude', 'notes.search=rent']]);
    await server.shown(ADA, shows[0].id);
    expect((await server.state(ADA)).shows).toHaveLength(2);
    /* One the page never did is dropped after a minute, so a page opened later is not moved by an old request. */
    later(61);
    expect((await server.state(ADA)).shows).toHaveLength(0);
  });
});

describe('records that are worked out, and records that are not there yet', () => {
  /* A shelf of jars: what each holds is worked out from the scoops taken, and a jar not opened yet waits unseen. */
  const jars = defineEntity<{ name: string; open: boolean; held: number; left?: number }>('jars', {
    one: 'jar',
    many: 'jars',
    name: (jar) => jar.name,
    fields: { held: { label: 'Held', format: 'number' }, left: { label: 'Left', format: 'number', derived: true }, open: { label: 'Open', hidden: true } },
    exists: (jar) => jar.open,
    derive: {
      fields: ['left'],
      from: async (records, all) => {
        const scoops = await all('scoops');
        return Object.fromEntries(records.map((jar) => [jar.id, { left: jar.values.held - scoops.filter((scoop) => scoop.values.jar === jar.id).length }]));
      },
    },
    sample: [
      { id: 'oats', values: { name: 'Oats', open: true, held: 10 } },
      { id: 'rice', values: { name: 'Rice', open: true, held: 4 } },
      { id: 'salt', values: { name: 'Salt', open: false, held: 9 } },
    ],
  });
  const scoops = defineEntity<{ jar: string }>('scoops', { one: 'scoop', many: 'scoops', sample: [{ id: 's1', values: { jar: 'oats' } }, { id: 's2', values: { jar: 'oats' } }, { id: 's3', values: { jar: 'rice' } }] });
  const open = jars.action({ id: 'open-jar', label: 'Open jar', description: 'Opens a jar that is still sealed.', done: 'opened', icon: 'add', impact: 'low', skip: (jar) => (jar.open ? 'already open' : null), apply: () => ({ open: true }) });
  const refill = jars.action({ id: 'refill', label: 'Refill', description: 'Fills an open jar to a new amount.', done: 'refilled', icon: 'edit', impact: 'low', params: { held: { kind: 'number', label: 'Held', description: 'How much it holds.' } }, skip: (jar) => (jar.open ? null : 'still sealed'), apply: (_jar, { held }) => ({ held }) });
  const pantry = defineApp({ name: 'Pantry', features: [defineFeature({ id: 'jars', label: 'Jars', records: [jars, scoops], actions: [open, refill] })] });

  it('lays a worked-out field on every read, so it can be found, sorted and totalled by, and keeps none of it', async () => {
    const { server, store } = start(pantry);
    const find = server.chat.tools.find((tool) => tool.name === 'find_records')!;
    const read = JSON.parse((await find.run({ kind: 'jars', sort: 'left', order: 'desc', sum: 'left' }, { person: ADA })).text) as { count: number; records: { name: string; left: number }[]; sum: { total: string } };
    expect(read.records.map((jar) => [jar.name, jar.left])).toEqual([['Oats', 8], ['Rice', 3]]);
    expect(read.sum.total).toBe('11');
    const propose = server.chat.tools.find((tool) => tool.name === 'propose_change')!;
    await propose.run({ action: 'refill', records: ['oats'], params: { held: 20 } }, { person: ADA });
    expect(JSON.stringify(await store.get(['data:ada']))).not.toContain('left');
    expect((JSON.parse((await find.run({ kind: 'jars', search: 'Oats' }, { person: ADA })).text) as { records: { left: number }[] }).records[0].left).toBe(18);
  });

  it('leaves out a record that is not there, finds it by name only for the action that would bring it in, and counts it once it is', async () => {
    const { server } = start(pantry);
    const find = server.chat.tools.find((tool) => tool.name === 'find_records')!;
    const propose = server.chat.tools.find((tool) => tool.name === 'propose_change')!;
    const count = async () => (JSON.parse((await find.run({ kind: 'jars', limit: 0 }, { person: ADA })).text) as { count: number }).count;
    expect(await count()).toBe(2);
    /* Nobody's to change until it is there. */
    expect((await propose.run({ action: 'refill', records: ['Salt'], params: { held: 5 } }, { person: ADA })).text).toContain('No jar is named Salt');
    /* The action that brings it in finds it by name, and when none is named offers only the ones it would take. */
    const which = await propose.run({ action: 'open-jar' }, { person: ADA });
    expect(which.questions?.questions[0].options.map((option) => option.label)).toEqual(['Salt']);
    expect((await propose.run({ action: 'open-jar', records: ['salt'] }, { person: ADA })).preview?.status).toBe('confirmed');
    expect(await count()).toBe(3);
  });
});

describe('what a person types, read as they mean it', () => {
  it('groups dates by the month they fall in, in order of time', async () => {
    const visits = defineEntity<{ on: string; paid: string }>('visits', { one: 'visit', many: 'visits', fields: { on: { label: 'On', format: 'date' }, paid: { label: 'Paid', format: 'money', currency: 'USD' } }, sample: [{ id: 'a', values: { on: '2026-02-03', paid: '10.00' } }, { id: 'b', values: { on: '2026-02-20', paid: '5.00' } }, { id: 'c', values: { on: '2026-01-09', paid: '2.00' } }] });
    const { server } = start(defineApp({ name: 'Visits', features: [defineFeature({ id: 'visits', label: 'Visits', records: [visits], actions: [] })] }));
    const find = server.chat.tools.find((tool) => tool.name === 'find_records')!;
    const read = JSON.parse((await find.run({ kind: 'visits', group_by: 'on', interval: 'month', sum: 'paid' }, { person: ADA })).text) as { groups: { on: string; count: number; sum: { total: string } }[] };
    expect(read.groups.map((group) => [group.on, group.count, group.sum.total])).toEqual([['2026-01', 1, '2.00'], ['2026-02', 2, '15.00']]);
  });

  it('asks which record on a card when a name could be several, for a page to open and a record to show', async () => {
    const { server } = start();
    const open = server.chat.tools.find((tool) => tool.name === 'open_page');
    const show = server.chat.tools.find((tool) => tool.name === 'show_record')!;
    for (const tool of [open, show]) {
      if (!tool) continue;
      const asked = await tool.run({ kind: 'products', record: 'm' }, { person: ADA });
      if (asked.error) continue;
      expect(asked.questions?.questions[0].options.length ?? 2).toBeGreaterThan(1);
    }
  });
});
