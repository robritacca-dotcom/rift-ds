/**
 * The overlay data layer: sample records apart from the engine, with each
 * person's changes kept as a patch. What it promises is held here: the seed is
 * never written, a person's changes are theirs alone, two sets of records on
 * one store never meet, and what is kept is small however large the seed is.
 */
import { describe, expect, it, vi } from 'vitest';
import { defineApp, defineEntity, defineFeature, type ActionRecord, type RecordChange } from './index';
import { appTools, createAppServer, createMemoryStore, createOverlayData, requestLines, type AppStore } from './server';

/* These work over a kind of thousands of records beside the story tests, in the same run: on a loaded CI runner one took past the default five seconds (2026-12-29) where it takes well under one alone. */
vi.setConfig({ testTimeout: 30_000 });

type Order = { status: string; total: string; note: string | null };
const orders = defineEntity<Order>('orders', { one: 'order', many: 'orders' });
const app = defineApp({ name: 'Shop', features: [defineFeature({ id: 'orders', label: 'Orders', records: [orders] })] });

/* Twenty thousand orders, made when first read: the size the Shop's ledger is. */
const MANY = 20_000;
const big = (): ActionRecord[] => Array.from({ length: MANY }, (_, at) => ({ id: `ORD-${at}`, values: { status: 'Placed', total: `${at}.00`, note: null } }));

const ADA = { id: 'ada', name: 'Ada' };
const BO = { id: 'bo', name: 'Bo' };
const write = { action: 'test', params: {}, key: 'k', undo: false };
const edit = (id: string, before: Partial<Order>, after: Partial<Order>): RecordChange => ({ kind: 'edit', entity: 'orders', id, before, after });
const bytes = (value: unknown) => JSON.stringify(value).length;

describe('createOverlayData', () => {
  it('lays a person’s changes over the seed, and keeps only the fields that moved', async () => {
    const store = createMemoryStore();
    const seed = { orders: big() };
    const data = createOverlayData(app, store, { seed });
    const ids = Array.from({ length: 493 }, (_, at) => `ORD-${at * 7}`);
    await data.write(ids.map((id) => edit(id, { status: 'Placed' }, { status: 'Cancelled' })), { ...write, person: ADA });

    const read = await data.read('orders', ADA);
    expect(read).toHaveLength(MANY);
    expect(read.filter((record) => record.values.status === 'Cancelled').map((record) => record.id)).toEqual(ids);
    /* The rest of each record is still the seed's. */
    expect(read.find((record) => record.id === 'ORD-7')?.values).toEqual({ status: 'Cancelled', total: '7.00', note: null });
    /* What is kept is the 493 fields, not 493 records, and nothing of the other 19,507. */
    const [kept] = await store.get(['data:ada:orders']);
    expect(Object.keys(kept as object)).toHaveLength(493);
    expect(bytes(kept)).toBeLessThan(493 * 50);
    /* The seed is never written. */
    expect(seed.orders[7].values.status).toBe('Placed');
  });

  it('says how a person’s records differ from the seed, for a page that holds the seed itself', async () => {
    const data = createOverlayData(app, createMemoryStore(), { seed: { orders: big() } });
    await data.write(
      [edit('ORD-7', { status: 'Placed' }, { status: 'Cancelled' }), { kind: 'remove', entity: 'orders', id: 'ORD-8', values: { status: 'Placed', total: '8.00', note: null } }, { kind: 'create', entity: 'orders', id: 'ORD-NEW', values: { status: 'Placed', total: '1.00', note: null } }],
      { ...write, person: ADA }
    );
    /* A few fields, however many records there are. */
    expect(await data.changed!('orders', ADA)).toEqual({ set: { 'ORD-7': { status: 'Cancelled' }, 'ORD-NEW': { status: 'Placed', total: '1.00', note: null } }, made: ['ORD-NEW'], gone: ['ORD-8'] });
    expect(await data.changed!('orders', BO)).toEqual({ set: {}, made: [], gone: [] });
  });

  it('keeps one person’s changes from another, and one set of records from another on the same store', async () => {
    const store = createMemoryStore();
    const shop = createOverlayData(app, store, { seed: { orders: big() }, name: 'shop' });
    const other = createOverlayData(app, store, { seed: { orders: [{ id: 'ORD-1', values: { status: 'Draft', total: '9.00', note: null } }] }, name: 'other' });
    await shop.write([edit('ORD-1', { status: 'Placed' }, { status: 'Shipped' })], { ...write, person: ADA });

    expect((await shop.get!('orders', ['ORD-1'], ADA))[0].values.status).toBe('Shipped');
    expect((await shop.get!('orders', ['ORD-1'], BO))[0].values.status).toBe('Placed');
    /* The other set has an order of the same id and never sees the change, nor loses its own. */
    expect(await other.read('orders', ADA)).toEqual([{ id: 'ORD-1', values: { status: 'Draft', total: '9.00', note: null } }]);
  });

  it('makes and removes records, forgets a change that is put back, and costs nothing when nothing stands changed', async () => {
    const store = createMemoryStore();
    const data = createOverlayData(app, store, { seed: { orders: big() } });
    const made = { status: 'Placed', total: '5.00', note: 'own' };
    await data.write([{ kind: 'create', entity: 'orders', id: 'NEW-1', values: made }, { kind: 'remove', entity: 'orders', id: 'ORD-3', values: { status: 'Placed', total: '3.00', note: null } }], { ...write, person: ADA });
    const read = await data.read('orders', ADA);
    expect(read).toHaveLength(MANY);
    expect(read.at(-1)).toEqual({ id: 'NEW-1', values: made });
    expect(await data.get!('orders', ['ORD-3', 'NEW-1', 'nobody'], ADA)).toEqual([{ id: 'NEW-1', values: made }]);

    /* One this person made is forgotten when removed; a seed record made again stands; an edit put back is no change. */
    await data.write([{ kind: 'remove', entity: 'orders', id: 'NEW-1', values: made }], { ...write, person: ADA });
    await data.write([{ kind: 'create', entity: 'orders', id: 'ORD-3', values: { status: 'Placed', total: '3.00', note: null } }], { ...write, person: ADA });
    await data.write([edit('ORD-4', { status: 'Placed' }, { status: 'Shipped' })], { ...write, person: ADA });
    await data.write([edit('ORD-4', { status: 'Shipped' }, { status: 'Placed' })], { ...write, person: ADA });
    expect((await data.read('orders', ADA)).map((record) => record.id).slice(0, 5)).toEqual(['ORD-0', 'ORD-1', 'ORD-2', 'ORD-3', 'ORD-4']);
    expect(Object.keys((await store.get(['data:ada:orders']))[0] as object)).toEqual(['ORD-3']);
  });

  it('writes a change whole or not at all', async () => {
    const store = createMemoryStore();
    const data = createOverlayData(app, store, { seed: { orders: big() } });
    await expect(data.write([edit('ORD-1', { status: 'Placed' }, { status: 'Shipped' }), edit('ORD-2', { status: 'Picking' }, { status: 'Shipped' })], { ...write, person: ADA })).rejects.toThrow('has changed');
    await expect(data.write([{ kind: 'create', entity: 'orders', id: 'ORD-1', values: { status: 'Placed', total: '1.00', note: null } }], { ...write, person: ADA })).rejects.toThrow('already exists');
    expect((await store.get(['data:ada:orders']))[0]).toBeNull();
    expect((await data.get!('orders', ['ORD-1'], ADA))[0].values.status).toBe('Placed');
  });

  it('takes its seed from a function, called once a kind, and from each kind’s sample when given none', async () => {
    let calls = 0;
    const data = createOverlayData(app, createMemoryStore(), { seed: (entity) => (entity === 'orders' ? (calls++, big()) : undefined) });
    await data.read('orders', ADA);
    await data.read('orders', BO);
    expect(calls).toBe(1);
    const notes = defineEntity<{ title: string }>('notes', { one: 'note', many: 'notes', sample: [{ id: 'n', values: { title: 'A' } }] });
    const small = defineApp({ name: 'Notes', features: [defineFeature({ id: 'notes', label: 'Notes', records: [notes] })] });
    expect(await createOverlayData(small, createMemoryStore()).read('notes', ADA)).toEqual([{ id: 'n', values: { title: 'A' } }]);
  });
});

/* The whole path a change takes, over twenty thousand records: what the store is left holding, and how much of the table each step reads. */
describe('a change to many records of a large kind', () => {
  type Row = { status: string; payment: string; refund: string | null; total: string };
  const rows = defineEntity<Row>('orders', { one: 'order', many: 'orders', name: (_row, id) => id, page: (id) => `/orders/${id}`, fields: { status: 'Status', payment: 'Payment', refund: { label: 'Refund', format: 'money', currency: 'USD' } } });
  const cancel = rows.action({
    id: 'cancel',
    label: 'Cancel orders',
    description: 'Cancels orders, refunding the paid ones.',
    done: 'cancelled',
    icon: 'cancel',
    impact: 'low',
    skip: (row) => (row.status === 'Cancelled' ? 'already cancelled' : null),
    apply: (row) => ({ status: 'Cancelled', payment: 'Refunded', refund: row.total }),
  });
  const shop = defineApp({ name: 'Shop', features: [defineFeature({ id: 'orders', label: 'Orders', records: [rows], actions: [cancel] })] });
  const seed = { orders: Array.from({ length: MANY }, (_, at): ActionRecord => ({ id: `ORD-10${String(at).padStart(5, '0')}`, values: { status: 'Placed', payment: 'Paid', refund: null, total: `${at}.50` } })) };

  /* A store that says how much it is holding under each kind of key. */
  const measured = () => {
    const inner = createMemoryStore();
    const sizes = new Map<string, number>();
    const note = (key: string, value: unknown) => sizes.set(key, bytes(value));
    const store: AppStore = {
      ...inner,
      set: async (key, value, options) => {
        const kept = await inner.set(key, value, options);
        if (kept) note(key, value);
        return kept;
      },
      push: async (key, value, max) => {
        note(`${key}#${(value as { id: string }).id}`, value);
        await inner.push(key, value, max);
      },
    };
    const held = (prefix: string) => Math.max(0, ...[...sizes].filter(([key]) => key.startsWith(prefix)).map(([, size]) => size));
    return { store, held };
  };

  it('keeps it small in the store, and reads only its own records to make it and to take it back', async () => {
    const { store, held } = measured();
    const overlay = createOverlayData(shop, store, { seed });
    let tables = 0;
    const data = { ...overlay, read: (...args: Parameters<typeof overlay.read>) => (tables++, overlay.read(...args)) };
    const server = createAppServer({ app: shop, data, store, person: () => ADA, now: () => Date.parse('2026-10-30T12:00:00Z') });
    const ids = seed.orders.slice(100, 593).map((order) => order.id);

    const made = await server.preview(ADA, { action: 'cancel', ids, source: 'page' });
    if ('nothing' in made) throw new Error('nothing to change');
    /* Three fields on 493 records, before and after: under forty bytes a record where it was about a hundred and seventy. */
    expect(held('preview:')).toBeLessThan(493 * 40);

    tables = 0;
    const done = await server.confirm(ADA, made.id);
    expect(done.status).toBe('confirmed');
    /* Made without reading the table: the 493 it names are fetched by id. */
    expect(tables).toBe(0);
    expect((await overlay.get!('orders', [ids[0], ids[492]], ADA)).map((order) => order.values.status)).toEqual(['Cancelled', 'Cancelled']);
    /* The log line is its words alone; its records sit beside it, packed. */
    expect(held('log:')).toBeLessThan(1_000);
    expect(held('change:')).toBeLessThan(493 * 40);
    /* And what the person changed is a patch of those records, not the table. */
    expect(held('data:')).toBeLessThan(493 * 110);

    /* The log is read with none of it. */
    const [line] = await server.log(ADA);
    expect(line).toMatchObject({ id: made.id, undoable: true });
    expect(bytes(line)).toBeLessThan(1_000);

    tables = 0;
    const undone = await server.undo(ADA, made.id);
    expect(undone.undoes).toBe(made.id);
    expect(tables).toBe(0);
    expect((await overlay.get!('orders', [ids[0]], ADA))[0].values).toEqual(seed.orders[100].values);
    /* Put back as the seed has them, the person's patch is empty again and nothing is kept. */
    expect((await store.get(['data:ada:orders']))[0]).toBeNull();
  });

  /* A server over the big seed that counts the times a whole kind is read. */
  const counted = () => {
    const store = createMemoryStore();
    const overlay = createOverlayData(shop, store, { seed });
    const reads = { tables: 0 };
    const data = { ...overlay, read: (...args: Parameters<typeof overlay.read>) => (reads.tables++, overlay.read(...args)) };
    return { server: createAppServer({ app: shop, data, store, person: () => ADA, now: () => Date.parse('2026-10-30T12:00:00Z') }), reads, overlay };
  };

  it('tells a request where the person is and what they point at without reading the kind', async () => {
    const { server, reads } = counted();
    const [open, ticked] = [seed.orders[7].id, seed.orders.slice(20, 23).map((order) => order.id)];
    const lines = await requestLines(server, ADA, { path: `/orders/${open}`, focus: { focus: { kind: 'rows', ids: ticked, label: '3 orders' } } as never });
    expect(reads.tables).toBe(0);
    expect(lines).toContain(`looking at the order ${open}`);
    for (const id of ticked) expect(lines).toContain(`the order ${id}`);
    /* A path that names no record still says the page, and reads nothing. */
    expect(await requestLines(server, ADA, { path: '/orders' })).toContain('/orders');
    expect(reads.tables).toBe(0);
  });

  it('works several changes out over what the last leaves without copying the kind, and never writes the seed', async () => {
    const { server, reads, overlay } = counted();
    const [first, second] = [seed.orders[1].id, seed.orders[2].id];
    const made = await server.previewSequence(ADA, { steps: [{ action: 'cancel', ids: [first] }, { action: 'cancel', ids: [first, second] }], source: 'page' });
    if ('nothing' in made) throw new Error('nothing to change');
    /* One read of the kind for the whole sequence; the second step sees the first's work and leaves that order alone. */
    expect(reads.tables).toBe(1);
    expect(made.steps?.map((step) => step.title)).toEqual([`Cancel orders: ${first}`, `Cancel orders: ${second}`]);
    await server.confirm(ADA, made.id);
    expect((await overlay.get!('orders', [first, second], ADA)).map((order) => order.values.status)).toEqual(['Cancelled', 'Cancelled']);
    expect(seed.orders[1].values.status).toBe('Placed');
  });

  it('finds, counts and totals over the whole kind quickly enough to be asked every reply', async () => {
    const { server } = counted();
    const find = appTools(server, 'assistant').find((tool) => tool.name === 'find_records')!;
    const began = performance.now();
    const found = JSON.parse((await find.run({ kind: 'orders', where: [{ field: 'status', op: 'is', value: 'Placed' }], sum: 'total', sort: 'total', order: 'desc', limit: 3 }, { person: ADA })).text) as { count: number; records: { id: string }[] };
    const took = performance.now() - began;
    expect(found.count).toBe(MANY);
    expect(found.records[0].id).toBe(seed.orders[MANY - 1].id);
    /* Generous: it is here to catch a find that has become seconds, not to race the machine. */
    expect(took).toBeLessThan(1_500);
    console.info(`find_records over ${MANY} records: ${Math.round(took)}ms`);
  });

  it('groups, measures and lists a field’s values over the whole kind', async () => {
    const { server, overlay } = counted();
    const find = appTools(server, 'assistant').find((tool) => tool.name === 'find_records')!;
    const ask = async (args: Record<string, unknown>) => JSON.parse((await find.run({ kind: 'orders', ...args }, { person: ADA })).text) as Record<string, never>;
    await overlay.write(seed.orders.slice(0, 40).map((order): RecordChange => ({ kind: 'edit', entity: 'orders', id: order.id, before: { status: 'Placed' }, after: { status: 'Shipped' } })), { ...write, person: ADA });

    /* How many of each, and a field's distinct values: the most first. */
    const byStatus = await ask({ group_by: 'status' });
    expect(byStatus.groups).toEqual([{ status: 'Placed', count: MANY - 40 }, { status: 'Shipped', count: 40 }]);
    /* A total and an average a group, and over all that matched. */
    const money = await ask({ group_by: 'status', sum: 'total', average: 'total', where: [{ field: 'id', op: 'any_of', value: [seed.orders[0].id, seed.orders[1].id, seed.orders[50].id] }] });
    expect(money.count).toBe(3);
    expect(money.sum).toEqual({ field: 'total', total: '52.50' });
    expect(money.groups).toEqual([
      { status: 'Placed', count: 1, sum: { field: 'total', total: '50.50' }, average: { field: 'total', value: '50.50' } },
      { status: 'Shipped', count: 2, sum: { field: 'total', total: '2.00' }, average: { field: 'total', value: '1.00' } },
    ]);
    /* The least and the most, and a range with both ends counted. */
    const range = await ask({ min: 'total', max: 'total', where: [{ field: 'total', op: 'between', value: ['10.50', '12.50'] }] });
    expect(range).toMatchObject({ count: 3, min: { field: 'total', value: '10.50' }, max: { field: 'total', value: '12.50' } });
    /* A field that is not there is said, with the ones that are. */
    expect((await find.run({ kind: 'orders', group_by: 'colour' }, { person: ADA })).text).toContain('no field called colour');
  });

  it('aims a change at every record a filter picks out, or at what the person points at, without the ids being written out', async () => {
    const { server, overlay } = counted();
    const propose = appTools(server, 'assistant').find((tool) => tool.name === 'propose_change')!;
    await overlay.write(seed.orders.slice(0, 700).map((order): RecordChange => ({ kind: 'edit', entity: 'orders', id: order.id, before: { payment: 'Paid' }, after: { payment: 'Unpaid' } })), { ...write, person: ADA });

    /* Seven hundred match: more than a list of ids may hold, and all of them are taken. */
    const all = await propose.run({ action: 'cancel', where: [{ field: 'payment', op: 'is', value: 'Unpaid' }] }, { person: ADA });
    expect(all.preview?.ids).toHaveLength(700);
    expect(JSON.parse(all.text)).toMatchObject({ aimed_at: 'the 700 that match what was asked', changes: 700 });
    /* Nothing matching proposes nothing, and says so. */
    const none = await propose.run({ action: 'cancel', where: [{ field: 'payment', op: 'is', value: 'Disputed' }] }, { person: ADA });
    expect(none.error).toBe(true);
    expect(none.preview).toBeUndefined();
    /* A filter wider than one change takes is refused, never cut short. */
    const wide = await propose.run({ action: 'cancel', where: [{ field: 'status', op: 'is', value: 'Placed' }] }, { person: ADA });
    expect(wide.error).toBe(true);
    expect(wide.text).toContain('Narrow it');

    /* The rows the person ticked, and nothing else. */
    const ticked = seed.orders.slice(900, 903).map((order) => order.id);
    const pointed = await propose.run({ action: 'cancel', pointed: true }, { person: ADA, focus: { focus: { kind: 'rows', ids: [...ticked, 'not-an-order'], label: '3 orders' } } as never });
    expect(pointed.preview?.ids).toEqual(ticked);
    /* Pointing at nothing of the kind asks, and proposes nothing. */
    expect((await propose.run({ action: 'cancel', pointed: true }, { person: ADA })).error).toBe(true);
    /* Ids named win over a filter: what was named is what is meant. */
    const named = await propose.run({ action: 'cancel', records: [seed.orders[950].id], where: [{ field: 'payment', op: 'is', value: 'Unpaid' }] }, { person: ADA });
    expect(named.preview?.ids).toEqual([seed.orders[950].id]);
    /* And the card carries the params it was worked out with. */
    expect(named.preview?.params).toEqual({});
  });

  it('still undoes a line that was kept with its records in it, before they were split', async () => {
    const store = createMemoryStore();
    const data = createOverlayData(shop, store, { seed });
    const server = createAppServer({ app: shop, data, store, person: () => ADA, now: () => Date.parse('2026-10-30T12:00:00Z') });
    const id = seed.orders[5].id;
    await data.write([{ kind: 'edit', entity: 'orders', id, before: { status: 'Placed' }, after: { status: 'Cancelled' } }], { ...write, person: ADA });
    await store.push('log:ada', { id: 'old-line', team: 'ada', action: 'cancel', title: `${id} cancelled`, at: '2026-10-30T11:00:00.000Z', person: 'Ada', source: 'page', params: {}, changes: [{ kind: 'edit', entity: 'orders', id, before: { status: 'Placed' }, after: { status: 'Cancelled' } }] }, 2000);
    await server.undo(ADA, 'old-line');
    expect((await data.get!('orders', [id], ADA))[0].values.status).toBe('Placed');
  });
});

/* Undo after a later change: whole or nothing where fields depend on each other, field by field where they stand alone. */
describe('undo after the record has changed again', () => {
  type Row = { status: string; note: string | null; total: string };
  const make = (undo?: 'fields') => {
    const rows = defineEntity<Row>('orders', { one: 'order', many: 'orders', name: (_row, id) => id });
    const ship = rows.action({ id: 'ship', label: 'Ship', description: 'Ships orders.', done: 'shipped', icon: 'local_shipping', impact: 'low', ...(undo ? { undo } : {}), apply: () => ({ status: 'Shipped', note: 'Left the warehouse' }) });
    const note = rows.action({ id: 'note', label: 'Note', description: 'Notes an order.', done: 'noted', icon: 'edit', impact: 'low', params: { note: { kind: 'text', label: 'Note', description: 'The note.' } }, apply: (_row, params) => ({ note: String(params.note) }) });
    const add = rows.action({ id: 'add', label: 'Add', description: 'Adds an order.', done: 'added', icon: 'add', impact: 'low', ...(undo ? { undo } : {}), create: () => ({ status: 'Placed', note: null, total: '1.00' }) });
    const app = defineApp({ name: 'Shop', features: [defineFeature({ id: 'orders', label: 'Orders', records: [rows], actions: [ship, note, add] })] });
    const store = createMemoryStore();
    const data = createOverlayData(app, store, { seed: { orders: [{ id: 'A', values: { status: 'Placed', note: null, total: '5.00' } }, { id: 'B', values: { status: 'Placed', note: null, total: '6.00' } }] } });
    const server = createAppServer({ app, data, store, person: () => ADA, now: () => Date.parse('2026-10-30T12:00:00Z') });
    const run = async (input: { action: string; ids?: string[]; params?: Record<string, unknown> }) => {
      const made = await server.preview(ADA, { ids: [], ...input, source: 'page' });
      if ('nothing' in made) throw new Error('nothing to change');
      await server.confirm(ADA, made.id);
      return made.id;
    };
    const order = async (id: string) => (await data.get!('orders', [id], ADA))[0]?.values;
    return { server, run, order };
  };

  it('refuses, by default, when anything it changed has changed since', async () => {
    const { server, run, order } = make();
    const shipped = await run({ action: 'ship', ids: ['A', 'B'] });
    await run({ action: 'note', ids: ['A'], params: { note: 'Call first' } });
    await expect(server.undo(ADA, shipped)).rejects.toThrow('changed since');
    expect(await order('A')).toMatchObject({ status: 'Shipped', note: 'Call first' });
  });

  it('puts back each field that still stands, where the action takes its fields back one by one, and says what it left', async () => {
    const { server, run, order } = make('fields');
    const shipped = await run({ action: 'ship', ids: ['A', 'B'] });
    await run({ action: 'note', ids: ['A'], params: { note: 'Call first' } });
    const undone = await server.undo(ADA, shipped);
    /* A's status goes back and its newer note stays; B goes back whole. One field was left as it is. */
    expect(await order('A')).toEqual({ status: 'Placed', note: 'Call first', total: '5.00' });
    expect(await order('B')).toEqual({ status: 'Placed', note: null, total: '6.00' });
    expect(undone.kept).toBe(1);
    /* With nothing of it left standing, there is nothing to undo, and it says so. */
    const again = await run({ action: 'ship', ids: ['B'] });
    await run({ action: 'note', ids: ['B'], params: { note: 'Held' } });
    const made = await server.preview(ADA, { action: 'ship', ids: ['A'], source: 'page' });
    expect('nothing' in made).toBe(false);
    await server.undo(ADA, again);
    expect(await order('B')).toMatchObject({ status: 'Placed', note: 'Held' });
  });

  it('takes away a record it made even when that record has been changed since', async () => {
    const { server, run, order } = make('fields');
    const added = await run({ action: 'add' });
    const id = (await server.log(ADA))[0].id === added ? (await server.read(ADA, 'orders')).map((row) => row.id).find((one) => one !== 'A' && one !== 'B')! : '';
    await run({ action: 'note', ids: [id], params: { note: 'Mine' } });
    await server.undo(ADA, added);
    expect(await order(id)).toBeUndefined();
  });
});
